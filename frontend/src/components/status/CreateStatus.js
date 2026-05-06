// src/components/status/CreateStatus.js
'use client';
import { useState, useRef } from 'react';
import toast           from 'react-hot-toast';
import Spinner         from '@/components/ui/Spinner';
import useStatusStore  from '@/store/useStatusStore';
import '@/styles/status.css';

const BG_COLORS = [
  '#111b21','#005c4b','#1a237e','#4a148c',
  '#b71c1c','#e65100','#1b5e20','#006064',
  '#f57f17','#37474f',
];

export default function CreateStatus({ onClose }) {
  const { createStatus, fetchStatuses, fetchMyStatuses } = useStatusStore();

  const [type,    setType]    = useState('text');
  const [content, setContent] = useState('');
  const [bgColor, setBgColor] = useState('#111b21');
  const [file,    setFile]    = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving,  setSaving]  = useState(false);

  const fileRef = useRef(null);

  const onFilePick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { toast.error('Max 50MB.'); return; }
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleCreate = async () => {
    if (type === 'text' && !content.trim()) {
      toast.error('Please write something.'); return;
    }
    if (type !== 'text' && !file) {
      toast.error('Please select a file.'); return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('content',         content);
      fd.append('backgroundColor', bgColor);
      fd.append('mediaType',       type);
      if (file) fd.append('media', file);

      await createStatus(fd);
      await fetchStatuses();
      await fetchMyStatuses();
      toast.success('Status posted! ✅');
      onClose();
    } catch (err) {
      toast.error('Failed to post status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="create-status-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="create-status-modal">
        <div className="create-status-header">
          <h3>Add Status</h3>
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24"
                 stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="create-status-body">
          {/* Type tabs */}
          <div className="status-type-tabs">
            {['text', 'image', 'video'].map((t) => (
              <button
                key={t}
                className={`status-type-btn ${type === t ? 'active' : ''}`}
                onClick={() => { setType(t); setFile(null); setPreview(null); }}
              >
                {t === 'text' ? '✏️ Text' : t === 'image' ? '📷 Image' : '🎥 Video'}
              </button>
            ))}
          </div>

          {/* Text */}
          {type === 'text' && (
            <>
              <textarea
                className="status-textarea"
                placeholder="What's on your mind?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={700}
                style={{ backgroundColor: bgColor, minHeight: 130 }}
              />
              <div className="bg-colors-row">
                {BG_COLORS.map((c) => (
                  <div
                    key={c}
                    className={`bg-color-dot ${bgColor === c ? 'selected' : ''}`}
                    style={{ background: c, border: '2px solid rgba(255,255,255,0.2)' }}
                    onClick={() => setBgColor(c)}
                  />
                ))}
              </div>
            </>
          )}

          {/* Image / Video */}
          {(type === 'image' || type === 'video') && (
            <>
              <div className="status-media-drop"
                   onClick={() => fileRef.current?.click()}>
                {preview ? (
                  type === 'image'
                    ? <img src={preview} alt="preview"
                           style={{ maxHeight: 180, borderRadius: 8, objectFit: 'contain' }} />
                    : <video src={preview} controls
                             style={{ maxHeight: 180, borderRadius: 8, maxWidth: '100%' }} />
                ) : (
                  <>
                    <svg fill="none" viewBox="0 0 24 24"
                         stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                    </svg>
                    <span>Tap to select {type}</span>
                  </>
                )}
              </div>

              <input
                ref={fileRef}
                type="file"
                style={{ display: 'none' }}
                accept={type === 'image' ? 'image/*' : 'video/*'}
                onChange={onFilePick}
              />

              <input
                style={{
                  width: '100%', marginTop: 10,
                  background: 'var(--bg-panel)',
                  border: '1.5px solid var(--border)',
                  borderRadius: 10, padding: '9px 14px',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem', fontFamily: 'inherit',
                }}
                placeholder="Add a caption..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </>
          )}
        </div>

        <div className="create-status-footer">
          <button className="icon-btn" onClick={onClose}
                  style={{ color: 'var(--text-secondary)' }}>
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={saving}
            style={{
              padding: '9px 22px',
              background: 'var(--accent)',
              color: '#fff', borderRadius: 10, border: 'none',
              fontWeight: 600, fontSize: '0.875rem',
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.6 : 1,
              display: 'flex', alignItems: 'center', gap: 6,
              fontFamily: 'inherit',
            }}
          >
            {saving ? <><Spinner size="sm" color="#fff" /> Posting...</> : '📤 Post'}
          </button>
        </div>
      </div>
    </div>
  );
}