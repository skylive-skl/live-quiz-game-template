import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { users } from './store.js';
import { WSMessage, RegData } from './types.js';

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