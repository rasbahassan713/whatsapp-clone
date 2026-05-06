// src/components/chat/MediaPreview.js
'use client';
import { useState } from 'react';
import Spinner from '@/components/ui/Spinner';
import '@/styles/media.css';

const formatSize = (bytes) => {
  if (bytes < 1024)        return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export default function MediaPreview({ file, onSend, onCancel }) {
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);

  if (!file) return null;

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const imgUrl  = isImage || isVideo ? URL.createObjectURL(file) : null;

  const handleSend = async () => {
    setSending(true);
    await onSend(file, caption);
    setSending(false);
  };

  return (
    <div className="media-preview-overlay">

      {/* Header */}
      <div className="media-preview-header">
        <button
          className="icon-btn"
          onClick={onCancel}
          style={{ color: 'var(--text-primary)' }}
        >
          <svg fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
        <h3>
          {isImage ? 'Send Photo' :
           isVideo ? 'Send Video' : 'Send File'}
        </h3>
        <div style={{ width: 38 }} />
      </div>

      {/* Preview body */}
      <div className="media-preview-body">
        {isImage && (
          <img src={imgUrl} alt="Preview" />
        )}

        {isVideo && (
          <video src={imgUrl} controls style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8 }} />
        )}

        {!isImage && !isVideo && (
          <div className="media-preview-file">
            <div className="media-preview-file-icon">
              <svg viewBox="0 0 24 24">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2
                         2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>
              </svg>
            </div>
            <p className="media-preview-file-name">{file.name}</p>
            <p className="media-preview-file-size">{formatSize(file.size)}</p>
          </div>
        )}
      </div>

      {/* Footer: caption + send */}
      <div className="media-preview-footer">
        <input
          className="caption-input"
          type="text"
          placeholder={
            isImage ? 'Add a caption...' :
            isVideo ? 'Add a caption...' :
            'Add a message...'
          }
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          autoFocus
        />

        <button
          className="media-send-btn"
          onClick={handleSend}
          disabled={sending}
        >
          {sending ? (
            <Spinner size="sm" color="#fff" />
          ) : (
            <svg fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}