import { WebSocket } from 'ws';
import { gameFacade } from '../../services/game.facade.js';
import { gameLoopService } from '../../services/game-loop.service.js';
import { wsBroadcaster } from '../../adapters/ws-broadcaster.js';

export class GameHandler {
  public handleCreateGame(ws: WebSocket, data: any, id: number) {
    const { gameId, code, error } = gameFacade.createGame(ws, data);
    
    if (error) {
      console.error('Create game error:', error);
      return;
    }

    ws.send(JSON.stringify({
      type: 'game_created',
      data: { gameId, code },
      id
    }));
  }

  public handleJoinGame(ws: WebSocket, data: any, id: number) {
    const result = gameFacade.joinGame(ws, data);
    
    if (result.error || !result.game || !result.playerUser) {
      console.error('Join game error:', result.error);
      return;
    }

    const { game, playerUser } = result;

    ws.send(JSON.stringify({
      type: 'game_joined',
      data: { gameId: game.id },
      id
    }));

    wsBroadcaster.broadcastToGame(game, {
      type: 'player_joined',
      data: {
        playerName: playerUser.name,
        playerCount: game.players.length
      },
      id: 0
    });

    const updatePlayersMsg = {
      type: 'update_players',
      data: game.players.map(p => ({
        name: p.name,
        index: p.index,
        score: p.score
      })),
      id: 0
    };
    wsBroadcaster.broadcastToGame(game, updatePlayersMsg);
  }

  public handleStartGame(ws: WebSocket, data: any, id: number) {
    const { game, error } = gameFacade.startGame(ws, data);
    if (error || !game) {
      console.error('Start game error:', error);
      return;
    }

    gameLoopService.sendQuestion(game);
  }

  public handleAnswer(ws: WebSocket, data: any, id: number) {
    const { game, allAnswered, error } = gameFacade.submitAnswer(ws, data);
    
    if (error || !game) {
      console.error('Submit answer error:', error);
      return;
    }

    ws.send(JSON.stringify({
      type: 'answer_accepted',
      data: { questionIndex: data.questionIndex },
      id
    }));

    if (allAnswered) {
      if (game.questionTimer) clearTimeout(game.questionTimer);
      gameLoopService.handleTimerExpiration(game);
    }
  }

  public handleDisconnect(ws: WebSocket) {
    const { affectedGames } = gameFacade.handlePlayerDisconnect(ws);
    
    affectedGames.forEach(game => {
      const updatePlayersMsg = {
        type: 'update_players',
        data: game.players.map(p => ({
          name: p.name,
          index: p.index,
          score: p.score
        })),
        id: 0
      };
      wsBroadcaster.broadcastToGame(game, updatePlayersMsg);

      if (game.status === 'in_progress' && game.players.length > 0 && game.playerAnswers.size === game.players.length) {
        if (game.questionTimer) clearTimeout(game.questionTimer);
        gameLoopService.handleTimerExpiration(game);
      }
    });
  }
}

export const gameHandler = new GameHandler();
