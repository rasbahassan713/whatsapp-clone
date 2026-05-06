
// src/components/chat/ChatWindow.js
'use client';
import { useEffect, useRef }     from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import useChatStore  from '@/store/useChatStore';
import useAuthStore  from '@/store/useAuthStore';
import ChatHeader    from './ChatHeader';
import MessageBubble from './MessageBubble';
import MessageInput  from './MessageInput';
import Spinner       from '@/components/ui/Spinner';
import { getSocket } from '@/lib/socket';

// ── Format date label ─────────────────────────────────────────
const formatDateLabel = (dateStr) => {
  const d = new Date(dateStr);
  if (isToday(d))     return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'dd MMMM yyyy');
};

// ── Group messages by date — NO duplicate keys ────────────────
const groupByDate = (messages) => {
  const items    = [];
  let lastLabel  = null;

  // Deduplicate messages by _id first
  const seen = new Set();
  const unique = messages.filter((m) => {
    if (seen.has(m._id)) return false;
    seen.add(m._id);
    return true;
  });

  unique.forEach((msg, index) => {
    const label = formatDateLabel(msg.createdAt);

    if (label !== lastLabel) {
      // Use label + index to guarantee unique divider key
      items.push({
        type: 'divider',
        label,
        id: `divider-${label}-${index}`,
      });
      lastLabel = label;
    }

    items.push({
      type: 'message',
      data: msg,
      id:   `msg-${msg._id}`,   // prefix to avoid any collision
    });
  });

  return items;
};

export default function ChatWindow() {
  const {
    activeChat,
    messages,
    isLoadingMsgs,
    fetchMessages,
    markSeen,
    typingUsers,
    setTyping,
  } = useChatStore();

  const { user: me } = useAuthStore();
  const bottomRef    = useRef(null);
  const prevChatId   = useRef(null);

  // ── When active chat changes ──────────────────────────────────
  useEffect(() => {
    if (!activeChat?._id) return;
    if (prevChatId.current === activeChat._id) return;

    if (prevChatId.current) {
      getSocket().emit('chat:leave', prevChatId.current);
      setTyping(prevChatId.current, null, false);
    }

    prevChatId.current = activeChat._id;

    getSocket().emit('chat:join', activeChat._id);
    fetchMessages(activeChat._id);

    markSeen(activeChat._id);
    getSocket().emit('message:seen', {
      chatId: activeChat._id,
      userId: me?._id,
    });

    return () => {
      if (activeChat?._id) {
        getSocket().emit('chat:leave', activeChat._id);
      }
    };
  }, [activeChat?._id]);

  // ── Mark seen when new messages arrive ────────────────────────
  useEffect(() => {
    if (!activeChat?._id || messages.length === 0) return;

    const lastMsg  = messages[messages.length - 1];
    const senderId = lastMsg?.sender?._id || lastMsg?.sender;
    const isOthers = senderId !== me?._id &&
                     senderId?.toString() !== me?._id?.toString();

    if (isOthers) {
      markSeen(activeChat._id);
      getSocket().emit('message:seen', {
        chatId: activeChat._id,
        userId: me?._id,
      });
    }
  }, [messages.length]);

  // ── Scroll to bottom ──────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // ── Typing users (not me) ─────────────────────────────────────
  const typers = Object.keys(typingUsers[activeChat?._id] || {})
    .filter((id) => id !== me?._id);

  // ── Welcome screen ────────────────────────────────────────────
  if (!activeChat) {
    return (
      <div className="chat-panel">
        <div className="chat-welcome">
          <div className="chat-welcome-icon">
            <svg viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </div>
          <h2>WhatsApp Web</h2>
          <p>Select a chat to start messaging</p>
        </div>
      </div>
    );
  }

  const items = groupByDate(messages);

  return (
    <div className="chat-panel">
      <ChatHeader />

      <div className="messages-area">
        {isLoadingMsgs ? (
          <div className="messages-loading">
            <Spinner size="sm" /> Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="messages-empty">
            No messages yet. Say hello! 👋
          </div>
        ) : (
          items.map((item) =>
            item.type === 'divider' ? (
              <div key={item.id} className="date-divider">
                <span>{item.label}</span>
              </div>
            ) : (
              <MessageBubble
                key={item.id}
                message={item.data}
                isOwn={
                  item.data.sender?._id === me?._id ||
                  item.data.sender      === me?._id  ||
                  item.data.sender?._id?.toString() === me?._id?.toString()
                }
              />
            )
          )
        )}

        {/* Typing indicator */}
        {typers.length > 0 && (
          <div className="typing-indicator">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <MessageInput />
    </div>
  );
}