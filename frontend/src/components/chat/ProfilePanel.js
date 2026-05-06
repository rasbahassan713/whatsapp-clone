
// src/components/chat/ProfilePanel.js
'use client';
import { useState, useRef } from 'react';
import toast        from 'react-hot-toast';
import Avatar       from '@/components/ui/Avatar';
import Spinner      from '@/components/ui/Spinner';
import PhotoUpload  from './PhotoUpload';
import useAuthStore from '@/store/useAuthStore';
import axiosInstance from '@/lib/axios';
import '@/styles/profile.css';
import '@/styles/media.css';

export default function ProfilePanel({ onClose }) {
  const { user, updateUser } = useAuthStore();

  const [name,      setName]      = useState(user?.name  || '');
  const [about,     setAbout]     = useState(user?.about || '');
  const [editName,  setEditName]  = useState(false);
  const [editAbout, setEditAbout] = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);

  const hasChanges =
    name.trim() !== (user?.name  || '').trim() ||
    about        !== (user?.about || '');

  // ── Save name/about ───────────────────────────────────────────
  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Name cannot be empty.'); return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name',  name.trim());
      formData.append('about', about);

      const { data } = await axiosInstance.put('/auth/profile', formData);
      updateUser(data.user);
      toast.success('Profile updated ✅');
      setEditName(false);
      setEditAbout(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user?.name   || '');
    setAbout(user?.about || '');
    setEditName(false);
    setEditAbout(false);
  };

  return (
    <>
      {/* Photo Upload Modal */}
      {showPhoto && (
        <PhotoUpload onClose={() => setShowPhoto(false)} />
      )}

      <div className="profile-panel">

        {/* ── Header ──────────────────────────────────────── */}
        <div className="profile-header">
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24"
                 stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
            </svg>
          </button>
          <h3>Profile</h3>
        </div>

        {/* ── Avatar ──────────────────────────────────────── */}
        <div className="profile-avatar-section">
          <div
            className="profile-avatar-wrapper"
            onClick={() => setShowPhoto(true)}
            title="Change profile photo"
          >
            <Avatar
              src={user?.avatar}
              name={user?.name || '?'}
              size="xl"
            />
            <div className="profile-avatar-overlay">
              <svg viewBox="0 0 24 24">
                <path d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0
                         1.664-.89l.812-1.22A2 2 0 0 1 10.07
                         4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2
                         2 0 0 0 18.07 7H19a2 2 0 0 1 2 2v9a2
                         2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z"/>
                <circle cx="12" cy="13" r="3"/>
              </svg>
              <span>Change Photo</span>
            </div>
          </div>

          <p className="profile-user-name">{user?.name}</p>
          <p className="profile-user-email">{user?.email}</p>
        </div>

        {/* ── Fields ──────────────────────────────────────── */}
        <div className="profile-fields">

          {/* Name */}
          <div className="profile-field">
            <div className="profile-field-label">Your Name</div>
            <div className="profile-field-value">
              {editName ? (
                <div style={{ flex: 1 }}>
                  <input
                    className="profile-field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={50}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter')  setEditName(false);
                      if (e.key === 'Escape') {
                        setName(user?.name || '');
                        setEditName(false);
                      }
                    }}
                  />
                  <div style={{
                    fontSize: '0.7rem', color: 'var(--text-secondary)',
                    marginTop: 4, textAlign: 'right',
                  }}>
                    {name.length}/50
                  </div>
                </div>
              ) : (
                <>
                  <span>{name}</span>
                  <button className="profile-edit-btn"
                    onClick={() => setEditName(true)}>
                    <svg fill="none" viewBox="0 0 24 24"
                         stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round"
                        d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2
                           2h11a2 2 0 0 0 2-2v-5m-1.414-9.414a2 2
                           0 1 1 2.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* About */}
          <div className="profile-field">
            <div className="profile-field-label">About</div>
            <div className="profile-field-value">
              {editAbout ? (
                <div style={{ flex: 1 }}>
                  <input
                    className="profile-field-input"
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    maxLength={140}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter')  setEditAbout(false);
                      if (e.key === 'Escape') {
                        setAbout(user?.about || '');
                        setEditAbout(false);
                      }
                    }}
                  />
                  <div style={{
                    fontSize: '0.7rem', color: 'var(--text-secondary)',
                    marginTop: 4, textAlign: 'right',
                  }}>
                    {about.length}/140
                  </div>
                </div>
              ) : (
                <>
                  <span style={{
                    color: about
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                  }}>
                    {about || 'Add about'}
                  </span>
                  <button className="profile-edit-btn"
                    onClick={() => setEditAbout(true)}>
                    <svg fill="none" viewBox="0 0 24 24"
                         stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round"
                        d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2
                           2h11a2 2 0 0 0 2-2v-5m-1.414-9.414a2 2
                           0 1 1 2.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Member since */}
          <div className="profile-field">
            <div className="profile-field-label">Member Since</div>
            <div className="profile-field-value">
              <span style={{ color: 'var(--text-secondary)' }}>
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric', month: 'long', day: 'numeric',
                    })
                  : '—'}
              </span>
            </div>
          </div>

          {/* Save / Cancel */}
          {hasChanges && (
            <div className="profile-field">
              <div className="profile-actions">
                <button
                  className="btn-save"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving
                    ? <><Spinner size="sm" color="#fff" /> Saving...</>
                    : '✓ Save Changes'}
                </button>
                <button className="btn-cancel" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <p className="profile-note">
            Your name and photo are visible to your contacts.
          </p>
        </div>
      </div>
    </>
  );
}