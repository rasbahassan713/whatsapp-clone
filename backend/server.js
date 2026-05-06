

// backend/server.js
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const mongoose   = require('mongoose');
const cors       = require('cors');
const dotenv     = require('dotenv');
const path       = require('path');
const fs         = require('fs');

dotenv.config();

// ── Auto-create uploads ───────────────────────────────────────
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 uploads/ created');
}

console.log('\n🔧 ENV:');
console.log('  PORT      :', process.env.PORT);
console.log('  MONGO_URI :', process.env.MONGO_URI ? '✅' : '❌');
console.log('  JWT_SECRET:', process.env.JWT_SECRET ? '✅' : '❌');
console.log('');

const app    = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://192.168.1.126:3000', 

];

const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'], credentials: true },
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));

// ── MongoDB ───────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch((e) => { console.error('❌ MongoDB:', e.message); process.exit(1); });

// ── Health ────────────────────────────────────────────────────
app.get('/', (req, res) => res.json({ status: 'WhatsApp API 🚀' }));

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',            require('./routes/authRoutes'));
app.use('/api/chats',           require('./routes/chatRoutes'));
app.use('/api/messages',        require('./routes/messageRoutes'));
app.use('/api/message-actions', require('./routes/messageActionRoutes'));
app.use('/api/groups',          require('./routes/groupRoutes'));
app.use('/api/status',          require('./routes/statusRoutes'));
app.use('/api/block',           require('./routes/blockRoutes'));
app.use('/api/stars',           require('./routes/starRoutes'));

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `${req.url} not found` });
});

// ── Error ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('💥', err.message);
  res.status(500).json({ success: false, message: err.message });
});

// ── Socket ────────────────────────────────────────────────────
require('./socket/socketHandler')(io);

const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => console.log(`🚀 http://localhost:${PORT}\n`));
// server.listen(PORT, '0.0.0.0',()=>{
//   console.log('backend is live');
//   console.log("network: http://192.168.1.126:${PORT}")
// });