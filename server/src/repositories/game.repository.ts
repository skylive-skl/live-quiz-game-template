import { Game } from '../types.js';
import { store } from '../store/index.js';

export class GameRepository {
  public findById(id: string): Game | undefined {
    return store.games.get(id);
  }

  public findByCode(code: string): Game | undefined {
    for (const [_, game] of store.games.entries()) {
      if (game.code === code) return game;
    }
    return undefined;
  }

  public save(id: string, game: Game): void {
    store.games.set(id, game);
  }

  public getAll(): Game[] {
    return Array.from(store.games.values());
  }

  public findActiveGameByPlayerIndex(index: string): Game | undefined {
    for (const game of store.games.values()) {
      if (game.status === 'in_progress' && game.players.some(p => p.index === index)) {
        return game;
      }
    }
    return undefined;
  }
}

export const gameRepository = new GameRepository();
