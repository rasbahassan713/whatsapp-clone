// src/components/chat/ConfirmModal.js
'use client';
import { useState } from 'react';
import Spinner from '@/components/ui/Spinner';
import '@/styles/messageActions.css';

export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onClose,
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };

  return (
    <div
      className="confirm-modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="confirm-modal">
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="confirm-modal-btns">
          <button className="btn-confirm-cancel" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-confirm-danger"
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading
              ? <><Spinner size="sm" color="#fff" /> Please wait...</>
              : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}