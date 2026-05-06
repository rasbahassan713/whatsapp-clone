// src/components/ui/NotificationManager.js
'use client';
import { useState, useEffect, useCallback } from 'react';
import Avatar from '@/components/ui/Avatar';

// ── Global trigger function ───────────────────────────────────
// Call this from anywhere: triggerNotification({ senderName, message, ... })
let addNotifFn = null;

export const triggerNotification = (notif) => {
  if (addNotifFn) addNotifFn(notif);
};

export default function NotificationManager({ onClickNotif }) {
  const [notifications, setNotifications] = useState([]);

  // ── Add notification ──────────────────────────────────────────
  const addNotif = useCallback((notif) => {
    const id = Date.now() + Math.random();

    setNotifications((prev) => {
      // Check if notification for same chat already exists
      const existingIndex = prev.findIndex(
        (n) => n.chatId === notif.chatId
      );

      if (existingIndex !== -1) {
        // Update existing — increment count
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          message: notif.message,
          count:   (updated[existingIndex].count || 1) + 1,
          hiding:  false,
        };
        return updated;
      }

      // Add new notification (max 3 visible)
      return [{ ...notif, id, hiding: false, count: 1 }, ...prev].slice(0, 3);
    });

    // Auto dismiss after 4 seconds
    setTimeout(() => {
      setNotifications((prev) =>
        prev.map((n) => n.id === id ? { ...n, hiding: true } : n)
      );
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 350);
    }, 4000);
  }, []);

  useEffect(() => {
    addNotifFn = addNotif;
    return () => { addNotifFn = null; };
  }, [addNotif]);

  // ── Dismiss one notification ──────────────────────────────────
  const dismiss = (id) => {
    setNotifications((prev) =>
      prev.map((n) => n.id === id ? { ...n, hiding: true } : n)
    );
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 350);
  };

  if (notifications.length === 0) return null;

  return (
    <div className="inapp-notif-container">
      {notifications.map((notif) => (
        <div
          key={notif.id}
          className={`inapp-notif ${notif.hiding ? 'hiding' : ''}`}
          onClick={() => {
            if (onClickNotif) onClickNotif(notif);
            dismiss(notif.id);
          }}
        >
          {/* Avatar */}
          <div className="inapp-notif-avatar">
            <Avatar
              src={notif.avatar || null}
              name={notif.senderName || '?'}
              size="sm"
              online={true}
            />
          </div>

          {/* Body */}
          <div className="inapp-notif-body">
            <div className="inapp-notif-sender">
              {notif.senderName || 'Someone'}
              {notif.count > 1 && (
                <span style={{
                  marginLeft:  6,
                  background:  'var(--accent)',
                  color:       '#fff',
                  fontSize:    '0.6rem',
                  fontWeight:  700,
                  padding:     '1px 6px',
                  borderRadius: 10,
                  display:     'inline-block',
                }}>
                  {notif.count} new
                </span>
              )}
            </div>
            <div className="inapp-notif-msg">
              {notif.message}
            </div>
          </div>

          {/* Time + close */}
          <div style={{
            display:        'flex',
            flexDirection:  'column',
            alignItems:     'flex-end',
            gap:            6,
            flexShrink:     0,
          }}>
            <span className="inapp-notif-time">
              {new Date().toLocaleTimeString([], {
                hour:   '2-digit',
                minute: '2-digit',
              })}
            </span>
            <button
              className="inapp-notif-close"
              onClick={(e) => {
                e.stopPropagation();
                dismiss(notif.id);
              }}
              title="Dismiss"
            >
              <svg
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}