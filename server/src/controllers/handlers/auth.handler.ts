import { WebSocket } from 'ws';
import { authService } from '../../services/auth.service.js';

export class AuthHandler {
  public handleReg(ws: WebSocket, data: any, id: number) {
    const { userIndex, error, errorText } = authService.registerOrLogin(ws, data);
    
    ws.send(JSON.stringify({
      type: 'reg',
      data: { name: data.name, index: userIndex, error, errorText },
      id
    }));
  }
}

export const authHandler = new AuthHandler();
