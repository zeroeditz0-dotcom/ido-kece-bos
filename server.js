// Ido Kece Bos — standalone HTTP server (Node.js + Express + Socket.io)
// Sumber API: https://github.com/socketio/socket.io (v4.8.4, MIT) + https://github.com/expressjs/express
// Cara jalan:  npm install && node server.js   lalu buka http://localhost:3000
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.static('public')); // frontend di folder public/

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }, // untuk demo; di produksi ganti '*' dengan domain frontend kamu
});

// ---- helpers validasi (wajib: jangan percaya data dari client) ----
function cleanStr(s, max) {
  if (typeof s !== 'string') return '';
  s = s.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (s.length > max) s = s.slice(0, max);
  return s;
}
function cleanRoomId(s) {
  s = cleanStr(s, 48).toLowerCase().replace(/[^a-z0-9\-_]/g, '-');
  return s || 'ido-kece-1';
}
function cleanName(s) {
  s = cleanStr(s, 24);
  return s || 'Tamu';
}
function cleanVideoId(s) {
  if (typeof s !== 'string') return '';
  s = s.trim();
  const m = s.match(/[a-zA-Z0-9_\-]{11}/); // terima URL penuh atau ID mentah
  return m ? m[0] : '';
}
function userList(room) {
  return Object.keys(room.users).map((id) => ({ id, name: room.users[id] }));
}

// ---- state in-memory (sama seperti rancangan asli; ganti Redis/DB untuk produksi besar) ----
const rooms = {}; // roomId -> { users: {socketId: username}, videoId, videoState, videoTime }

io.on('connection', (socket) => {
  // User membuat atau join room
  socket.on('join_room', (data = {}) => {
    const roomId = cleanRoomId(data.roomId);
    const username = cleanName(data.username);
    if (!rooms[roomId]) {
      rooms[roomId] = { users: {}, videoId: cleanVideoId(data.videoId || ''), videoState: 'paused', videoTime: 0 };
    }
    const room = rooms[roomId];
    // 1 koneksi = 1 room: keluarkan dari room lama
    for (const rid of socket.rooms) {
      if (rid !== socket.id && rooms[rid] && rooms[rid].users[socket.id]) {
        delete rooms[rid].users[socket.id];
        socket.leave(rid);
        socket.to(rid).emit('user_left', { id: socket.id, users: userList(rooms[rid]) });
      }
    }
    room.users[socket.id] = username;
    socket.join(roomId);
    socket.emit('room_state', {
      roomId, yourId: socket.id,
      videoId: room.videoId, videoState: room.videoState, videoTime: room.videoTime,
      users: userList(room),
    });
    socket.to(roomId).emit('user_joined', { id: socket.id, name: username, users: userList(room) });
  });

  // Sync video: play / pause / seek / load
  socket.on('video_sync', (data = {}) => {
    const roomId = cleanRoomId(data.roomId);
    const room = rooms[roomId];
    if (!room || !room.users[socket.id]) return;
    const action = data.action === 'play' ? 'play'
      : data.action === 'load' ? 'load'
      : data.action === 'seek' ? 'seek' : 'pause';
    if (action === 'load') {
      const vid = cleanVideoId(data.videoId || '');
      if (!vid) return;
      room.videoId = vid;
      room.videoState = 'play';
      room.videoTime = 0;
    } else {
      const t = Number(data.time);
      room.videoTime = t >= 0 && t <= 86400 ? t : 0;
      room.videoState = action === 'play' ? 'play' : 'paused';
    }
    socket.to(roomId).emit('sync_video', {
      action, time: room.videoTime, videoId: room.videoId, from: socket.id,
    });
  });

  // Chat room
  socket.on('chat_msg', (data = {}) => {
    const roomId = cleanRoomId(data.roomId);
    const room = rooms[roomId];
    if (!room || !room.users[socket.id]) return;
    const text = cleanStr(data.text, 500);
    if (!text) return;
    io.to(roomId).emit('chat_msg', { id: socket.id, name: room.users[socket.id], text, at: Date.now() });
  });

  // Penerus sinyal WebRTC untuk voice chat (offer/answer/ICE)
  socket.on('voice_signal', (data = {}) => {
    const room = rooms[cleanRoomId(data.roomId)];
    if (!room || !room.users[socket.id]) return;
    const to = typeof data.to === 'string' ? data.to.slice(0, 64) : '';
    const kind = data.kind === 'offer' ? 'offer' : data.kind === 'answer' ? 'answer' : data.kind === 'ice' ? 'ice' : '';
    const payload = typeof data.payload === 'string' ? data.payload.slice(0, 6000) : '';
    if (!to || !kind || !payload || !room.users[to]) return;
    io.to(to).emit('voice_signal', { from: socket.id, kind, payload });
  });

  socket.on('disconnect', () => {
    for (const roomId of Object.keys(rooms)) {
      if (rooms[roomId].users[socket.id]) {
        delete rooms[roomId].users[socket.id];
        socket.to(roomId).emit('user_left', { id: socket.id, users: userList(rooms[roomId]) });
        if (Object.keys(rooms[roomId].users).length === 0) delete rooms[roomId];
      }
    }
  });
});

// Penting untuk hosting gratis (Render/Railway/Fly): pakai PORT dari environment
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('IDO KECE BOS jalan di http://localhost:' + PORT);
});
