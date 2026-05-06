// // src/components/chat/MessageContextMenu.js
// 'use client';
// import { useState, useEffect } from 'react';
// import '@/styles/messageActions.css';

// const EDIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

// // ── Format remaining time ─────────────────────────────────────
// const formatTimeLeft = (ms) => {
//   if (ms <= 0) return '0:00';
//   const totalSec = Math.floor(ms / 1000);
//   const min      = Math.floor(totalSec / 60);
//   const sec      = totalSec % 60;
//   return `${min}:${sec.toString().padStart(2, '0')}`;
// };

// export default function MessageContextMenu({
//   message,
//   isOwn,
//   position,   // { x, y }
//   onClose,
//   onEdit,
//   onDeleteForMe,
//   onDeleteForEveryone,
// }) {
//   const [timeLeft, setTimeLeft] = useState(0);

//   // ── Calculate remaining edit time ────────────────────────────
//   useEffect(() => {
//     const update = () => {
//       const elapsed = Date.now() - new Date(message.createdAt).getTime();
//       setTimeLeft(Math.max(0, EDIT_WINDOW_MS - elapsed));
//     };
//     update();
//     const interval = setInterval(update, 1000);
//     return () => clearInterval(interval);
//   }, [message.createdAt]);

//   const canEdit =
//     isOwn &&
//     message.messageType === 'text' &&
//     !message.deletedForEveryone &&
//     timeLeft > 0;

//   const isExpiringSoon = timeLeft > 0 && timeLeft < 60000; // < 1 min

//   // ── Clamp menu position to viewport ──────────────────────────
//   const menuStyle = {
//     top:  Math.min(position.y, window.innerHeight - 220),
//     left: Math.min(position.x, window.innerWidth  - 200),
//   };

//   return (
//     <>
//       {/* Invisible overlay to detect outside click */}
//       <div className="ctx-menu-overlay" onClick={onClose} />

//       <div className="ctx-menu" style={menuStyle}>

//         {/* ── EDIT ─────────────────────────────────────────── */}
//         {isOwn && message.messageType === 'text' && (
//           <button
//             className={`ctx-menu-item ${!canEdit ? 'disabled' : ''}`}
//             onClick={() => { if (canEdit) { onEdit(); onClose(); } }}
//           >
//             <svg fill="none" viewBox="0 0 24 24"
//                  stroke="currentColor" strokeWidth={2}>
//               <path strokeLinecap="round" strokeLinejoin="round"
//                 d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2
//                    2h11a2 2 0 0 0 2-2v-5m-1.414-9.414a2 2
//                    0 1 1 2.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
//             </svg>
//             Edit
//             {isOwn && message.messageType === 'text' && (
//               <span className={`edit-timer-badge ${isExpiringSoon ? 'expiring' : ''}`}>
//                 {timeLeft > 0 ? formatTimeLeft(timeLeft) : 'Expired'}
//               </span>
//             )}
//           </button>
//         )}

//         {/* ── COPY ─────────────────────────────────────────── */}
//         {message.messageType === 'text' && !message.deletedForEveryone && (
//           <button
//             className="ctx-menu-item"
//             onClick={() => {
//               navigator.clipboard?.writeText(message.content);
//               onClose();
//             }}
//           >
//             <svg fill="none" viewBox="0 0 24 24"
//                  stroke="currentColor" strokeWidth={2}>
//               <path strokeLinecap="round" strokeLinejoin="round"
//                 d="M8 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8a2
//                    2 0 0 1 2 2v2m-6 12h8a2 2 0 0 0 2-2v-8a2 2
//                    0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z"/>
//             </svg>
//             Copy
//           </button>
//         )}

//         <div className="ctx-menu-divider" />

//         {/* ── DELETE FOR ME ─────────────────────────────────── */}
//         <button
//           className="ctx-menu-item danger"
//           onClick={() => { onDeleteForMe(); onClose(); }}
//         >
//           <svg fill="none" viewBox="0 0 24 24"
//                stroke="currentColor" strokeWidth={2}>
//             <path strokeLinecap="round" strokeLinejoin="round"
//               d="M19 7l-.867 12.142A2 2 0 0 1 16.138
//                  21H7.862a2 2 0 0 1-1.995-1.858L5 7m5
//                  4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1
//                  1 0 0 0-1 1v3M4 7h16"/>
//           </svg>
//           Delete for Me
//         </button>

