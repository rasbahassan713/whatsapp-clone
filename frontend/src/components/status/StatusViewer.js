// src/components/status/StatusViewer.js
'use client';
import { useState, useEffect, useRef } from 'react';
import { formatDistanceToNow }  from 'date-fns';
import Avatar          from '@/components/ui/Avatar';
import useStatusStore  from '@/store/useStatusStore';
import toast           from 'react-hot-toast';
import '@/styles/status.css';

const API_URL  = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
const DURATION = 5000;

export default function StatusViewer({ userStatuses, onClose }) {
  const [idx,      setIdx]      = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused,   setPaused]   = useState(false);

  const { viewStatus, deleteStatus } = useStatusStore();
  const progressRef = useRef(null);
  const startRef    = useRef(null);
  const pausedAt    = useRef(null);

  const statuses = userStatuses?.statuses || [];
  const user     = userStatuses?.user;
  const isMine   = userStatuses?.isMine;
  const current  = statuses[idx];

  const startProgress = (from = 0) => {
    clearInterval(progressRef.current);
    setProgress(from);
    startRef.current = Date.now() - (from / 100) * DURATION;

    progressRef.current = setInterval(() => {
      if (paused) return;
      const elapsed = Date.now() - startRef.current;
      const pct     = Math.min((elapsed / DURATION) * 100, 100);
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(progressRef.current);
        if (idx < statuses.length - 1) {
          setIdx((i) => i + 1);
        } else {
          onClose();
        }
      }
    }, 50);
  };

  useEffect(() => {
    if (!current) return;
    viewStatus(current._id);
    startProgress(0);
    return () => clearInterval(progressRef.current);
  }, [idx, current?._id]);

  const goNext = () => {
    if (idx < statuses.length - 1) setIdx((i) => i + 1);
    else onClose();
  };

  const goPrev = () => {
    if (idx > 0) setIdx((i) => i - 1);
  };

  const handleDelete = async () => {
    const ok = await deleteStatus(current._id);
    if (ok) {
      toast.success('Status deleted.');
      if (statuses.length <= 1) onClose();
      else if (idx > 0) setIdx((i) => i - 1);
    } else {
      toast.error('Failed to delete.');
    }
  };

  if (!current) return null;

  const mediaUrl = current.mediaUrl
    ? current.mediaUrl.startsWith('http')
      ? current.mediaUrl
      : `${API_URL}${current.mediaUrl}`
    : null;

  return (
    <div className="status-viewer-overlay">

      {/* Progress bars */}
      <div className="status-progress-row" style={{ paddingTop: 44 }}>
        {statuses.map((_, i) => (
          <div key={i} className="status-prog-bar">
            <div
              className="status-prog-fill"
              style={{
                width:            i < idx ? '100%' : i === idx ? `${progress}%` : '0%',
                transition:       i === idx ? 'none' : 'none',
                transitionDelay:  'none',
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="status-viewer-header">
        <Avatar src={user?.avatar} name={user?.name || '?'} size="sm" />
        <div className="status-viewer-user-info">
          <div className="status-viewer-user-name">{user?.name}</div>
          <div className="status-viewer-time">
            {formatDistanceToNow(new Date(current.createdAt), { addSuffix: true })}
          </div>
        </div>
        <button className="status-viewer-close" onClick={onClose}>
          <svg fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      {/* Body */}
      <div
        className="status-viewer-body"
        style={{ background: current.backgroundColor || '#000' }}
      >
        {/* Nav areas */}
        <div className="status-nav-left"  onClick={goPrev} />
        <div className="status-nav-right" onClick={goNext} />

        {current.mediaType === 'image' && mediaUrl && (
          <img src={mediaUrl} alt="status" />
        )}
        {current.mediaType === 'video' && mediaUrl && (
          <video src={mediaUrl} autoPlay muted loop
                 style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        )}
        {current.mediaType === 'text' && (
          <div className="status-text-show">{current.content}</div>
        )}

        {/* Caption for media */}
        {current.content && current.mediaType !== 'text' && (
          <div className="status-caption">{current.content}</div>
        )}

        {/* Viewers count (only for own status) */}
        {isMine && (
          <button className="status-viewers-btn">
            👁️ {current.viewers?.length || 0} viewers
          </button>
        )}

        {/* Delete (own status) */}
        {isMine && (
          <button className="status-delete-btn" onClick={handleDelete}>
            🗑️ Delete
          </button>
        )}
      </div>
    </div>
  );
}