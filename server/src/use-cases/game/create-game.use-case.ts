import crypto from 'crypto';
import { WebSocket } from 'ws';
import { gameRepository } from '../../repositories/game.repository.js';
import { userRepository } from '../../repositories/user.repository.js';
import { CreateGameData, Game } from '../../types.js';

export class CreateGameUseCase {
  private generateRoomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  public execute(ws: WebSocket, data: CreateGameData): { gameId?: string; code?: string; error?: string } {
    const hostUser = userRepository.findByWs(ws);
    
    if (!hostUser) {
      return { error: 'User not authenticated' };
    }

    const gameId = crypto.randomUUID();
    let code = '';
    
    let codeExists = true;
    while(codeExists) {
      code = this.generateRoomCode();
      if (!gameRepository.findByCode(code)) {
        codeExists = false;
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

    gameRepository.save(gameId, newGame);
    return { gameId, code };
  }
}
