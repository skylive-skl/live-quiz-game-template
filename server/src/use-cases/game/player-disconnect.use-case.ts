import { WebSocket } from 'ws';
import { gameRepository } from '../../repositories/game.repository.js';
import { userRepository } from '../../repositories/user.repository.js';
import { Game } from '../../types.js';

export class PlayerDisconnectUseCase {
  public execute(ws: WebSocket): { affectedGames: Game[] } {
    const user = userRepository.findByWs(ws);
    const affectedGames: Game[] = [];

    if (!user) return { affectedGames };

    user.ws = undefined;

    for (const game of gameRepository.getAll()) {
      const playerIndex = game.players.findIndex(p => p.index === user.index);
      if (playerIndex !== -1) {
        game.players.splice(playerIndex, 1);
        affectedGames.push(game);

        game.playerAnswers.delete(user.index);
      }
    }

    return { affectedGames };
  }
}
