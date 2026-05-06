// src/store/useGroupStore.js
import { create } from 'zustand';
import axiosInstance from '@/lib/axios';

const useGroupStore = create((set, get) => ({
  groups:        [],
  activeGroup:   null,
  groupMessages: [],
  isLoading:     false,
  isLoadingMsgs: false,

  fetchGroups: async () => {
    set({ isLoading: true });
    try {
      const { data } = await axiosInstance.get('/groups');
      set({ groups: data.groups, isLoading: false });
    } catch (err) {
      console.error('fetchGroups:', err.message);
      set({ isLoading: false });
    }
  },

  createGroup: async (formData) => {
    try {
      const { data } = await axiosInstance.post('/groups', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      set((s) => ({ groups: [data.group, ...s.groups] }));
      return data.group;
    } catch (err) {
      console.error('createGroup:', err.message);
      throw err;
    }
  },

  updateGroup: async (groupId, formData) => {
    try {
      const { data } = await axiosInstance.put(`/groups/${groupId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      set((s) => ({
        groups:      s.groups.map((g) => g._id === groupId ? data.group : g),
        activeGroup: s.activeGroup?._id === groupId ? data.group : s.activeGroup,
      }));
      return data.group;
    } catch (err) {
      throw err;
    }
  },

  deleteGroup: async (groupId) => {
    try {
      await axiosInstance.delete(`/groups/${groupId}`);
      set((s) => ({
        groups:      s.groups.filter((g) => g._id !== groupId),
        activeGroup: s.activeGroup?._id === groupId ? null : s.activeGroup,
        groupMessages: s.activeGroup?._id === groupId ? [] : s.groupMessages,
      }));
      return true;
    } catch (err) {
      console.error('deleteGroup:', err.message);
      return false;
    }
  },

  addMember: async (groupId, userId) => {
    try {
      const { data } = await axiosInstance.post(`/groups/${groupId}/members`, { userId });
      set((s) => ({
        groups:      s.groups.map((g) => g._id === groupId ? data.group : g),
        activeGroup: s.activeGroup?._id === groupId ? data.group : s.activeGroup,
      }));
      return data.group;
    } catch (err) {
      throw err;
    }
  },

  removeMember: async (groupId, userId) => {
    try {
      await axiosInstance.delete(`/groups/${groupId}/members/${userId}`);
      set((s) => ({
        groups: s.groups.map((g) =>
          g._id === groupId
            ? { ...g, members: g.members.filter((m) => m._id !== userId) }
            : g
        ),
      }));
      return true;
    } catch (err) {
      throw err;
    }
  },

  setActiveGroup: (group) => set({
    activeGroup:   group,
    groupMessages: [],
  }),

  fetchGroupMessages: async (groupId) => {
    set({ isLoadingMsgs: true, groupMessages: [] });
    try {
      const { data } = await axiosInstance.get(`/groups/${groupId}/messages`);
      set({ groupMessages: data.messages, isLoadingMsgs: false });
      // Mark seen
      await axiosInstance.put(`/groups/${groupId}/messages/seen`);
    } catch (err) {
      console.error('fetchGroupMessages:', err.message);
      set({ isLoadingMsgs: false });
    }
  },

  sendGroupMessage: async (groupId, content, file = null) => {
    try {
      let response;
      if (file) {
        const fd = new FormData();
        fd.append('content', content || '');
        fd.append('file',    file);
        response = await axiosInstance.post(
          `/groups/${groupId}/messages`, fd,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
      } else {
        response = await axiosInstance.post(
          `/groups/${groupId}/messages`, { content }
        );
      }
      const msg = response.data.message;
      set((s) => ({ groupMessages: [...s.groupMessages, msg] }));
      set((s) => ({
        groups: s.groups.map((g) =>
          g._id === groupId
            ? { ...g, lastMessage: msg, updatedAt: new Date().toISOString() }
            : g
        ),
      }));
      return msg;
    } catch (err) {
      console.error('sendGroupMessage:', err.message);
    }
  },

  receiveGroupMessage: (groupId, message) => {
    const { activeGroup, groupMessages } = get();
    if (activeGroup?._id === groupId) {
      const exists = groupMessages.find((m) => m._id === message._id);
      if (!exists) set({ groupMessages: [...groupMessages, message] });
    }
    set((s) => ({
      groups: s.groups.map((g) =>
        g._id === groupId
          ? { ...g, lastMessage: message, updatedAt: new Date().toISOString() }
          : g
      ),
    }));
  },

  clearGroupChat: async (groupId) => {
    try {
      await axiosInstance.delete(`/groups/${groupId}/clear`);
      const { activeGroup } = get();
      if (activeGroup?._id === groupId) {
        set({ groupMessages: [] });
      }
      return true;
    } catch (err) {
      return false;
    }
  },

  reset: () => set({ groups: [], activeGroup: null, groupMessages: [] }),
}));

export default useGroupStore;