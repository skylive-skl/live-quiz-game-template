import crypto from 'crypto';
import { WebSocket } from 'ws';
import { store } from '../store/index.js';
import { CreateGameData, JoinGameData, StartGameData, AnswerData, Game, Player } from '../types.js';

export class GameService {
  private generateRoomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  public createGame(ws: WebSocket, data: CreateGameData): { gameId?: string; code?: string; error?: string } {
    const hostUser = Array.from(store.users.values()).find(u => u.ws === ws);

    if (!hostUser) {
      return { error: 'User not authenticated' };
    }

    const gameId = crypto.randomUUID();
    let code = '';

    let codeExists = true;
    while (codeExists) {
      code = this.generateRoomCode();
      codeExists = false;
      for (const game of store.games.values()) {
        if (game.code === code) {
          codeExists = true;
          break;
        }
      }
    }

    const newGame: Game = {
      id: gameId,
      code,
      hostId: hostUser.index,
      questions: data.questions,
      players: [],
      currentQuestion: -1,
      status: 'waiting',
      playerAnswers: new Map()
    };

    store.games.set(gameId, newGame);
    return { gameId, code };
  }

  public joinGame(ws: WebSocket, data: JoinGameData): { game?: Game; playerUser?: Player; error?: string } {
    const user = Array.from(store.users.values()).find(u => u.ws === ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    let foundGame: Game | undefined;
    for (const game of store.games.values()) {
      if (game.code === data.code && game.status === 'waiting') {
        foundGame = game;
        break;
      }
    }

    if (!foundGame) {
      return { error: 'Game not found or already started' };
    }

    let newPlayer: Player | undefined;

    const existingPlayer = foundGame.players.find(p => p.index === user.index);
    if (!existingPlayer) {
      newPlayer = {
        name: user.name,
        index: user.index,
        score: 0,
        ws: ws
      };
      foundGame.players.push(newPlayer);
    } else {
      existingPlayer.ws = ws;
      newPlayer = existingPlayer;
    }

    return { game: foundGame, playerUser: newPlayer };
  }

  public startGame(ws: WebSocket, data: StartGameData): { game?: Game; error?: string } {
    const user = Array.from(store.users.values()).find(u => u.ws === ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    const game = store.games.get(data.gameId);
    if (!game) {
      return { error: 'Game not found' };
    }

    if (game.hostId !== user.index) {
      return { error: 'Only the host can start the game' };
    }

    if (game.status !== 'waiting') {
      return { error: 'Game already started or finished' };
    }

    game.status = 'in_progress';
    game.currentQuestion = 0;

    return { game };
  }

  public submitAnswer(ws: WebSocket, data: AnswerData): { game?: Game; allAnswered?: boolean; error?: string } {
    const user = Array.from(store.users.values()).find(u => u.ws === ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    const game = store.games.get(data.gameId);
    if (!game) {
      return { error: 'Game not found' };
    }

    if (game.status !== 'in_progress' || game.currentQuestion !== data.questionIndex) {
      return { error: 'Invalid game state or question index' };
    }

    const player = game.players.find(p => p.index === user.index);
    if (!player) {
      return { error: 'User is not a player in this game' };
    }

    if (game.playerAnswers.has(user.index)) {
      return { error: 'Player already answered' };
    }

    game.playerAnswers.set(user.index, {
      answerIndex: data.answerIndex,
      timestamp: Date.now()
    });

    const allAnswered = game.playerAnswers.size === game.players.length;

    return { game, allAnswered };
  }

  public resolveQuestion(game: Game) {
    const q = game.questions[game.currentQuestion];
    const correctIndex = q.correctIndex;
    const timeLimitSec = q.timeLimitSec;
    const basePoints = 1000;

    const playerResults = game.players.map(player => {
      const answer = game.playerAnswers.get(player.index);
      let answered = false;
      let correct = false;
      let pointsEarned = 0;

      if (answer) {
        answered = true;
        if (answer.answerIndex === correctIndex) {
          correct = true;
          const timeElapsed = (answer.timestamp - (game.questionStartTime || Date.now())) / 1000;
          const timeRemaining = Math.max(0, timeLimitSec - timeElapsed);
          pointsEarned = Math.round(basePoints * (timeRemaining / timeLimitSec));
          player.score += pointsEarned;
        }
      }

      return {
        name: player.name,
        answered,
        correct,
        pointsEarned,
        totalScore: player.score
      };
    });

    return {
      questionIndex: game.currentQuestion,
      correctIndex,
      playerResults
    };
  }

  public handlePlayerDisconnect(ws: WebSocket): { affectedGames: Game[] } {
    const user = Array.from(store.users.values()).find(u => u.ws === ws);
    const affectedGames: Game[] = [];

    if (!user) return { affectedGames };

    // Clear ws from user
    user.ws = undefined;

    for (const [gameId, game] of store.games.entries()) {
      // If host disconnected, we could end the game, but let's keep it simple
      // and focus on player disconnects as requested
      
      const playerIndex = game.players.findIndex(p => p.index === user.index);
      if (playerIndex !== -1) {
        // Remove player
        game.players.splice(playerIndex, 1);
        affectedGames.push(game);
        
        // Also remove their answer if they had one
        game.playerAnswers.delete(user.index);
      }
    }

    return { affectedGames };
  }
}

export const gameService = new GameService();
