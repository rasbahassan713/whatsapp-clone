// src/store/useCallStore.js
import { create } from 'zustand';

const useCallStore = create((set) => ({
  // incoming call
  incomingCall: null,
  // active call
  activeCall:   null,
  // call status
  callStatus:   null, // 'ringing'|'connected'|'ended'|'rejected'|'missed'

  setIncomingCall: (call) => set({ incomingCall: call }),
  setActiveCall:   (call) => set({ activeCall: call }),
  setCallStatus:   (s)    => set({ callStatus: s }),

  endCall: () => set({
    incomingCall: null,
    activeCall:   null,
    callStatus:   null,
  }),
}));

export default useCallStore;