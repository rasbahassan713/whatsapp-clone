// src/components/chat/PhotoUpload.js
'use client';
import { useState, useRef } from 'react';
import toast        from 'react-hot-toast';
import Avatar       from '@/components/ui/Avatar';
import Spinner      from '@/components/ui/Spinner';
import useAuthStore from '@/store/useAuthStore';
import axiosInstance from '@/lib/axios';
import '@/styles/media.css';

export default function PhotoUpload({ onClose }) {
  const { user, updateUser } = useAuthStore();

  const [preview, setPreview] = useState(null);
  const [file,    setFile]    = useState(null);
  const [saving,  setSaving]  = useState(false);

  const fileRef = useRef(null);

  // ── Pick image ────────────────────────────────────────────────
  const pickImage = (e) => {
    const picked = e.target.files[0];
    if (!picked) return;

    if (!picked.type.startsWith('image/')) {
      toast.error('Please select an image file.'); return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB.'); return;
    }

    setFile(picked);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(picked);
    e.target.value = '';
  };

  // ── Remove photo ──────────────────────────────────────────────
  const removePhoto = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('avatar', '');
      const { data } = await axiosInstance.put('/auth/profile', formData);
      updateUser(data.user);
      toast.success('Profile photo removed.');
      onClose();
    } catch (err) {
      toast.error('Failed to remove photo.');
    } finally {
      setSaving(false);
    }
  };

  // ── Upload photo ──────────────────────────────────────────────
  const handleUpload = async () => {
    if (!file) { toast.error('Please select a photo first.'); return; }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const { data } = await axiosInstance.put('/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      updateUser(data.user);
      toast.success('Profile photo updated! ✅');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="photo-upload-modal"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="photo-upload-card">
        <h3>Profile Photo</h3>

        {/* ── Preview circle ─────────────────────────────────── */}
        <div
          className="photo-preview-circle"
          onClick={() => fileRef.current?.click()}
          title="Click to choose photo"
        >
          {preview ? (
            <img src={preview} alt="New avatar" />
          ) : user?.avatar ? (
            <Avatar
              src={user.avatar}
              name={user.name}
              size="xl"
            />
          ) : (
            <div className="photo-preview-placeholder">
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0 1.664-.89l.812-1.22A2
                     2 0 0 1 10.07 4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2 2
                     0 0 0 18.07 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2
                     0 0 1-2-2V9z"/>
                <circle cx="12" cy="13" r="3"/>
              </svg>
              <span>Add Photo</span>
            </div>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={pickImage}
        />

        {/* ── Action buttons ─────────────────────────────────── */}
        <div className="photo-upload-actions">
          <button
            className="photo-action-btn"
            onClick={() => fileRef.current?.click()}
          >
            <svg fill="none" viewBox="0 0 24 24"
                 stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0 1.664-.89l.812-1.22A2
                   2 0 0 1 10.07 4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2 2
                   0 0 0 18.07 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2
                   0 0 1-2-2V9z"/>
              <circle cx="12" cy="13" r="3"/>
            </svg>
            {user?.avatar ? 'Change Photo' : 'Upload Photo'}
          </button>

          {user?.avatar && (
            <button
              className="photo-action-btn danger"
              onClick={removePhoto}
              disabled={saving}
            >
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0 1 16.138
                     21H7.862a2 2 0 0 1-1.995-1.858L5 7m5
                     4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1
                     1 0 0 0-1 1v3M4 7h16"/>
              </svg>
              Remove Photo
            </button>
          )}
        </div>

        {/* ── Footer ────────────────────────────────────────── */}
        <div className="photo-upload-footer">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          {file && (
            <button
              className="btn-primary"
              onClick={handleUpload}
              disabled={saving}
            >
              {saving
                ? <><Spinner size="sm" color="#fff" /> Uploading...</>
                : '✓ Save Photo'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}