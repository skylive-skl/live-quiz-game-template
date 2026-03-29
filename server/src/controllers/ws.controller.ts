import { WebSocket } from 'ws';
import { WSMessage } from '../types.js';
import { authService } from '../services/auth.service.js';
import { gameService } from '../services/game.service.js';
import { store } from '../store/index.js';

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
        // new cases will go here
        default:
          console.warn('Unknown message type:', parsedMessage.type);
      }
    } catch (error) {
      console.error('Invalid JSON received:', error);
    }
  }

  public handleDisconnect(ws: WebSocket) {
    console.log('Client disconnected');
    // We will add proper cleanup logic here in Phase 7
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
    const { gameId, code, error } = gameService.createGame(ws, data);
    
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
    const result = gameService.joinGame(ws, data);
    
    if (result.error || !result.game || !result.playerUser) {
      console.error('Join game error:', result.error);
      return;
    }

    const { game, playerUser } = result;

    // Personal response
    ws.send(JSON.stringify({
      type: 'game_joined',
      data: { gameId: game.id },
      id
    }));

    // Broadcast player_joined
    this.broadcastToGame(game, {
      type: 'player_joined',
      data: {
        playerName: playerUser.name,
        playerCount: game.players.length
      },
      id: 0
    });

    // Broadcast update_players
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

  public broadcastToGame(game: any, message: any) {
    const msgStr = JSON.stringify(message);
    
    // Send to host
    const host = store.users.get(game.hostId);
    if (host && host.ws) {
      host.ws.send(msgStr);
    }
    
    // Send to players
    game.players.forEach((p: any) => {
      if (p.ws) {
        p.ws.send(msgStr);
      }
    });
  }
}

export const wsController = new WSController();
