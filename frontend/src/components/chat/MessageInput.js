

// src/components/chat/MessageInput.js
'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import dynamic       from 'next/dynamic';
import useChatStore  from '@/store/useChatStore';
import useAuthStore  from '@/store/useAuthStore';
import { getSocket } from '@/lib/socket';
import MediaPreview  from './MediaPreview';
import toast         from 'react-hot-toast';
import '@/styles/media.css';

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });

export default function MessageInput() {
  const { activeChat, sendMessage } = useChatStore();
  const { user }                    = useAuthStore();

  const [text,       setText]       = useState('');
  const [showEmoji,  setShowEmoji]  = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [mediaFile,  setMediaFile]  = useState(null);
  const [sending,    setSending]    = useState(false);
  const [locLoading, setLocLoading] = useState(false);

  const textareaRef  = useRef(null);
  const imageRef     = useRef(null);
  const videoRef     = useRef(null);
  const fileRef      = useRef(null);
  const typingTimer  = useRef(null);
  const isTyping     = useRef(false);

  // Auto resize
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 100) + 'px';
  }, [text]);

  // Reset on chat change
  useEffect(() => {
    setText('');
    setMediaFile(null);
    setShowEmoji(false);
    setShowAttach(false);
    isTyping.current = false;
    clearTimeout(typingTimer.current);
  }, [activeChat?._id]);

  const emitTypingStop = useCallback(() => {
    if (!isTyping.current || !activeChat?._id || !user?._id) return;
    isTyping.current = false;
    getSocket().emit('typing:stop', { chatId: activeChat._id, userId: user._id });
  }, [activeChat?._id, user?._id]);

  const handleChange = (e) => {
    setText(e.target.value);
    if (!activeChat?._id || !user?._id) return;
    if (!isTyping.current) {
      isTyping.current = true;
      getSocket().emit('typing:start', {
        chatId: activeChat._id, userId: user._id, userName: user.name,
      });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(emitTypingStop, 1500);
  };

  // Send text
  const handleSend = async () => {
    const content = text.trim();
    if (!content || !activeChat?._id) return;
    setSending(true);
    emitTypingStop();
    clearTimeout(typingTimer.current);
    const msg = await sendMessage(activeChat._id, content, null);
    if (msg) getSocket().emit('message:send', msg);
    setText('');
    setSending(false);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  // Send media (from MediaPreview)
  const handleMediaSend = async (file, caption) => {
    if (!activeChat?._id) return;
    const msg = await sendMessage(activeChat._id, caption, file);
    if (msg) getSocket().emit('message:send', msg);
    setMediaFile(null);
  };

  // Send location
  const handleSendLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported by your browser.');
      return;
    }
    setLocLoading(true);
    setShowAttach(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;

        // Reverse geocode using OpenStreetMap (free, no API key)
        let address = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
          );
          const data = await res.json();
          if (data.display_name) {
            address = data.display_name.split(',').slice(0, 3).join(',');
          }
        } catch (_) {}

        // Send as special location message
        try {
          const { data } = await import('@/lib/axios').then(m =>
            m.default.post('/messages', {
              chatId:      activeChat._id,
              content:     address,
              messageType: 'location',
              lat:         lat.toString(),
              lng:         lng.toString(),
              address,
            })
          );
          if (data.success) {
            // Add to store
            useChatStore.getState().receiveMessage
              ? null
              : null;
            const { sendMessage: sm } = useChatStore.getState();
            // Trigger socket
            getSocket().emit('message:send', data.message);
            // Add locally
            useChatStore.setState((s) => ({
              messages: [...s.messages, data.message],
            }));
          }
        } catch (err) {
          // Fallback: send as text
          const msg = await sendMessage(
            activeChat._id,
            `📍 Location: https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}&zoom=15`,
            null
          );
          if (msg) getSocket().emit('message:send', msg);
        }

        setLocLoading(false);
        toast.success('Location sent! 📍');
      },
      (err) => {
        setLocLoading(false);
        toast.error('Could not get location. Please allow location access.');
      },
      { timeout: 10000 }
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const onEmojiClick = (emojiData) => {
    setText((p) => p + emojiData.emoji);
    textareaRef.current?.focus();
  };

  const onFilePicked = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) {
      toast.error('Max file size is 50MB.'); return;
    }
    setMediaFile(f);
    setShowAttach(false);
    e.target.value = '';
  };

  // Close menus on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest('.emoji-picker-wrapper') &&
          !e.target.closest('.emoji-toggle-btn')) setShowEmoji(false);
      if (!e.target.closest('.attach-menu') &&
          !e.target.closest('.attach-toggle-btn')) setShowAttach(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!activeChat) return null;

  return (
    <>
      {mediaFile && (
        <MediaPreview
          file={mediaFile}
          onSend={handleMediaSend}
          onCancel={() => setMediaFile(null)}
        />
      )}

      <div className="message-input-area">

        {/* Emoji Picker */}
        {showEmoji && (
          <div className="emoji-picker-wrapper">
            <EmojiPicker
              onEmojiClick={onEmojiClick}
              theme="dark"
              height={380}
              width={320}
              skinTonesDisabled
              previewConfig={{ showPreview: false }}
            />
          </div>
        )}

        {/* Attach Menu */}
        {showAttach && (
          <div className="attach-menu">

            {/* Photos */}
            <div className="attach-menu-item"
                 onClick={() => imageRef.current?.click()}>
              <div className="attach-menu-icon" style={{ background: '#bf59cf' }}>
                <svg fill="white" viewBox="0 0 24 24">
                  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0
                           1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01
                           L14.5 12l4.5 6H5l3.5-4.5z"/>
                </svg>
              </div>
              Photos
            </div>

            {/* Videos */}
            <div className="attach-menu-item"
                 onClick={() => videoRef.current?.click()}>
              <div className="attach-menu-icon" style={{ background: '#e05b5b' }}>
                <svg fill="white" viewBox="0 0 24 24">
                  <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1
                           1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                </svg>
              </div>
              Video
            </div>

            {/* Documents */}
            <div className="attach-menu-item"
                 onClick={() => fileRef.current?.click()}>
              <div className="attach-menu-icon" style={{ background: '#5f98d0' }}>
                <svg fill="white" viewBox="0 0 24 24">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0
                           2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>
                </svg>
              </div>
              Document
            </div>

            {/* Location */}
            <div className="attach-menu-item"
                 onClick={handleSendLocation}
                 style={{ opacity: locLoading ? 0.6 : 1 }}>
              <div className="attach-menu-icon" style={{ background: '#00a884' }}>
                {locLoading ? (
                  <div style={{
                    width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)',
                    borderTop: '2px solid white', borderRadius: '50%',
                    animation: 'spin 0.7s linear infinite',
                  }} />
                ) : (
                  <svg fill="white" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75
                             7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s
                             1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                  </svg>
                )}
              </div>
              {locLoading ? 'Getting location...' : 'Location'}
            </div>
          </div>
        )}

        {/* Hidden inputs */}
        <input ref={imageRef} type="file" accept="image/*"
               style={{ display: 'none' }} onChange={onFilePicked} />
        <input ref={videoRef} type="file" accept="video/*"
               style={{ display: 'none' }} onChange={onFilePicked} />
        <input ref={fileRef}  type="file"
               accept=".pdf,.doc,.docx,.txt,.zip,.xls,.xlsx,.ppt,.pptx"
               style={{ display: 'none' }} onChange={onFilePicked} />

        {/* Emoji btn */}
        <button type="button" className="icon-btn emoji-toggle-btn"
          onClick={() => { setShowEmoji((p) => !p); setShowAttach(false); }}
          title="Emoji">
          <svg fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10"/>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M8 13s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>
          </svg>
        </button>

        {/* Attach btn */}
        <button type="button" className="icon-btn attach-toggle-btn"
          onClick={() => { setShowAttach((p) => !p); setShowEmoji(false); }}
          title="Attach"
          style={{
            transform:  showAttach ? 'rotate(45deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
          }}>
          <svg fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M15.172 7l-6.586 6.586a2 2 0 1 0 2.828 2.828l6.414-6.586a4
                 4 0 0 0-5.656-5.656l-6.415 6.585a6 6 0 1 0 8.486 8.486L20.5 13"/>
          </svg>
        </button>

        {/* Text area */}
        <div className="input-box">
          <textarea
            ref={textareaRef}
            className="msg-textarea"
            placeholder="Type a message"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            rows={1}
          />
        </div>

        {/* Send btn */}
        <button type="button" className="send-btn"
          onClick={handleSend}
          disabled={sending || !text.trim()}
          title="Send">
          {sending ? (
            <div style={{
              width: 18, height: 18,
              border: '2px solid rgba(255,255,255,0.3)',
              borderTop: '2px solid white',
              borderRadius: '50%',
              animation: 'spin 0.7s linear infinite',
            }} />
          ) : (
            <svg fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          )}
        </button>
      </div>
    </>
  );
}