//         {/* ── DELETE FOR EVERYONE ───────────────────────────── */}
//         {isOwn && (
//           <button
//             className="ctx-menu-item danger"
//             onClick={() => { onDeleteForEveryone(); onClose(); }}
//           >
//             <svg fill="none" viewBox="0 0 24 24"
//                  stroke="currentColor" strokeWidth={2}>
//               <path strokeLinecap="round" strokeLinejoin="round"
//                 d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0
//                    2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464
//                    0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
//             </svg>
//             Delete for Everyone
//           </button>
//         )}
//       </div>
//     </>
//   );
// }

























// 5 may new code 
// src/components/chat/MessageContextMenu.js
'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import axiosInstance from '@/lib/axios';
import '@/styles/messageActions.css';

const EDIT_WINDOW_MS = 5 * 60 * 1000;

const formatTimeLeft = (ms) => {
  if (ms <= 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
};

export default function MessageContextMenu({
  message, isOwn, position, onClose,
  onEdit, onDeleteForMe, onDeleteForEveryone,
}) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const update = () => {
      const elapsed = Date.now() - new Date(message.createdAt).getTime();
      setTimeLeft(Math.max(0, EDIT_WINDOW_MS - elapsed));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [message.createdAt]);

  const canEdit = isOwn && message.messageType === 'text' && !message.deletedForEveryone && timeLeft > 0;
  const isExpiringSoon = timeLeft > 0 && timeLeft < 60000;

  const menuStyle = {
    top:  Math.min(position.y, window.innerHeight - 260),
    left: Math.min(position.x, window.innerWidth  - 210),
  };

  const handleStar = async () => {
    try {
      await axiosInstance.put(`/message-actions/star/${message._id}`);
      toast.success(message.isStarred ? 'Unstarred' : '⭐ Starred!');
    } catch {
      toast.error('Failed.');
    }
    onClose();
  };

  return (
    <>
      <div className="ctx-menu-overlay" onClick={onClose} />
      <div className="ctx-menu" style={menuStyle}>

        {/* STAR */}
        {!message.deletedForEveryone && (
          <button className="ctx-menu-item" onClick={handleStar}>
            <svg fill={message.isStarred ? 'currentColor' : 'none'}
                 viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                 style={{ color: '#f5c518' }}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 0 0
                   .95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 0
                   0-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1
                   1 0 0 0-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1
                   1 0 0 0-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0
                   0 0 .951-.69l1.519-4.674z"/>
            </svg>
            {message.isStarred ? 'Unstar' : 'Star Message'}
          </button>
        )}

        {/* EDIT */}
        {isOwn && message.messageType === 'text' && (
          <button
            className={`ctx-menu-item ${!canEdit ? 'disabled' : ''}`}
            onClick={() => { if (canEdit) { onEdit(); onClose(); } }}
          >
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5m-1.414-9.414a2
                   2 0 1 1 2.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
            Edit
            <span className={`edit-timer-badge ${isExpiringSoon ? 'expiring' : ''}`}>
              {timeLeft > 0 ? formatTimeLeft(timeLeft) : 'Expired'}
            </span>
          </button>
        )}

        {/* COPY */}
        {message.messageType === 'text' && !message.deletedForEveryone && (
          <button className="ctx-menu-item"
            onClick={() => { navigator.clipboard?.writeText(message.content); onClose(); }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M8 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2m-6
                   12h8a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z"/>
            </svg>
            Copy
          </button>
        )}

        <div className="ctx-menu-divider" />

        {/* DELETE FOR ME */}
        <button className="ctx-menu-item danger"
          onClick={() => { onDeleteForMe(); onClose(); }}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M19 7l-.867 12.142A2 2 0 0 1 16.138 21H7.862a2 2 0 0 1-1.995-1.858L5
                 7m5 4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v3M4 7h16"/>
          </svg>
          Delete for Me
        </button>

        {/* DELETE FOR EVERYONE */}
        {isOwn && (
          <button className="ctx-menu-item danger"
            onClick={() => { onDeleteForEveryone(); onClose(); }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732
                   4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            Delete for Everyone
          </button>
        )}
      </div>
    </>
  );
}