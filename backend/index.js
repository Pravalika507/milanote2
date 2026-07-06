require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const ALLOWED = /^http:\/\/localhost:\d+$/;

const io = new Server(server, {
  cors: {
    origin: (origin, cb) => cb(null, true),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.use(cors({ origin: (origin, cb) => cb(null, true) }));
app.use(express.json({ limit: '50mb' }));

app.use('/api/boards', require('./routes/boards'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/cards', require('./routes/cards'));
app.use('/api/trash', require('./routes/trash'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/link-preview', require('./routes/linkPreview'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join-board', (boardId) => {
    socket.join(boardId);
    console.log(`Socket ${socket.id} joined board ${boardId}`);
  });

  socket.on('cursor-move', ({ boardId, x, y, color }) => {
    socket.to(boardId).emit('cursor-update', {
      socketId: socket.id,
      x,
      y,
      color,
    });
  });

  socket.on('card-updated', ({ boardId, card }) => {
    socket.to(boardId).emit('card-changed', card);
  });

  socket.on('disconnect', () => {
    io.emit('cursor-leave', { socketId: socket.id });
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = parseInt(process.env.PORT || '5000', 10);

server.listen(PORT, () => {
  console.log(`\nBackend running at http://localhost:${PORT}`);
  console.log(`API: http://localhost:${PORT}/api`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n Port ${PORT} is already in use.`);
    console.error(`   Run this to free it: npx kill-port ${PORT}`);
    process.exit(1);
  } else {
    throw err;
  }
});
