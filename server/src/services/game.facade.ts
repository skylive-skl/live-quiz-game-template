import { WebSocket } from 'ws';
import { CreateGameData, JoinGameData, StartGameData, AnswerData, Game, Player } from '../types.js';

import { CreateGameUseCase } from '../use-cases/game/create-game.use-case.js';
import { JoinGameUseCase } from '../use-cases/game/join-game.use-case.js';
import { StartGameUseCase } from '../use-cases/game/start-game.use-case.js';
import { SubmitAnswerUseCase } from '../use-cases/game/submit-answer.use-case.js';
import { ResolveQuestionUseCase } from '../use-cases/game/resolve-question.use-case.js';
import { PlayerDisconnectUseCase } from '../use-cases/game/player-disconnect.use-case.js';

export class GameFacade {
  private createGameUseCase = new CreateGameUseCase();
  private joinGameUseCase = new JoinGameUseCase();
  private startGameUseCase = new StartGameUseCase();
  private submitAnswerUseCase = new SubmitAnswerUseCase();
  private resolveQuestionUseCase = new ResolveQuestionUseCase();
  private playerDisconnectUseCase = new PlayerDisconnectUseCase();

  public createGame(ws: WebSocket, data: CreateGameData): { gameId?: string; code?: string; error?: string } {
    return this.createGameUseCase.execute(ws, data);
  }

  public joinGame(ws: WebSocket, data: JoinGameData): { game?: Game; playerUser?: Player; error?: string } {
    return this.joinGameUseCase.execute(ws, data);
  }

  public startGame(ws: WebSocket, data: StartGameData): { game?: Game; error?: string } {
    return this.startGameUseCase.execute(ws, data);
  }

  public submitAnswer(ws: WebSocket, data: AnswerData): { game?: Game; allAnswered?: boolean; error?: string } {
    return this.submitAnswerUseCase.execute(ws, data);
  }

  public resolveQuestion(game: Game) {
    return this.resolveQuestionUseCase.execute(game);
  }

  public handlePlayerDisconnect(ws: WebSocket): { affectedGames: Game[] } {
    return this.playerDisconnectUseCase.execute(ws);
  }
}

export const gameFacade = new GameFacade();
