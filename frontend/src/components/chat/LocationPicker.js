// new 
// src/components/chat/LocationPicker.js
'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function LocationPicker({ onSend, onClose }) {
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState(null);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLoading(false);
      },
      () => {
        toast.error('Could not get location.');
        setLoading(false);
      }
    );
  };

  const handleSend = () => {
    if (!coords) { toast.error('Get location first.'); return; }
    onSend(coords);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-header">
          <h3>📍 Send Location</h3>
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {coords ? (
            <div style={{
              background: 'var(--bg-panel)', borderRadius: 10,
              padding: '12px 16px', border: '1px solid var(--border)',
            }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
                Current Location
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
              </div>
              <a
                href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.75rem', color: 'var(--accent)', marginTop: 6, display: 'block' }}
              >
                View on Google Maps ↗
              </a>
            </div>
          ) : (
            <div style={{
              textAlign: 'center', padding: '24px 0',
              color: 'var(--text-secondary)', fontSize: '0.875rem',
            }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>📍</div>
              <p>Share your current location</p>
            </div>
          )}

          <button
            onClick={coords ? handleSend : getCurrentLocation}
            disabled={loading}
            style={{
              width: '100%', padding: '11px',
              background: 'var(--accent)', color: '#fff',
              border: 'none', borderRadius: 10,
              fontWeight: 600, fontSize: '0.9rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              fontFamily: 'inherit',
            }}
          >
            {loading ? '🔍 Getting location...' : coords ? '📤 Send Location' : '📍 Get My Location'}
          </button>

          {coords && (
            <button
              onClick={getCurrentLocation}
              style={{
                width: '100%', padding: '9px',
                background: 'transparent',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)',
                borderRadius: 10, fontWeight: 500,
                fontSize: '0.85rem', cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              🔄 Refresh Location
            </button>
          )}
        </div>
      </div>
    </div>
  );
}