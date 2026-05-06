// src/app/layout.js
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';
import '@/styles/auth.css';
import '@/styles/chat.css';
import '@/styles/profile.css';
import '@/styles/lightbox.css';

export const metadata = {
  title: 'WhatsApp Clone',
  description: 'Real-time chat application',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background:   '#202c33',
              color:        '#e9edef',
              border:       '1px solid #2a3942',
              borderRadius: '12px',
              fontSize:     '14px',
            },
            success: {
              iconTheme: { primary: '#00a884', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#f15c6d', secondary: '#fff' },
            },
          }}
        />
      </body>
    </html>
  );
}