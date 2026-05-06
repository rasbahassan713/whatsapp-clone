
// // src/components/chat/ChatHeader.js
// 'use client';
// import { formatDistanceToNow } from 'date-fns';
// import Avatar       from '@/components/ui/Avatar';
// import useChatStore from '@/store/useChatStore';
// import useAuthStore from '@/store/useAuthStore';

// export default function ChatHeader() {
//   const { activeChat, onlineUsers, lastSeenMap, typingUsers } = useChatStore();
//   const { user: me } = useAuthStore();

//   if (!activeChat) return null;

//   const other = activeChat.participants?.find(
//     (p) => p._id !== me?._id
//   );
//   if (!other) return null;

//   // Check real-time online status from socket
//   const isOnline = onlineUsers.hasOwnProperty(other._id)
//     ? onlineUsers[other._id]
//     : other.isOnline;

//   const isTyping = Object.keys(
//     typingUsers[activeChat._id] || {}
//   ).includes(other._id);

//   // ── Last seen ─────────────────────────────────────────────────
//   const getStatus = () => {
//     if (isTyping) return 'typing...';
//     if (isOnline) return 'online';

//     // Use real-time lastSeen from socket first
//     const lastSeenDate = lastSeenMap[other._id] || other.lastSeen;

//     if (lastSeenDate) {
//       try {
//         const date = new Date(lastSeenDate);
//         if (isNaN(date.getTime())) return 'offline';
//         return `last seen ${formatDistanceToNow(date, { addSuffix: true })}`;
//       } catch {
//         return 'offline';
//       }
//     }
//     return 'offline';
//   };

//   const status = getStatus();

//   return (
//     <div className="chat-header">
//       <div className="chat-header-left">
//         <Avatar
//           src={other.avatar}
//           name={other.name}
//           size="md"
//           online={isOnline}
//         />
//         <div className="chat-header-info">
//           <div className="chat-header-name">{other.name}</div>
//           <div
//             className="chat-header-status"
//             style={{
//               color: isTyping
//                 ? 'var(--accent)'
//                 : isOnline
//                   ? 'var(--accent)'
//                   : 'var(--text-secondary)',
//             }}
//           >
//             {status}
//           </div>
//         </div>
//       </div>

//       <div className="chat-header-icons">
//         <button className="icon-btn" title="Search">
//           <svg fill="none" viewBox="0 0 24 24"
//                stroke="currentColor" strokeWidth={2}>
//             <path strokeLinecap="round" strokeLinejoin="round"
//               d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/>
//           </svg>
//         </button>
//         <button className="icon-btn" title="More options">
//           <svg fill="currentColor" viewBox="0 0 24 24">
//             <circle cx="12" cy="5"  r="1.5"/>
//             <circle cx="12" cy="12" r="1.5"/>
//             <circle cx="12" cy="19" r="1.5"/>
//           </svg>
//         </button>
//       </div>
//     </div>
//   );
// }















// 5 may new code 
// src/components/chat/ChatHeader.js
'use client';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import Avatar        from '@/components/ui/Avatar';
import useChatStore  from '@/store/useChatStore';
import useAuthStore  from '@/store/useAuthStore';
import useCallStore  from '@/store/useCallStore';
import { getSocket } from '@/lib/socket';
import StarredMessages from './StarredMessages';
import UserProfileModal from './UserProfileModal';

