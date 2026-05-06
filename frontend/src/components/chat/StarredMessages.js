

// src/components/chat/StarredMessages.js
'use client';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import useChatStore from '@/store/useChatStore';
import useAuthStore from '@/store/useAuthStore';
import Avatar from '@/components/ui/Avatar';
import Spinner from '@/components/ui/Spinner';
import axiosInstance from '@/lib/axios';
import toast from 'react-hot-toast';

const API_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export default function StarredMessages({ onClose }) {
  const { user: me } = useAuthStore();
  const { setActiveChat, accessChat, chats } = useChatStore();

  const [starred, setStarred] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStarred();
  }, []);

  const fetchStarred = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/message-actions/starred');
      setStarred(data.messages || []);
    } catch (err) {
      toast.error('Failed to load starred messages.');
    } finally {
      setLoading(false);
    }
  };

  const handleUnstar = async (messageId) => {
    try {
      await axiosInstance.put(`/message-actions/star/${messageId}`);
      setStarred((prev) => prev.filter((m) => m._id !== messageId));
      toast.success('Unstarred.');
    } catch {
      toast.error('Failed to unstar.');
    }
  };

  const handleGoToChat = async (msg) => {
    if (msg.chat) {
      const found = chats.find((c) => c._id === msg.chat);
      if (found) {
        setActiveChat(found);
      } else if (msg.sender?._id && msg.sender._id !== me?._id) {
        await accessChat(msg.sender._id);
      }
    }
    onClose();
  };

  const resolveUrl = (url) =>
    url?.startsWith('http') ? url : `${API_URL}${url}`;

  const getPreview = (msg) => {
    if (msg.messageType === 'image') return '📷 Photo';
    if (msg.messageType === 'video') return '🎥 Video';
    if (msg.messageType === 'file') return `📎 ${msg.fileName || 'File'}`;
    if (msg.messageType === 'location') return '📍 Location';
    return msg.content || '';
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: 480, width: '100%' }}>
        {/* Header */}
        <div className="modal-header">
          <h3>⭐ Starred Messages</h3>
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', maxHeight: '60vh', padding: '8px 0' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
              <Spinner size="md" />
            </div>
          ) : starred.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '40px 20px',
              color: 'var(--text-secondary)', fontSize: '0.875rem',
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>⭐</div>
              <p>No starred messages yet.</p>
              <p style={{ fontSize: '0.8rem', marginTop: 6 }}>
                Long press any message to star it.
              </p>
            </div>
          ) : (
            starred.map((msg) => {
              const isOwn =
                msg.sender?._id === me?._id ||
                msg.sender === me?._id;
              const senderName = isOwn ? 'You' : msg.sender?.name || 'Unknown';
              const time = msg.createdAt
                ? format(new Date(msg.createdAt), 'dd MMM, HH:mm')
                : '';

              return (
                <div
                  key={msg._id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 16px',
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'var(--bg-hover)')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = 'transparent')
                  }
                  onClick={() => handleGoToChat(msg)}
                >
                  {/* Avatar */}
                  <Avatar
                    src={msg.sender?.avatar}
                    name={senderName}
                    size="sm"
                  />

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 3,
                    }}>
                      <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'var(--accent)',
                      }}>
                        {senderName}
                      </span>
                      <span style={{
                        fontSize: '0.7rem',
                        color: 'var(--text-secondary)',
                      }}>
                        {time}
                      </span>
                    </div>

                    {/* Message preview */}
                    {msg.messageType === 'image' && msg.fileUrl ? (
                      <img
                        src={resolveUrl(msg.fileUrl)}
                        alt="starred"
                        style={{
                          maxWidth: 120, maxHeight: 80,
                          borderRadius: 6, objectFit: 'cover',
                          display: 'block', marginBottom: 4,
                        }}
                      />
                    ) : (
                      <p style={{
                        fontSize: '0.85rem',
                        color: 'var(--text-primary)',
                        margin: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {getPreview(msg)}
                      </p>
                    )}
                  </div>

                  {/* Unstar button */}
                  <button
                    className="icon-btn"
                    title="Unstar"
                    style={{ color: '#f5c518', flexShrink: 0 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUnstar(msg._id);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12
                               2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}