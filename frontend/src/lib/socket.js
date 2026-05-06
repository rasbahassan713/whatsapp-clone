

import { io } from 'socket.io-client';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

let socket = null;

// Get singleton socket instance
export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    // 🔥 GLOBAL DEBUG LISTENERS (VERY IMPORTANT)
    socket.on('connect', () => {
      console.log('🟢 Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('🔴 Socket disconnected');
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Socket error:', err.message);
    });
  }

  return socket;
};

// Connect after login
export const connectSocket = (userId) => {
  const s = getSocket();

  if (!s.connected) {
    s.connect();

    // Wait a moment to ensure connection
    s.on('connect', () => {
      console.log('🚀 Emitting user:online');
      s.emit('user:online', userId);
    });
  }

  return s;
};

// Disconnect on logout
export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
  }
};

export default getSocket;