import { WebSocket } from 'ws';
import { WSMessage, Game } from '../types.js';
import { authService } from '../services/auth.service.js';
import { gameFacade } from '../services/game.facade.js';
import { userRepository } from '../repositories/user.repository.js';

export class WSController {

  public handleMessage(ws: WebSocket, messageStr: string) {
    try {
      const parsedMessage: WSMessage = JSON.parse(messageStr);

      switch (parsedMessage.type) {
        case 'reg':
          this.handleReg(ws, parsedMessage.data, parsedMessage.id);
          break;
        case 'create_game':
          this.handleCreateGame(ws, parsedMessage.data, parsedMessage.id);
          break;
        case 'join_game':
          this.handleJoinGame(ws, parsedMessage.data, parsedMessage.id);
          break;
        case 'start_game':
          this.handleStartGame(ws, parsedMessage.data, parsedMessage.id);
          break;
        case 'answer':
          this.handleAnswer(ws, parsedMessage.data, parsedMessage.id);
          break;
        default:
          console.warn('Unknown message type:', parsedMessage.type);
      }
    } catch (error) {
      console.error('Invalid JSON received:', error);
    }
  }

  public handleDisconnect(ws: WebSocket) {
    const { affectedGames } = gameFacade.handlePlayerDisconnect(ws);
    
    affectedGames.forEach(game => {
      const updatePlayersMsg = {
        type: 'update_players',
        data: game.players.map(p => ({
          name: p.name,
          index: p.index,
          score: p.score
        })),
        id: 0
      };
      this.broadcastToGame(game, updatePlayersMsg);

      if (game.status === 'in_progress' && game.players.length > 0 && game.playerAnswers.size === game.players.length) {
        if (game.questionTimer) clearTimeout(game.questionTimer);
        this.handleTimerExpiration(game);
      }
    });
  }

  private handleReg(ws: WebSocket, data: any, id: number) {
    const { userIndex, error, errorText } = authService.registerOrLogin(ws, data);

    ws.send(JSON.stringify({
      type: 'reg',
      data: { name: data.name, index: userIndex, error, errorText },
      id
    }));
  }

  private handleCreateGame(ws: WebSocket, data: any, id: number) {
    const { gameId, code, error } = gameFacade.createGame(ws, data);

    if (error) {
      console.error('Create game error:', error);
      return;
    }

    ws.send(JSON.stringify({
      type: 'game_created',
      data: { gameId, code },
      id
    }));
  }

  private handleJoinGame(ws: WebSocket, data: any, id: number) {
    const result = gameFacade.joinGame(ws, data);

    if (result.error || !result.game || !result.playerUser) {
      console.error('Join game error:', result.error);
      return;
    }

    const { game, playerUser } = result;

    ws.send(JSON.stringify({
      type: 'game_joined',
      data: { gameId: game.id },
      id
    }));

    this.broadcastToGame(game, {
      type: 'player_joined',
      data: {
        playerName: playerUser.name,
        playerCount: game.players.length
      },
      id: 0
    });

    const updatePlayersMsg = {
      type: 'update_players',
      data: game.players.map(p => ({
        name: p.name,
        index: p.index,
        score: p.score
      })),
      id: 0
    };
    this.broadcastToGame(game, updatePlayersMsg);
  }

  private handleStartGame(ws: WebSocket, data: any, id: number) {
    const { game, error } = gameFacade.startGame(ws, data);
    if (error || !game) {
      console.error('Start game error:', error);
      return;
    }

    this.sendQuestion(game);
  }

  public sendQuestion(game: Game) {
    const q = game.questions[game.currentQuestion];

    const questionMsg = {
      type: 'question',
      data: {
        questionNumber: game.currentQuestion + 1,
        totalQuestions: game.questions.length,
        text: q.text,
        options: q.options,
        timeLimitSec: q.timeLimitSec
      },
      id: 0
    };

    game.questionStartTime = Date.now();
    game.playerAnswers.clear();

    game.players.forEach(p => {
      p.hasAnswered = false;
      p.answerTime = undefined;
      p.answeredCorrectly = undefined;
    });

    if (game.questionTimer) {
      clearTimeout(game.questionTimer);
    }

    game.questionTimer = setTimeout(() => {
      this.handleTimerExpiration(game);
    }, (q.timeLimitSec + 1) * 1000);

    this.broadcastToGame(game, questionMsg);
  }

  private handleAnswer(ws: WebSocket, data: any, id: number) {
    const { game, allAnswered, error } = gameFacade.submitAnswer(ws, data);

    if (error || !game) {
      console.error('Submit answer error:', error);
      return;
    }

    ws.send(JSON.stringify({
      type: 'answer_accepted',
      data: { questionIndex: data.questionIndex },
      id
    }));

    if (allAnswered) {
      if (game.questionTimer) clearTimeout(game.questionTimer);
      this.handleTimerExpiration(game);
    }
  }

  public handleTimerExpiration(game: Game) {
    if (game.status !== 'in_progress') return;

    const resultData = gameFacade.resolveQuestion(game);

    this.broadcastToGame(game, {
      type: 'question_result',
      data: resultData,
      id: 0
    });

    game.currentQuestion++;

    if (game.currentQuestion < game.questions.length) {
      setTimeout(() => {
        this.sendQuestion(game);
      }, 3000);
    } else {
      game.status = 'finished';

      const scoreboard = game.players
        .map(p => ({
          name: p.name,
          score: p.score
        }))
        .sort((a, b) => b.score - a.score)
        .map((p, index) => ({
          ...p,
          rank: index + 1
        }));

      this.broadcastToGame(game, {
        type: 'game_finished',
        data: { scoreboard },
        id: 0
      });
    }
  }

  public broadcastToGame(game: Game, message: any) {
    const msgStr = JSON.stringify(message);

    const host = userRepository.findById(game.hostId);
    if (host && host.ws) {
      host.ws.send(msgStr);
    }

    game.players.forEach((p: any) => {
      if (p.ws) {
        p.ws.send(msgStr);
      }
    });
  }
}

export const wsController = new WSController();
