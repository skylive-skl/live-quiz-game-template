import { Game } from '../types.js';
import { wsBroadcaster } from '../adapters/ws-broadcaster.js';
import { gameFacade } from './game.facade.js';

export class GameLoopService {
  public sendQuestion(game: Game) {
    const q = game.questions[game.currentQuestion];

    const questionMsg = {
      type: 'question',
      data: {
        questionNumber: game.currentQuestion + 1,
        totalQuestions: game.questions.length,
        text: q.text,
        options: q.options,
        timeLimitSec: q.timeLimitSec
      },
      id: 0
    };

    game.questionStartTime = Date.now();
    game.playerAnswers.clear();

    game.players.forEach(p => {
      p.hasAnswered = false;
      p.answerTime = undefined;
      p.answeredCorrectly = undefined;
    });

    if (game.questionTimer) {
      clearTimeout(game.questionTimer);
    }

    game.questionTimer = setTimeout(() => {
      this.handleTimerExpiration(game);
    }, (q.timeLimitSec + 1) * 1000);

    wsBroadcaster.broadcastToGame(game, questionMsg);
  }

  public handleTimerExpiration(game: Game) {
    if (game.status !== 'in_progress') return;

    const resultData = gameFacade.resolveQuestion(game);

    wsBroadcaster.broadcastToGame(game, {
      type: 'question_result',
      data: resultData,
      id: 0
    });

    game.currentQuestion++;

    if (game.currentQuestion < game.questions.length) {
      setTimeout(() => {
        this.sendQuestion(game);
      }, 3000);
    } else {
      game.status = 'finished';

      const scoreboard = game.players
        .map(p => ({
          name: p.name,
          score: p.score
        }))
        .sort((a, b) => b.score - a.score)
        .map((p, index) => ({
          ...p,
          rank: index + 1
        }));

      wsBroadcaster.broadcastToGame(game, {
        type: 'game_finished',
        data: { scoreboard },
        id: 0
      });
    }
  }
}

export const gameLoopService = new GameLoopService();
