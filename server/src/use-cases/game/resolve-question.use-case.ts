import { Game } from '../../types.js';

export class ResolveQuestionUseCase {
  public execute(game: Game) {
    const q = game.questions[game.currentQuestion];
    const correctIndex = q.correctIndex;
    const timeLimitSec = q.timeLimitSec;
    const basePoints = 1000;

    const playerResults = game.players.map(player => {
      const answer = game.playerAnswers.get(player.index);
      let answered = false;
      let correct = false;
      let pointsEarned = 0;

      if (answer) {
        answered = true;
        if (answer.answerIndex === correctIndex) {
          correct = true;
          const timeElapsed = (answer.timestamp - (game.questionStartTime || Date.now())) / 1000;
          const timeRemaining = Math.max(0, timeLimitSec - timeElapsed);
          pointsEarned = Math.round(basePoints * (timeRemaining / timeLimitSec));
          player.score += pointsEarned;
        }
      }

      return {
        name: player.name,
        answered,
        correct,
        pointsEarned,
        totalScore: player.score
      };
    });

    return {
      questionIndex: game.currentQuestion,
      correctIndex,
      playerResults
    };
  }
}
