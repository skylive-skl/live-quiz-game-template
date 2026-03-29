import { Game, User } from '../types.js';

class Store {
  public users: Map<string, User>;
  public games: Map<string, Game>;

  constructor() {
    this.users = new Map();
    this.games = new Map();
  }
}

export const store = new Store();
