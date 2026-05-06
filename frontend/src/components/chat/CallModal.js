// src/components/chat/CallModal.js
'use client';
import { useEffect, useRef, useState } from 'react';
import Avatar       from '@/components/ui/Avatar';
import useCallStore from '@/store/useCallStore';
import { getSocket } from '@/lib/socket';
import '@/styles/call.css';

export default function CallModal() {
  const { incomingCall, activeCall, callStatus, setCallStatus, endCall } =
    useCallStore();

  const [callTime, setCallTime] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (callStatus === 'connected') {
      timerRef.current = setInterval(() => {
        setCallTime((t) => t + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
      setCallTime(0);
    }
    return () => clearInterval(timerRef.current);
  }, [callStatus]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Accept incoming call
  const acceptCall = () => {
    if (!incomingCall) return;
    getSocket().emit('call:accept', {
      to:   incomingCall.from,
      from: incomingCall.to,
    });
    useCallStore.setState({
      activeCall:   incomingCall,
      incomingCall: null,
      callStatus:   'connected',
    });
  };

  // Reject incoming
  const rejectCall = () => {
    if (!incomingCall) return;
    getSocket().emit('call:reject', {
      to:   incomingCall.from,
      from: incomingCall.to,
    });
    endCall();
  };

  // End active call
  const handleEndCall = () => {
    if (activeCall) {
      getSocket().emit('call:end', {
        to:   activeCall.from || activeCall.to,
        from: activeCall.to   || activeCall.from,
      });
    }
    endCall();
  };

  // ── Incoming call UI ──────────────────────────────────────────
  if (incomingCall) {
    return (
      <div className="call-overlay">
        <div className="call-modal">
          <p className="call-type-label">
            Incoming {incomingCall.callType === 'video' ? 'Video' : 'Voice'} Call
          </p>
          <Avatar
            name={incomingCall.callerName || '?'}
            src={incomingCall.callerAvatar}
            size="xl"
          />
          <p className="call-caller-name">{incomingCall.callerName}</p>
          <p className="call-status-text">is calling you...</p>

          <div className="call-actions">
            <button className="call-btn reject" onClick={rejectCall} title="Decline">
              <svg viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36
                         1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45
                         1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1
                         1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"
                      transform="rotate(135 12 12)"/>
              </svg>
            </button>

            <button className="call-btn accept" onClick={acceptCall} title="Accept">
              <svg viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36
                         1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45
                         1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1
                         1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Active call bar ───────────────────────────────────────────
  if (activeCall && callStatus === 'connected') {
    return (
      <div className="active-call-bar">
        <span>
          📞 {activeCall.callType === 'video' ? 'Video' : 'Voice'} Call —{' '}
          {activeCall.callerName || 'Connected'} · {formatTime(callTime)}
        </span>
        <button onClick={handleEndCall}>End Call</button>
      </div>
    );
  }

  // Ringing state
  if (activeCall && callStatus === 'ringing') {
    return (
      <div className="call-overlay">
        <div className="call-modal">
          <p className="call-type-label">
            {activeCall.callType === 'video' ? 'Video' : 'Voice'} Call
          </p>
          <Avatar name={activeCall.callerName || '?'} size="xl" />
          <p className="call-caller-name">{activeCall.callerName}</p>
          <p className="call-status-text">Ringing...</p>
          <div className="call-actions">
            <button className="call-btn end" onClick={handleEndCall} title="Cancel">
              <svg viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36
                         1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45
                         1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1
                         1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"
                      transform="rotate(135 12 12)" fill="white"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}