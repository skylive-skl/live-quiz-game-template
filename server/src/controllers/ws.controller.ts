import { WebSocket } from 'ws';
import { WSMessage } from '../types.js';
import { authHandler } from './handlers/auth.handler.js';
import { gameHandler } from './handlers/game.handler.js';

export class WSController {

  public handleMessage(ws: WebSocket, messageStr: string) {
    try {
      const parsedMessage: WSMessage = JSON.parse(messageStr);
      const { type, data, id } = parsedMessage;

      switch (type) {
        case 'reg':
          authHandler.handleReg(ws, data, id);
          break;
        case 'create_game':
          gameHandler.handleCreateGame(ws, data, id);
          break;
        case 'join_game':
          gameHandler.handleJoinGame(ws, data, id);
          break;
        case 'start_game':
          gameHandler.handleStartGame(ws, data, id);
          break;
        case 'answer':
          gameHandler.handleAnswer(ws, data, id);
          break;
        default:
          console.warn('Unknown message type:', type);
      }
    } catch (error) {
      console.error('Invalid JSON received:', error);
    }
  }

  public handleDisconnect(ws: WebSocket) {
    gameHandler.handleDisconnect(ws);
  }
}

export const wsController = new WSController();
