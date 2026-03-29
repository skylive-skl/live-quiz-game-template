import { WebSocket } from 'ws';
import { gameRepository } from '../../repositories/game.repository.js';
import { userRepository } from '../../repositories/user.repository.js';
import { JoinGameData, Game, Player } from '../../types.js';

export class JoinGameUseCase {
  public execute(ws: WebSocket, data: JoinGameData): { game?: Game; playerUser?: Player; error?: string } {
    const user = userRepository.findByWs(ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    const foundGame = gameRepository.findByCode(data.code);

    if (!foundGame || foundGame.status !== 'waiting') {
      return { error: 'Game not found or already started' };
    }

    let newPlayer: Player | undefined;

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
      existingPlayer.ws = ws; 
      newPlayer = existingPlayer;
    }

    return { game: foundGame, playerUser: newPlayer };
  }
}
