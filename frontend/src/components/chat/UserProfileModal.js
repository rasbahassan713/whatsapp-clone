// src/components/chat/UserProfileModal.js
'use client';
import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import Avatar        from '@/components/ui/Avatar';
import Spinner       from '@/components/ui/Spinner';
import useChatStore  from '@/store/useChatStore';
import useAuthStore  from '@/store/useAuthStore';
import axiosInstance from '@/lib/axios';
import toast         from 'react-hot-toast';
import '@/styles/userprofile.css';

const API_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export default function UserProfileModal({ user, onClose, onStartChat }) {
  const { onlineUsers, lastSeenMap } = useChatStore();
  const { user: me }                 = useAuthStore();

  const [showFullAvatar, setShowFullAvatar] = useState(false);
  const [blockStatus,    setBlockStatus]    = useState({
    iBlockedThem: false, theyBlockedMe: false,
  });
  const [loadingBlock, setLoadingBlock] = useState(false);

  const isOnline = onlineUsers.hasOwnProperty(user._id)
    ? onlineUsers[user._id]
    : user.isOnline;

  const lastSeen = lastSeenMap[user._id] || user.lastSeen;

  // Load block status
  useEffect(() => {
    axiosInstance.get(`/block/check/${user._id}`)
      .then(({ data }) => setBlockStatus({
        iBlockedThem:  data.iBlockedThem,
        theyBlockedMe: data.theyBlockedMe,
      }))
      .catch(() => {});
  }, [user._id]);

  const getStatus = () => {
    if (blockStatus.theyBlockedMe) return 'unavailable';
    if (isOnline) return 'online';
    if (lastSeen) {
      try {
        return `last seen ${formatDistanceToNow(new Date(lastSeen), { addSuffix: true })}`;
      } catch { return 'offline'; }
    }
    return 'offline';
  };

  const handleBlock = async () => {
    setLoadingBlock(true);
    try {
      if (blockStatus.iBlockedThem) {
        await axiosInstance.delete(`/block/${user._id}`);
        setBlockStatus((p) => ({ ...p, iBlockedThem: false }));
        toast.success(`${user.name} unblocked.`);
      } else {
        await axiosInstance.post(`/block/${user._id}`);
        setBlockStatus((p) => ({ ...p, iBlockedThem: true }));
        toast.success(`${user.name} blocked.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setLoadingBlock(false);
    }
  };

  const avatarUrl = user.avatar
    ? user.avatar.startsWith('http') ? user.avatar : `${API_URL}${user.avatar}`
    : null;

  return (
    <>
      <div
        className="uprofile-overlay"
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div className="uprofile-modal">

          {/* Cover */}
          <div className="uprofile-cover">
            <button className="uprofile-close" onClick={onClose}>
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>

            <div
              className="uprofile-avatar-wrap"
              onClick={() => avatarUrl && setShowFullAvatar(true)}
              style={{ cursor: avatarUrl ? 'zoom-in' : 'default' }}
            >
              <Avatar src={user.avatar} name={user.name} size="xl" online={isOnline} />
            </div>
          </div>

          {/* Body */}
          <div className="uprofile-body">
            <h2 className="uprofile-name">{user.name}</h2>
            <p className="uprofile-email">{user.email}</p>

            <div className="uprofile-status-row">
              <div className={`uprofile-dot ${isOnline ? 'online' : 'offline'}`} />
              <span style={{ color: isOnline ? 'var(--accent)' : 'var(--text-secondary)', fontSize: '0.8rem' }}>
                {getStatus()}
              </span>
            </div>

            {user.about && (
              <div className="uprofile-about-box">
                <div className="uprofile-about-label">About</div>
                <div className="uprofile-about-text">{user.about}</div>
              </div>
            )}

            {blockStatus.iBlockedThem && (
              <div style={{
                background: 'rgba(241,92,109,0.1)',
                border:     '1px solid rgba(241,92,109,0.3)',
                borderRadius: 8,
                padding:    '8px 14px',
                fontSize:   '0.8rem',
                color:      'var(--danger)',
                width:      '100%',
                textAlign:  'center',
              }}>
                You have blocked this contact
              </div>
            )}

            {/* Actions */}
            <div className="uprofile-actions">
              {!blockStatus.iBlockedThem && !blockStatus.theyBlockedMe && (
                <button
                  className="uprofile-btn primary"
                  onClick={() => { onStartChat(user._id); onClose(); }}
                >
                  <svg fill="none" viewBox="0 0 24 24"
                       stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03
                         8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512
                         15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                  </svg>
                  Message
                </button>
              )}

              <button
                className="uprofile-btn danger"
                onClick={handleBlock}
                disabled={loadingBlock}
              >
                {loadingBlock ? (
                  <Spinner size="sm" color="var(--danger)" />
                ) : (
                  <svg fill="none" viewBox="0 0 24 24"
                       stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="9"/>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 5l14 14"/>
                  </svg>
                )}
                {blockStatus.iBlockedThem ? 'Unblock' : 'Block'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full avatar */}
      {showFullAvatar && avatarUrl && (
        <div className="avatar-fullscreen" onClick={() => setShowFullAvatar(false)}>
          <img src={avatarUrl} alt={user.name} />
          <button className="avatar-fullscreen-close"
                  onClick={() => setShowFullAvatar(false)}>✕</button>
        </div>
      )}
    </>
  );
}