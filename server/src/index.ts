import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { users, games } from './store.js';
import { WSMessage, RegData, CreateGameData, Game } from './types.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

const wss = new WebSocketServer({ port: PORT }, () => {
  console.log(`WebSocket server started on ws://localhost:${PORT}`);
});

wss.on('connection', (ws: WebSocket) => {
  console.log('New client connected');

  ws.on('message', (message: string) => {
    try {
      const parsedMessage: WSMessage = JSON.parse(message.toString());
      
      switch (parsedMessage.type) {
        case 'reg':
          handleRegistration(ws, parsedMessage.data, parsedMessage.id);
          break;
        case 'create_game':
          handleCreateGame(ws, parsedMessage.data, parsedMessage.id);
          break;
        default:
          console.warn('Unknown message type:', parsedMessage.type);
      }
    } catch (error) {
      console.error('Invalid JSON received:', error);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

function handleRegistration(ws: WebSocket, data: RegData, id: number) {
  const { name, password } = data;
  
  let userIndex = '';
  let error = false;
  let errorText = '';

  for (const [key, user] of users.entries()) {
    if (user.name === name) {
      if (user.password !== password) {
        error = true;
        errorText = 'Invalid password for this existing name.';
      } else {
        userIndex = user.index;
      }
      break;
    }
  }

  if (error) {
    ws.send(JSON.stringify({
      type: 'reg',
      data: { name, index: '', error: true, errorText },
      id
    }));
    return;
  }

  if (!userIndex) {
    userIndex = crypto.randomUUID();
    users.set(userIndex, { name, password, index: userIndex });
  }

  const user = users.get(userIndex);
  if (user) {
    user.ws = ws;
  }

  ws.send(JSON.stringify({
    type: 'reg',
    data: { name, index: userIndex, error: false, errorText: '' },
    id
  }));
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function handleCreateGame(ws: WebSocket, data: CreateGameData, id: number) {
  let hostIndex = '';
  for (const [key, user] of users.entries()) {
    if (user.ws === ws) {
      hostIndex = user.index;
      break;
    }
  }

  if (!hostIndex) {
    console.error('User not authenticated, cannot create game');
    return;
  }

  const gameId = crypto.randomUUID();
  let code = '';
  
  let codeExists = true;
  while(codeExists) {
    code = generateRoomCode();
    codeExists = false;
    for (const [_, game] of games.entries()) {
      if (game.code === code) {
        codeExists = true;
        break;
      }
    }
  }

  const newGame: Game = {
    id: gameId,
    code,
    hostId: hostIndex,
    questions: data.questions,
    players: [],
    currentQuestion: -1,
    status: 'waiting',
    playerAnswers: new Map()
  };

  games.set(gameId, newGame);

  ws.send(JSON.stringify({
    type: 'game_created',
    data: { gameId, code },
    id
  }));
}