export default function ChatHeader() {
  const { activeChat, onlineUsers, lastSeenMap, typingUsers, clearChat, deleteConversation } = useChatStore();
  const { user: me } = useAuthStore();
  const { setActiveCall, setCallStatus } = useCallStore();

  const [showMenu,    setShowMenu]    = useState(false);
  const [showStarred, setShowStarred] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  if (!activeChat) return null;

  const other = activeChat.participants?.find((p) => p._id !== me?._id);
  if (!other) return null;

  const isOnline = onlineUsers.hasOwnProperty(other._id)
    ? onlineUsers[other._id]
    : other.isOnline;

  const isTyping = Object.keys(typingUsers[activeChat._id] || {}).includes(other._id);

  const getStatus = () => {
    if (isTyping) return 'typing...';
    if (isOnline) return 'online';
    const lastSeenDate = lastSeenMap[other._id] || other.lastSeen;
    if (lastSeenDate) {
      try {
        const date = new Date(lastSeenDate);
        if (isNaN(date.getTime())) return 'offline';
        return `last seen ${formatDistanceToNow(date, { addSuffix: true })}`;
      } catch { return 'offline'; }
    }
    return 'offline';
  };

  const handleCall = (callType = 'voice') => {
    const callData = {
      to: other._id, from: me._id,
      callType, callerName: me.name,
      callerAvatar: me.avatar,
    };
    getSocket().emit('call:initiate', callData);
    setActiveCall({ ...callData, callerName: other.name });
    setCallStatus('ringing');
    setShowMenu(false);
  };

  return (
    <>
      <div className="chat-header">
        <div className="chat-header-left"
             style={{ cursor: 'pointer' }}
             onClick={() => setShowProfile(true)}>
          <Avatar src={other.avatar} name={other.name} size="md" online={isOnline} />
          <div className="chat-header-info">
            <div className="chat-header-name">{other.name}</div>
            <div className="chat-header-status" style={{
              color: isTyping || isOnline ? 'var(--accent)' : 'var(--text-secondary)',
            }}>
              {getStatus()}
            </div>
          </div>
        </div>

        <div className="chat-header-icons">
          {/* Voice Call */}
          <button className="icon-btn" title="Voice call"
                  onClick={() => handleCall('voice')}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M3 5a2 2 0 0 1 2-2h3.28a1 1 0 0 1 .948.684l1.498 4.493a1 1
                   0 0 1-.502 1.21l-2.257 1.13a11.042 11.042 0 0 0 5.516 5.516l1.13-2.257a1
                   1 0 0 1 1.21-.502l4.493 1.498a1 1 0 0 1 .684.949V19a2 2 0 0 1-2 2h-1C9.716
                   21 3 14.284 3 6V5z"/>
            </svg>
          </button>

          {/* Video Call */}
          <button className="icon-btn" title="Video call"
                  onClick={() => handleCall('video')}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M15 10l4.553-2.069A1 1 0 0 1 21 8.82v6.36a1 1 0 0 1-1.447.894L15
                   14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z"/>
            </svg>
          </button>

          {/* 3-dot menu */}
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" title="More options"
                    onClick={() => setShowMenu((p) => !p)}>
              <svg fill="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="5"  r="1.5"/>
                <circle cx="12" cy="12" r="1.5"/>
                <circle cx="12" cy="19" r="1.5"/>
              </svg>
            </button>

            {showMenu && (
              <>
                <div style={{
                  position: 'fixed', inset: 0, zIndex: 99,
                }} onClick={() => setShowMenu(false)} />
                <div style={{
                  position: 'absolute', right: 0, top: '100%',
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border)',
                  borderRadius: 10, minWidth: 180,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                  zIndex: 100, overflow: 'hidden',
                }}>
                  {[
                    { icon: '⭐', label: 'Starred Messages', action: () => { setShowStarred(true); setShowMenu(false); } },
                    { icon: '👤', label: 'View Profile',     action: () => { setShowProfile(true); setShowMenu(false); } },
                    { icon: '🗑️', label: 'Clear Chat',       action: async () => { await clearChat(activeChat._id); setShowMenu(false); } },
                    { icon: '❌', label: 'Delete Chat',      action: async () => { await deleteConversation(activeChat._id); setShowMenu(false); }, danger: true },
                  ].map((item) => (
                    <button key={item.label}
                      onClick={item.action}
                      style={{
                        width: '100%', padding: '11px 16px',
                        background: 'none', border: 'none',
                        color: item.danger ? 'var(--danger)' : 'var(--text-primary)',
                        fontSize: '0.875rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 10,
                        fontFamily: 'inherit', textAlign: 'left',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                    >
                      <span>{item.icon}</span> {item.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showStarred && <StarredMessages onClose={() => setShowStarred(false)} />}
      {showProfile && (
        <UserProfileModal
          user={other}
          onClose={() => setShowProfile(false)}
          onStartChat={() => setShowProfile(false)}
        />
      )}
    </>
  );
}