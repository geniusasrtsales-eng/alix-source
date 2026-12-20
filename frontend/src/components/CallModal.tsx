import React, { useState, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Minimize2,
  Maximize2,
  Volume2,
  ShieldCheck,
} from 'lucide-react';
import { useCallStore } from '../stores/callStore.js';

export const CallModal: React.FC = () => {
  const {
    activeCallId,
    callType,
    callStatus,
    isCallModalOpen,
    targetUser,
    isMuted,
    isCameraOff,
    toggleMute,
    toggleCamera,
    endCall,
    closeModal,
  } = useCallStore();

  const [isMinimized, setIsMinimized] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    let timer: any;
    if (callStatus === 'connected') {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(timer);
  }, [callStatus]);

  if (!isCallModalOpen) return null;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Minimized Floating Widget
  if (isMinimized) {
    return (
      <div className="fixed bottom-20 right-6 z-50 bg-alix-navy text-white px-4 py-3 rounded-2xl shadow-2xl border border-alix-emerald flex items-center gap-3 animate-pulse-subtle">
        <div className="w-8 h-8 rounded-full bg-alix-emerald/20 flex items-center justify-center text-alix-emerald">
          <Volume2 className="w-4 h-4 animate-bounce" />
        </div>
        <div>
          <span className="text-xs font-bold block">{targetUser?.username || 'Active Call'}</span>
          <span className="text-[10px] text-alix-mint font-mono">{formatDuration(callDuration)}</span>
        </div>
        <button
          onClick={() => setIsMinimized(false)}
          className="p-1.5 rounded-full hover:bg-white/20 text-white ml-2"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={endCall}
          className="p-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white ml-1"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Full Call Screen Modal
  return (
    <div className="fixed inset-0 z-50 bg-alix-navy/95 backdrop-blur-md flex flex-col justify-between p-6 select-none animate-fadeIn">
      {/* Top Bar */}
      <div className="flex items-center justify-between z-20">
        <div className="flex items-center gap-2 text-alix-mint text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-full backdrop-blur">
          <ShieldCheck className="w-4 h-4 text-alix-emerald" />
          <span>ALIX End-to-End Encrypted WebRTC</span>
        </div>

        <button
          onClick={() => setIsMinimized(true)}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Minimize Call"
        >
          <Minimize2 className="w-5 h-5" />
        </button>
      </div>

      {/* Main Video / Participant Stage */}
      <div className="relative flex-1 flex flex-col items-center justify-center my-6">
        {callType === 'video' && !isCameraOff ? (
          <div className="relative w-full max-w-3xl aspect-video rounded-3xl overflow-hidden bg-slate-900 border border-white/10 shadow-2xl flex items-center justify-center">
            {/* Target participant simulated feed */}
            <img
              src={targetUser?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=600&fit=crop'}
              alt={targetUser?.username}
              className="w-full h-full object-cover opacity-90"
            />
            {/* Self Video PIP Preview */}
            <div className="absolute bottom-4 right-4 w-32 sm:w-44 aspect-video rounded-2xl overflow-hidden border-2 border-alix-emerald shadow-lg bg-black">
              <img
                src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&h=200&fit=crop"
                alt="Me"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        ) : (
          /* Voice Call Stage */
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative">
              <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-alix-blue via-alix-emerald to-alix-mint animate-pulse">
                <img
                  src={targetUser?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop'}
                  alt={targetUser?.username}
                  className="w-full h-full rounded-full object-cover border-4 border-alix-navy"
                />
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{targetUser?.full_name || targetUser?.username}</h2>
              <p className="text-slate-400 text-sm">@{targetUser?.username}</p>
            </div>
            <div className="text-alix-mint text-sm font-mono tracking-widest font-semibold bg-white/5 px-4 py-1.5 rounded-full">
              {callStatus === 'calling' ? 'Ringing...' : formatDuration(callDuration)}
            </div>
          </div>
        )}
      </div>

      {/* Control Actions Bar */}
      <div className="flex items-center justify-center gap-6 pb-4 z-20">
        {/* Toggle Mute Mic */}
        <button
          onClick={toggleMute}
          className={`p-4 rounded-full transition-transform active:scale-90 ${
            isMuted ? 'bg-rose-500 text-white' : 'bg-white/15 text-white hover:bg-white/25'
          }`}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        {/* Toggle Camera (if video call) */}
        {callType === 'video' && (
          <button
            onClick={toggleCamera}
            className={`p-4 rounded-full transition-transform active:scale-90 ${
              isCameraOff ? 'bg-rose-500 text-white' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
            title={isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
          >
            {isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </button>
        )}

        {/* End Call Button */}
        <button
          onClick={endCall}
          className="p-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-600/30 transition-transform active:scale-90"
          title="End Call"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
};
