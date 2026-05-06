// new 


// src/components/ui/Toast.js
'use client';
import { Toaster } from 'react-hot-toast';

export default function Toast() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3000,
        style: {
          background: '#1f2c34',
          color: '#e9edef',
          borderRadius: '10px',
          border: '1px solid #2a3942',
          fontSize: '0.875rem',
          fontFamily: 'inherit',
        },
        success: {
          iconTheme: { primary: '#00a884', secondary: '#fff' },
        },
        error: {
          iconTheme: { primary: '#f15c6d', secondary: '#fff' },
        },
      }}
    />
  );
}