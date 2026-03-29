import crypto from 'crypto';
import { WebSocket } from 'ws';
import { store } from '../store/index.js';
import { RegData } from '../types.js';

export class AuthService {
  /**
   * Handles user registration or login logic.
   * Returns a tuple indicating [userIndex | null, error: boolean, errorText: string]
   */
  public registerOrLogin(ws: WebSocket, data: RegData): { userIndex: string; error: boolean; errorText: string } {
    const { name, password } = data;
    let userIndex = '';
    let error = false;
    let errorText = '';

    // Check if user exists
    for (const [key, user] of store.users.entries()) {
      if (user.name === name) {
        if (user.password !== password) {
          error = true;
          errorText = 'Invalid password for this existing name.';
        } else {
          userIndex = user.index;
        }
        break;
      }
    }

    if (error) {
      return { userIndex: '', error: true, errorText };
    }

    if (!userIndex) {
      userIndex = crypto.randomUUID();
      store.users.set(userIndex, { name, password, index: userIndex });
    }

    // Attach current websocket context
    const user = store.users.get(userIndex);
    if (user) {
      user.ws = ws;
    }

    return { userIndex, error: false, errorText: '' };
  }
}

export const authService = new AuthService();
