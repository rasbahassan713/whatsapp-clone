
// backend/socket/socketHandler.js
const User         = require('../models/User');
const Message      = require('../models/Message');
const Chat         = require('../models/Chat');
const GroupMessage = require('../models/GroupMessage');
const Group        = require('../models/Group');

const onlineUsers = new Map(); // userId → socketId

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Connected: ${socket.id}`);

    // ── USER ONLINE ───────────────────────────────────────────
    socket.on('user:online', async (userId) => {
      try {
        if (!userId) return;
        socket.userId = userId.toString();

        // Replace old socket if reconnecting
        onlineUsers.set(userId.toString(), socket.id);

        await User.findByIdAndUpdate(userId, {
          isOnline: true,
          socketId: socket.id,
          lastSeen: new Date(),
        });

        io.emit('user:status', { userId: userId.toString(), isOnline: true });
        console.log(`✅ Online: ${userId} | Total: ${onlineUsers.size}`);
      } catch (err) {
        console.error('user:online:', err.message);
      }
    });

    // ── JOIN CHAT ─────────────────────────────────────────────
    socket.on('chat:join', (chatId) => {
      socket.join(chatId);
    });

    socket.on('chat:leave', (chatId) => {
      socket.leave(chatId);
    });

    // ── JOIN GROUP ────────────────────────────────────────────
    socket.on('group:join', (groupId) => {
      socket.join(`group:${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    // ── SEND MESSAGE ──────────────────────────────────────────
    socket.on('message:send', async (message) => {
      try {
        const chat = await Chat.findById(message.chat)
          .populate('participants', '_id');
        if (!chat) return;

        chat.participants.forEach((p) => {
          if (p._id.toString() === socket.userId) return;
          const rid = onlineUsers.get(p._id.toString());
          if (rid) {
            io.to(rid).emit('message:receive', message);
            Message.findByIdAndUpdate(message._id, { status: 'delivered' })
              .catch(console.error);
            socket.emit('message:status', {
              messageId: message._id,
              chatId:    message.chat,
              status:    'delivered',
            });
          }
        });
      } catch (err) {
        console.error('message:send:', err.message);
      }
    });

    // ── MESSAGE SEEN ──────────────────────────────────────────
    socket.on('message:seen', async ({ chatId, userId }) => {
      try {
        await Message.updateMany(
          { chat: chatId, sender: { $ne: userId }, status: { $ne: 'seen' } },
          { status: 'seen', $addToSet: { seenBy: userId } }
        );

        const chat = await Chat.findById(chatId).populate('participants', '_id');
        if (!chat) return;

        chat.participants.forEach((p) => {
          if (p._id.toString() === userId.toString()) return;
          const sid = onlineUsers.get(p._id.toString());
          if (sid) io.to(sid).emit('message:seen', { chatId, userId });
        });
      } catch (err) {
        console.error('message:seen:', err.message);
      }
    });

    // ── TYPING ────────────────────────────────────────────────
    socket.on('typing:start', ({ chatId, userId, userName }) => {
      socket.to(chatId).emit('typing:start', { chatId, userId, userName });
    });

    socket.on('typing:stop', ({ chatId, userId }) => {
      socket.to(chatId).emit('typing:stop', { chatId, userId });
    });

    // ── MESSAGE EDITED ────────────────────────────────────────
    socket.on('message:edited', ({ chatId, message }) => {
      socket.to(chatId).emit('message:edited', { chatId, message });
    });

    // ── MESSAGE DELETED FOR EVERYONE ──────────────────────────
    socket.on('message:deleted-for-everyone', ({ chatId, messageId }) => {
      io.to(chatId).emit('message:deleted-for-everyone', { chatId, messageId });
    });

    // ── GROUP MESSAGE ─────────────────────────────────────────
    socket.on('group:message:send', async (data) => {
      try {
        const { groupId, message } = data;
        // Send to all group members except sender
        socket.to(`group:${groupId}`).emit('group:message:receive', {
          groupId, message,
        });
      } catch (err) {
        console.error('group:message:send:', err.message);
      }
    });

    // ── GROUP UPDATED ─────────────────────────────────────────
    socket.on('group:updated', ({ groupId, group }) => {
      io.to(`group:${groupId}`).emit('group:updated', { groupId, group });
    });

    // ── GROUP DELETED ─────────────────────────────────────────
    socket.on('group:deleted', ({ groupId }) => {
      io.to(`group:${groupId}`).emit('group:deleted', { groupId });
    });

    // ── CONVERSATION DELETED ──────────────────────────────────
    socket.on('conversation:deleted', ({ chatId }) => {
      io.to(chatId).emit('conversation:deleted', { chatId });
    });

    // ── CALL EVENTS ───────────────────────────────────────────
    socket.on('call:initiate', ({ to, from, callType, callerName, callerAvatar }) => {
      const recipientSocket = onlineUsers.get(to);
      if (recipientSocket) {
        io.to(recipientSocket).emit('call:incoming', {
          from, callType, callerName, callerAvatar,
        });
      }
    });

    socket.on('call:accept', ({ to, from }) => {
      const callerSocket = onlineUsers.get(to);
      if (callerSocket) {
        io.to(callerSocket).emit('call:accepted', { from });
      }
    });

    socket.on('call:reject', ({ to, from }) => {
      const callerSocket = onlineUsers.get(to);
      if (callerSocket) {
        io.to(callerSocket).emit('call:rejected', { from });
      }
    });

    socket.on('call:end', ({ to, from }) => {
      const otherSocket = onlineUsers.get(to);
      if (otherSocket) {
        io.to(otherSocket).emit('call:ended', { from });
      }
    });

    socket.on('call:busy', ({ to }) => {
      const otherSocket = onlineUsers.get(to);
      if (otherSocket) {
        io.to(otherSocket).emit('call:busy');
      }
    });

    // ── USER BLOCKED ──────────────────────────────────────────
    socket.on('user:blocked', ({ blockedId }) => {
      const blockedSocket = onlineUsers.get(blockedId);
      if (blockedSocket) {
        io.to(blockedSocket).emit('user:blocked', { blockerId: socket.userId });
      }
    });

    // ── DISCONNECT ────────────────────────────────────────────
    socket.on('disconnect', async (reason) => {
      try {
        const userId = socket.userId;
        if (!userId) return;

        // Only mark offline if this IS the current socket
        const currentSocket = onlineUsers.get(userId);
        if (currentSocket !== socket.id) return;

        onlineUsers.delete(userId);
        const lastSeen = new Date();

        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen,
          socketId: '',
        });

        io.emit('user:status', { userId, isOnline: false, lastSeen });
        console.log(`❌ Offline: ${userId} | Total: ${onlineUsers.size}`);
      } catch (err) {
        console.error('disconnect:', err.message);
      }
    });
  });
};

module.exports = socketHandler;