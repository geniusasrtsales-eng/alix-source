import { create } from 'zustand';
import { api } from '../services/api.js';

interface CallState {
  activeCallId: string | null;
  callType: 'voice' | 'video';
  callStatus: 'idle' | 'calling' | 'connected' | 'ended';
  isCallModalOpen: boolean;
  isMuted: boolean;
  isCameraOff: boolean;
  targetUser: any | null;
  startCall: (targetUser: any, type: 'voice' | 'video') => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleCamera: () => void;
  closeModal: () => void;
}

export const useCallStore = create<CallState>((set, get) => ({
  activeCallId: null,
  callType: 'video',
  callStatus: 'idle',
  isCallModalOpen: false,
  isMuted: false,
  isCameraOff: false,
  targetUser: null,

  startCall: async (targetUser: any, type: 'voice' | 'video' = 'video') => {
    try {
      set({
        targetUser,
        callType: type,
        callStatus: 'calling',
        isCallModalOpen: true,
        isMuted: false,
        isCameraOff: type === 'voice',
      });

      const res = await api.createCall([targetUser.id], type);
      set({ activeCallId: res.id, callStatus: 'connected' });
    } catch (err) {
      console.error('Failed to initiate call:', err);
      set({ callStatus: 'idle', isCallModalOpen: false });
    }
  },

  endCall: async () => {
    const { activeCallId } = get();
    if (activeCallId) {
      try {
        await api.endCall(activeCallId);
      } catch {}
    }
    set({
      activeCallId: null,
      callStatus: 'ended',
      isCallModalOpen: false,
      targetUser: null,
    });
  },

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  toggleCamera: () => set((state) => ({ isCameraOff: !state.isCameraOff })),
  closeModal: () => set({ isCallModalOpen: false }),
}));
