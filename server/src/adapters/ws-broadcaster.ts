import { Game } from '../types.js';
import { userRepository } from '../repositories/user.repository.js';

export class WsBroadcaster {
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

export const wsBroadcaster = new WsBroadcaster();
