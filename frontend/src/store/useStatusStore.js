// src/store/useStatusStore.js
import { create } from 'zustand';
import axiosInstance from '@/lib/axios';

const useStatusStore = create((set, get) => ({
  statuses:   [],
  myStatuses: [],
  isLoading:  false,

  fetchStatuses: async () => {
    set({ isLoading: true });
    try {
      const { data } = await axiosInstance.get('/status');
      set({ statuses: data.statuses, isLoading: false });
    } catch (err) {
      console.error('fetchStatuses:', err.message);
      set({ isLoading: false });
    }
  },

  fetchMyStatuses: async () => {
    try {
      const { data } = await axiosInstance.get('/status/my');
      set({ myStatuses: data.statuses });
    } catch (err) {
      console.error('fetchMyStatuses:', err.message);
    }
  },

  createStatus: async (formData) => {
    try {
      const { data } = await axiosInstance.post('/status', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      set((s) => ({ myStatuses: [data.status, ...s.myStatuses] }));
      return data.status;
    } catch (err) {
      throw err;
    }
  },

  viewStatus: async (statusId) => {
    try {
      await axiosInstance.put(`/status/${statusId}/view`);
    } catch (err) {
      console.error('viewStatus:', err.message);
    }
  },

  deleteStatus: async (statusId) => {
    try {
      await axiosInstance.delete(`/status/${statusId}`);
      set((s) => ({
        myStatuses: s.myStatuses.filter((st) => st._id !== statusId),
      }));
      return true;
    } catch (err) {
      return false;
    }
  },
}));

export default useStatusStore;