// src/store/useAuthStore.js
// Talks to these backend routes:
//   POST /api/auth/signup    → { success, token, user }
//   POST /api/auth/login     → { success, token, user }
//   POST /api/auth/logout    → { success, message }
//   GET  /api/auth/me        → { success, user }
import { create } from 'zustand';
import axiosInstance from '@/lib/axios';
import { connectSocket, disconnectSocket } from '@/lib/socket';

const useAuthStore = create((set, get) => ({
  user:            null,
  token:           null,
  isAuthenticated: false,
  isLoading:       false,
  error:           null,

  // ── Read saved session on app boot ────────────────────────────
  initAuth: () => {
    if (typeof window === 'undefined') return;
    const token   = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ user, token, isAuthenticated: true });
        connectSocket(user._id);
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  },

  // ── SIGNUP → POST /api/auth/signup ─────────────────────────────
  // Backend expects: { name, email, password }
  // Backend returns: { success, token, user: { _id, name, email,
  //                    avatar, about, isOnline, lastSeen } }
  signup: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await axiosInstance.post('/auth/signup', {
        name, email, password,
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      connectSocket(data.user._id);
      set({
        user: data.user,
        token: data.token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Signup failed.';
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  // ── LOGIN → POST /api/auth/login ───────────────────────────────
  // Backend expects: { email, password }
  // Backend returns: { success, token, user }
  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await axiosInstance.post('/auth/login', {
        email, password,
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      connectSocket(data.user._id);
      set({
        user: data.user,
        token: data.token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed.';
      set({ isLoading: false, error: message });
      return { success: false, message };
    }
  },

  // ── LOGOUT → POST /api/auth/logout ─────────────────────────────
  logout: async () => {
    try {
      await axiosInstance.post('/auth/logout');
    } catch (_) {}
    disconnectSocket();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null, isAuthenticated: false, error: null });
  },

  // ── Update user in state after profile edit ────────────────────
  updateUser: (updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;