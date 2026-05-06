// src/components/auth/SignupForm.js
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import useAuthStore from '@/store/useAuthStore';
import Spinner from '@/components/ui/Spinner';
import '@/styles/auth.css';

const Logo = () => (
  <svg viewBox="0 0 24 24">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const getStrength = (p) => {
  if (!p) return null;
  if (p.length < 6) return { label: 'Too short', color: '#f15c6d', pct: '25%' };
  if (p.length < 8) return { label: 'Weak',      color: '#ffa500', pct: '50%' };
  if (!/[A-Z]/.test(p) || !/[0-9]/.test(p))
    return            { label: 'Fair',      color: '#ffd700', pct: '75%' };
  return              { label: 'Strong',    color: '#00a884', pct: '100%' };
};

export default function SignupForm() {
  const router = useRouter();
  const { signup, isAuthenticated, isLoading, error, clearError, initAuth } =
    useAuthStore();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
  });
  const [showPw, setShowPw] = useState(false);

  useEffect(() => { initAuth(); }, []);
  useEffect(() => {
    if (isAuthenticated) router.replace('/chat');
  }, [isAuthenticated]);
  useEffect(() => {
    if (error) { toast.error(error); clearError(); }
  }, [error]);

  const onChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      toast.error('Please fill in all fields.'); return;
    }
    if (form.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.'); return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.'); return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.'); return;
    }
    const res = await signup(form.name.trim(), form.email, form.password);
    if (res.success) {
      toast.success('Account created! Welcome 🎉');
      router.push('/chat');
    }
  };

  const strength  = getStrength(form.password);
  const mismatch  = form.confirmPassword &&
                    form.password !== form.confirmPassword;

  return (
    <div className="auth-page">

      <div className="auth-logo">
        <div className="auth-logo-circle"><Logo /></div>
        <h1>WhatsApp</h1>
        <p>Create your account</p>
      </div>

      <div className="auth-card">
        <form className="auth-form" onSubmit={onSubmit}>

          {/* Name */}
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" type="text" name="name"
              value={form.name} onChange={onChange} placeholder="John Doe" />
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" name="email"
              value={form.email} onChange={onChange}
              placeholder="you@example.com" />
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-wrapper">
              <input
                className="form-input"
                type={showPw ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={onChange}
                placeholder="Min. 6 characters"
              />
              <button type="button" className="input-eye-btn"
                onClick={() => setShowPw((p) => !p)}>
                <svg fill="none" viewBox="0 0 24 24"
                     stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0
                       8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542
                       7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
              </button>
            </div>
            {strength && (
              <>
                <div className="strength-track">
                  <div className="strength-fill"
                    style={{ width: strength.pct,
                             backgroundColor: strength.color }} />
                </div>
                <p className="strength-label"
                   style={{ color: strength.color }}>
                  {strength.label}
                </p>
              </>
            )}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input
              className={`form-input ${mismatch ? 'error' : ''}`}
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={onChange}
              placeholder="Re-enter password"
            />
            {mismatch && (
              <p className="field-error">Passwords do not match</p>
            )}
          </div>

          <button type="submit" className="auth-btn" disabled={isLoading}>
            {isLoading
              ? <><Spinner size="sm" color="#fff" /> Creating account...</>
              : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link href="/login">Sign in</Link>
        </p>
      </div>

      <p className="auth-note">🔒 Your messages are end-to-end encrypted</p>
    </div>
  );
}