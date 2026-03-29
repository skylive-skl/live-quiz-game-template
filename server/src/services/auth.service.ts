import crypto from 'crypto';
import { WebSocket } from 'ws';
import { userRepository } from '../repositories/user.repository.js';
import { RegData } from '../types.js';

export class AuthService {
  public registerOrLogin(ws: WebSocket, data: RegData): { userIndex: string; error: boolean; errorText: string } {
    const { name, password } = data;
    let userIndex = '';
    let error = false;
    let errorText = '';

    const existingUser = userRepository.findByName(name);
    
    if (existingUser) {
      if (existingUser.password !== password) {
        error = true;
        errorText = 'Invalid password for this existing name.';
      } else {
        userIndex = existingUser.index;
      }
    }

    if (error) {
      return { userIndex: '', error: true, errorText };
    }

    if (!userIndex) {
      userIndex = crypto.randomUUID();
      userRepository.save(userIndex, { name, password, index: userIndex, ws });
    } else {
      const user = userRepository.findById(userIndex);
      if (user) {
        user.ws = ws;
        userRepository.save(userIndex, user);
      }
    }

    return { userIndex, error: false, errorText: '' };
  }
}

export const authService = new AuthService();
