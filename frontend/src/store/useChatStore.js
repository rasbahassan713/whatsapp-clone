
// src/store/useChatStore.js
import { create } from 'zustand';
import axiosInstance from '@/lib/axios';

const useChatStore = create((set, get) => ({
  chats:          [],
  activeChat:     null,
  messages:       [],
  users:          [],
  isLoadingChats: false,
  isLoadingMsgs:  false,
  typingUsers:    {},
  onlineUsers:    {},
  lastSeenMap:    {},
  searchQuery:    '',
  unreadCounts:   {},
  totalUnread:    0,

  // ── Fetch all users ───────────────────────────────────────────
  fetchUsers: async () => {
    try {
      const { data } = await axiosInstance.get('/auth/users');
      set({ users: data.users });
    } catch (err) {
      console.error('fetchUsers:', err.message);
    }
  },

  // ── Fetch all chats ───────────────────────────────────────────
  fetchChats: async () => {
    set({ isLoadingChats: true });
    try {
      const { data } = await axiosInstance.get('/chats');
      set({ chats: data.chats, isLoadingChats: false });
    } catch (err) {
      set({ isLoadingChats: false });
    }
  },

  // ── Open / create a chat ──────────────────────────────────────
  accessChat: async (userId) => {
    try {
      const { data } = await axiosInstance.post('/chats', { userId });
      const { chats } = get();
      const exists = chats.find((c) => c._id === data.chat._id);
      if (!exists) set({ chats: [data.chat, ...chats] });
      set({ activeChat: data.chat });
      return data.chat;
    } catch (err) {
      console.error('accessChat:', err.message);
    }
  },

  // ── Fetch messages ────────────────────────────────────────────
  fetchMessages: async (chatId) => {
    set({ isLoadingMsgs: true, messages: [] });
    try {
      const { data } = await axiosInstance.get(`/messages/${chatId}`);
      set({ messages: data.messages, isLoadingMsgs: false });
      get().clearUnread(chatId);
    } catch (err) {
      set({ isLoadingMsgs: false });
    }
  },

  // ── Send message ──────────────────────────────────────────────
  sendMessage: async (chatId, content, file = null) => {
    try {
      let response;
      if (file) {
        const formData = new FormData();
        formData.append('chatId',  chatId);
        formData.append('content', content || '');
        formData.append('file',    file);
        response = await axiosInstance.post('/messages', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        response = await axiosInstance.post('/messages', { chatId, content });
      }

      const msg = response.data.message;

      set((s) => ({ messages: [...s.messages, msg] }));

      set((s) => ({
        chats: s.chats
          .map((c) =>
            c._id === chatId
              ? { ...c, lastMessage: msg, updatedAt: new Date().toISOString() }
              : c
          )
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
      }));

      return msg;
    } catch (err) {
      console.error('sendMessage:', err.message);
    }
  },

  // ── Mark seen ─────────────────────────────────────────────────
  markSeen: async (chatId) => {
    try {
      await axiosInstance.put(`/messages/seen/${chatId}`);
      get().clearUnread(chatId);
    } catch (err) {
      console.error('markSeen:', err.message);
    }
  },

  // ── Clear chat (for me) ───────────────────────────────────────
  clearChat: async (chatId) => {
    try {
      const { data } = await axiosInstance.delete(
        `/message-actions/clear/${chatId}`
      );
      if (data.success) {
        // If this is the active chat, clear messages
        if (get().activeChat?._id === chatId) {
          set({ messages: [] });
        }
        // Update sidebar last message
        set((s) => ({
          chats: s.chats.map((c) =>
            c._id === chatId
              ? { ...c, lastMessage: null }
              : c
          ),
        }));
        return true;
      }
    } catch (err) {
      console.error('clearChat:', err.message);
      return false;
    }
  },

  // ── Delete conversation ───────────────────────────────────────
  deleteConversation: async (chatId) => {
    try {
      const { data } = await axiosInstance.delete(
        `/message-actions/conversation/${chatId}`
      );
      if (data.success) {
        // Remove from sidebar
        set((s) => ({
          chats:      s.chats.filter((c) => c._id !== chatId),
          activeChat: s.activeChat?._id === chatId ? null : s.activeChat,
          messages:   s.activeChat?._id === chatId ? [] : s.messages,
        }));
        return true;
      }
    } catch (err) {
      console.error('deleteConversation:', err.message);
      return false;
    }
  },

  // ── Socket: receive message ───────────────────────────────────
  receiveMessage: (message) => {
    const { activeChat, messages, chats } = get();

    if (activeChat?._id === message.chat) {
      const exists = messages.find((m) => m._id === message._id);
      if (!exists) set({ messages: [...messages, message] });
    } else {
      get().incrementUnread(message.chat);
    }

    set({
      chats: chats
        .map((c) =>
          c._id === message.chat
            ? { ...c, lastMessage: message, updatedAt: new Date().toISOString() }
            : c
        )
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    });
  },

  // ── Socket: edit message ──────────────────────────────────────
  editMessageInStore: (updatedMessage) => {
    set((s) => ({
      messages: s.messages.map((m) =>
        m._id === updatedMessage._id
          ? {
              ...m,
              content:         updatedMessage.content,
              isEdited:        true,
              editedAt:        updatedMessage.editedAt,
              originalContent: updatedMessage.originalContent || m.originalContent,
            }
          : m
      ),
    }));
  },

  // ── Socket: delete message ────────────────────────────────────
  deleteMessageInStore: (messageId, type) => {
    if (type === 'everyone') {
      set((s) => ({
        messages: s.messages.map((m) =>
          m._id === messageId
            ? { ...m, deletedForEveryone: true, content: '', fileUrl: '' }
            : m
        ),
      }));
    } else {
      set((s) => ({
        messages: s.messages.filter((m) => m._id !== messageId),
      }));
    }
  },

  // ── Socket: update message status ────────────────────────────
  updateMessageStatus: (chatId, messageId, status) => {
    set((s) => ({
      messages: s.messages.map((m) => {
        if (messageId && m._id === messageId) return { ...m, status };
        if (!messageId && m.chat === chatId)  return { ...m, status };
        return m;
      }),
    }));
  },

  // ── Socket: user online/offline ──────────────────────────────
  setUserOnline: (userId, isOnline, lastSeen = null) => {
    set((s) => ({
      onlineUsers: { ...s.onlineUsers, [userId]: isOnline },
      lastSeenMap: lastSeen
        ? { ...s.lastSeenMap, [userId]: lastSeen }
        : s.lastSeenMap,
    }));
  },

  // ── Socket: typing ────────────────────────────────────────────
  setTyping: (chatId, userId, isTyping) => {
    set((s) => {
      const chatTypers = { ...(s.typingUsers[chatId] || {}) };
      if (isTyping) chatTypers[userId] = true;
      else          delete chatTypers[userId];
      return { typingUsers: { ...s.typingUsers, [chatId]: chatTypers } };
    });
  },

  // ── Unread counts ─────────────────────────────────────────────
  incrementUnread: (chatId) => {
    set((s) => {
      const updated = {
        ...s.unreadCounts,
        [chatId]: (s.unreadCounts[chatId] || 0) + 1,
      };
      return {
        unreadCounts: updated,
        totalUnread:  Object.values(updated).reduce((a, b) => a + b, 0),
      };
    });
  },

  clearUnread: (chatId) => {
    set((s) => {
      const updated = { ...s.unreadCounts, [chatId]: 0 };
      return {
        unreadCounts: updated,
        totalUnread:  Object.values(updated).reduce((a, b) => a + b, 0),
      };
    });
  },

  setActiveChat:  (chat) => set({ activeChat: chat }),
  setSearchQuery: (q)    => set({ searchQuery: q }),

  reset: () => set({
    chats: [], activeChat: null, messages: [],
    users: [], typingUsers: {}, onlineUsers: {},
    lastSeenMap: {}, searchQuery: '',
    unreadCounts: {}, totalUnread: 0,
  }),
}));

export default useChatStore;