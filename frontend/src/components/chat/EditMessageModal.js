// src/components/chat/EditMessageModal.js
'use client';
import { useState, useEffect, useRef } from 'react';
import Spinner   from '@/components/ui/Spinner';
import '@/styles/messageActions.css';

const EDIT_WINDOW_MS = 5 * 60 * 1000;

export default function EditMessageModal({ message, onSave, onClose }) {
  const [text,    setText]   = useState(message.content);
  const [saving,  setSaving] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const textareaRef = useRef(null);

  // ── Countdown timer ───────────────────────────────────────────
  useEffect(() => {
    const update = () => {
      const elapsed = Date.now() - new Date(message.createdAt).getTime();
      const left    = Math.max(0, EDIT_WINDOW_MS - elapsed);
      setTimeLeft(left);
      if (left === 0) onClose(); // auto-close when expired
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // ── Auto focus + select text ──────────────────────────────────
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }, []);

  // ── Auto resize textarea ──────────────────────────────────────
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }, [text]);

  // ── Handle save ───────────────────────────────────────────────
  const handleSave = async () => {
    if (!text.trim() || text.trim() === message.content) {
      onClose(); return;
    }
    setSaving(true);
    await onSave(text.trim());
    setSaving(false);
  };

  // ── Keyboard shortcuts ────────────────────────────────────────
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault(); handleSave();
    }
    if (e.key === 'Escape') onClose();
  };

  // ── Timer visuals ─────────────────────────────────────────────
  const pct         = (timeLeft / EDIT_WINDOW_MS) * 100;
  const isExpiring  = timeLeft < 60000;
  const timerColor  = isExpiring ? 'var(--danger)' : 'var(--accent)';

  const formatLeft  = () => {
    const sec = Math.floor(timeLeft / 1000);
    const m   = Math.floor(sec / 60);
    const s   = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="edit-modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="edit-modal">

        {/* Header */}
        <div className="edit-modal-header">
          <h3>Edit Message</h3>
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24"
                 stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="edit-modal-body">

          {/* Original message preview (if edited before) */}
          {message.isEdited && message.originalContent && (
            <div className="edit-original-preview">
              <div className="edit-original-label">Original</div>
              <div className="edit-original-text">
                {message.originalContent}
              </div>
            </div>
          )}

          {/* Edit textarea */}
          <textarea
            ref={textareaRef}
            className="edit-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Edit your message..."
            maxLength={4096}
          />

          {/* Countdown timer bar */}
          <div className="edit-timer-bar-wrap">
            <div className="edit-timer-bar-track">
              <div
                className="edit-timer-bar-fill"
                style={{
                  width:           `${pct}%`,
                  backgroundColor: timerColor,
                }}
              />
            </div>
            <span className={`edit-timer-label ${isExpiring ? 'expiring' : ''}`}>
              {formatLeft()} left
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="edit-modal-footer">
          <button className="btn-edit-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-edit-save"
            onClick={handleSave}
            disabled={saving || !text.trim() || text.trim() === message.content}
          >
            {saving
              ? <><Spinner size="sm" color="#fff" /> Saving...</>
              : '✓ Save'}
          </button>
        </div>
      </div>
    </div>
  );
}