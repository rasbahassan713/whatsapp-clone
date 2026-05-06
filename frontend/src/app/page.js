// src/app/page.js
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuthStore from '@/store/useAuthStore';
import Spinner from '@/components/ui/Spinner';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, initAuth } = useAuthStore();

  useEffect(() => { initAuth(); }, []);

  useEffect(() => {
    if (isAuthenticated) router.replace('/chat');
    else router.replace('/login');
  }, [isAuthenticated]);

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
    }}>
      <Spinner size="lg" />
    </div>
  );
}