import { WebSocket } from 'ws';
import { User } from '../types.js';
import { store } from '../store/index.js';

export class UserRepository {
  public findByName(name: string): User | undefined {
    for (const [_, user] of store.users.entries()) {
      if (user.name === name) return user;
    }
    return undefined;
  }

  public findByWs(ws: WebSocket): User | undefined {
    for (const [_, user] of store.users.entries()) {
      if (user.ws === ws) return user;
    }
    return undefined;
  }

  public findById(id: string): User | undefined {
    return store.users.get(id);
  }

  public save(id: string, user: User): void {
    store.users.set(id, user);
  }

  public getAll(): User[] {
    return Array.from(store.users.values());
  }
}

export const userRepository = new UserRepository();
