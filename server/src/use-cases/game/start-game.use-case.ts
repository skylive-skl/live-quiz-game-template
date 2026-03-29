import { WebSocket } from 'ws';
import { gameRepository } from '../../repositories/game.repository.js';
import { userRepository } from '../../repositories/user.repository.js';
import { StartGameData, Game } from '../../types.js';

export class StartGameUseCase {
  public execute(ws: WebSocket, data: StartGameData): { game?: Game; error?: string } {
    const user = userRepository.findByWs(ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    const game = gameRepository.findById(data.gameId);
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
}
