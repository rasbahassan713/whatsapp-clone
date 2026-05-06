// src/components/chat/DeleteConfirmModal.js
'use client';
import { useState } from 'react';
import Spinner from '@/components/ui/Spinner';
import '@/styles/messageActions.css';

export default function DeleteConfirmModal({
  message,
  isOwn,
  onDeleteForMe,
  onDeleteForEveryone,
  onClose,
}) {
  const [loading, setLoading] = useState(null); // 'me' | 'everyone'

  const handleDeleteForMe = async () => {
    setLoading('me');
    await onDeleteForMe();
    setLoading(null);
  };

  const handleDeleteForEveryone = async () => {
    setLoading('everyone');
    await onDeleteForEveryone();
    setLoading(null);
  };

  const preview =
    message.messageType === 'image' ? '📷 Photo' :
    message.messageType === 'file'  ? '📎 File'  :
    message.content?.slice(0, 60) + (message.content?.length > 60 ? '...' : '');

  return (
    <div
      className="delete-modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="delete-modal">

        {/* Header */}
        <div className="delete-modal-header">
          <h3>Delete Message?</h3>
        </div>

        {/* Preview */}
        {preview && (
          <div className="delete-modal-preview">{preview}</div>
        )}

        {/* Options */}
        <div className="delete-modal-body">

          {/* Delete for Everyone — only sender can do this */}
          {isOwn && (
            <button
              className="delete-option"
              onClick={handleDeleteForEveryone}
              disabled={loading === 'everyone'}
            >
              <div className="delete-option-icon"
                   style={{ background: 'rgba(241,92,109,0.15)' }}>
                {loading === 'everyone' ? (
                  <Spinner size="sm" color="var(--danger)" />
                ) : (
                  <svg fill="none" viewBox="0 0 24 24"
                       stroke="var(--danger)" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0
                         2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464
                         0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                  </svg>
                )}
              </div>
              <div className="delete-option-info">
                <div className="delete-option-title"
                     style={{ color: 'var(--danger)' }}>
                  Delete for Everyone
                </div>
                <div className="delete-option-desc">
                  This message will be removed for all participants
                </div>
              </div>
            </button>
          )}

          {/* Delete for Me */}
          <button
            className="delete-option"
            onClick={handleDeleteForMe}
            disabled={loading === 'me'}
          >
            <div className="delete-option-icon"
                 style={{ background: 'rgba(255,255,255,0.06)' }}>
              {loading === 'me' ? (
                <Spinner size="sm" color="var(--text-secondary)" />
              ) : (
                <svg fill="none" viewBox="0 0 24 24"
                     stroke="var(--text-secondary)" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0 1 16.138
                       21H7.862a2 2 0 0 1-1.995-1.858L5 7m5
                       4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1
                       1 0 0 0-1 1v3M4 7h16"/>
                </svg>
              )}
            </div>
            <div className="delete-option-info">
              <div className="delete-option-title">Delete for Me</div>
              <div className="delete-option-desc">
                This message will be removed only for you
              </div>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="delete-modal-footer">
          <button className="btn-delete-cancel" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}