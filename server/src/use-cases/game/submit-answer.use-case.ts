import { WebSocket } from 'ws';
import { gameRepository } from '../../repositories/game.repository.js';
import { userRepository } from '../../repositories/user.repository.js';
import { AnswerData, Game, Player } from '../../types.js';

export class SubmitAnswerUseCase {
  public execute(ws: WebSocket, data: AnswerData): { game?: Game; allAnswered?: boolean; error?: string } {
    const user = userRepository.findByWs(ws);
    if (!user) {
      return { error: 'User not authenticated' };
    }

    const game = gameRepository.findById(data.gameId);
    if (!game) {
      return { error: 'Game not found' };
    }

    if (game.status !== 'in_progress' || game.currentQuestion !== data.questionIndex) {
      return { error: 'Invalid game state or question index' };
    }

    const player = game.players.find(p => p.index === user.index);
    if (!player) {
      return { error: 'User is not a player in this game' };
    }

    if (game.playerAnswers.has(user.index)) {
      return { error: 'Player already answered' };
    }

    game.playerAnswers.set(user.index, {
      answerIndex: data.answerIndex,
      timestamp: Date.now()
    });

    const allAnswered = game.playerAnswers.size === game.players.length;

    return { game, allAnswered };
  }
}
