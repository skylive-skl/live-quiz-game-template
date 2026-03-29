import { WebSocketServer, WebSocket } from 'ws';
import { wsController } from './controllers/ws.controller.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

const wss = new WebSocketServer({ port: PORT }, () => {
  console.log(`WebSocket server started on ws://localhost:${PORT}`);
});

wss.on('connection', (ws: WebSocket) => {
  console.log('New client connected');

  ws.on('message', (message: string) => {
    wsController.handleMessage(ws, message.toString());
  });

  ws.on('close', () => {
    wsController.handleDisconnect(ws);
  });
});