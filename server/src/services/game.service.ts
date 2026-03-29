import crypto from 'crypto';
import { WebSocket } from 'ws';
import { store } from '../store/index.js';
import { CreateGameData, JoinGameData, Game, Player } from '../types.js';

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
    while(codeExists) {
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

    // Prevent double join, but update ws if returning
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
      existingPlayer.ws = ws; // Update connection just in case
      newPlayer = existingPlayer;
    }

    return { game: foundGame, playerUser: newPlayer };
  }
}

export const gameService = new GameService();
