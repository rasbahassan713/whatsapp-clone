

// src/components/group/GroupChatWindow.js
'use client';
import { useEffect, useRef, useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import useGroupStore from '@/store/useGroupStore';
import useAuthStore from '@/store/useAuthStore';
import Avatar from '@/components/ui/Avatar';
import Spinner from '@/components/ui/Spinner';
import GroupHeader from './GroupHeader';
import GroupInfo from './GroupInfo';
import { getSocket } from '@/lib/socket';
import dynamic from 'next/dynamic';
import toast from 'react-hot-toast';

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });

const API_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

const formatLabel = (d) => {
    const date = new Date(d);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'dd MMMM yyyy');
};

const groupByDate = (messages) => {
    const items = [];
    let lastLabel = null;
    const seen = new Set();

    messages.filter((m) => {
        if (seen.has(m._id)) return false;
        seen.add(m._id);
        return true;
    }).forEach((msg, i) => {
        const label = formatLabel(msg.createdAt);
        if (label !== lastLabel) {
            items.push({ type: 'divider', label, id: `d-${label}-${i}` });
            lastLabel = label;
        }
        items.push({ type: 'message', data: msg, id: `m-${msg._id}` });
    });

    return items;
};

export default function GroupChatWindow() {
    const {
        activeGroup, groupMessages, isLoadingMsgs,
        fetchGroupMessages, sendGroupMessage, setActiveGroup,
    } = useGroupStore();
    const { user: me } = useAuthStore();

    const [text, setText] = useState('');
    const [showEmoji, setShowEmoji] = useState(false);
    const [file, setFile] = useState(null);
    const [sending, setSending] = useState(false);
    const [showInfo, setShowInfo] = useState(false);

    const bottomRef = useRef(null);
    const textareaRef = useRef(null);
    const fileRef = useRef(null);

    useEffect(() => {
        if (!activeGroup?._id) return;
        getSocket().emit('group:join', activeGroup._id);
        fetchGroupMessages(activeGroup._id);
        return () => {
            getSocket().emit('group:leave', activeGroup._id);
        };
    }, [activeGroup?._id]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [groupMessages]);

    const handleSend = async () => {
        const content = text.trim();
        if ((!content && !file) || !activeGroup?._id) return;
        setSending(true);
        const msg = await sendGroupMessage(activeGroup._id, content, file);
        if (msg) {
            getSocket().emit('group:message:send', {
                groupId: activeGroup._id,
                message: msg,
            });
        }
        setText('');
        setFile(null);
        setSending(false);
        setTimeout(() => textareaRef.current?.focus(), 0);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const onFilePick = (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 50 * 1024 * 1024) { toast.error('Max 50MB.'); return; }
        setFile(f);
        e.target.value = '';
    };

    if (!activeGroup) {
        return (
            <div className="chat-panel">
                <div className="chat-welcome">
                    <div className="chat-welcome-icon">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34
                       3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34
                       3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8
                       0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                        </svg>
                    </div>
                    <h2>Select a Group</h2>
                    <p>Choose a group to start chatting</p>
                </div>
            </div>
        );
    }

    const items = groupByDate(groupMessages);

    return (
        <>
            <div className="chat-panel">
                <GroupHeader
                    group={activeGroup}
                    onInfo={() => setShowInfo(true)}
                    onBack={() => setActiveGroup(null)}
                />

                <div className="messages-area">
                    {isLoadingMsgs ? (
                        <div className="messages-loading">
                            <Spinner size="sm" /> Loading...
                        </div>
                    ) : groupMessages.length === 0 ? (
                        <div className="messages-empty">No messages yet. Say hello! 👋</div>
                    ) : (
                        items.map((item) =>
                            item.type === 'divider' ? (
                                <div key={item.id} className="date-divider">
                                    <span>{item.label}</span>
                                </div>
                            ) : (
                                <GroupMessageBubble
                                    key={item.id}
                                    message={item.data}
                                    isOwn={
                                        item.data.sender?._id === me?._id ||
                                        item.data.sender === me?._id
                                    }
                                />
                            )
                        )
                    )}
                    <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="message-input-area">
                    {showEmoji && (
                        <div className="emoji-picker-wrapper">
                            <EmojiPicker
                                onEmojiClick={(e) => { setText((p) => p + e.emoji); setShowEmoji(false); }}
                                theme="dark" height={360} width={300}
                                skinTonesDisabled previewConfig={{ showPreview: false }}
                            />
                        </div>
                    )}

                    {file && (
                        <div className="file-preview">
                            <svg style={{ width: 20, height: 20, fill: 'var(--accent)', flexShrink: 0 }} viewBox="0 0 24 24">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
                            </svg>
                            <span className="file-preview-name">{file.name}</span>
                            <button className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => setFile(null)}>
                                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    )}

                    <button type="button" className="icon-btn emoji-toggle-btn" onClick={() => setShowEmoji((p) => !p)}>
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <circle cx="12" cy="12" r="10" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 13s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
                        </svg>
                    </button>

                    <button type="button" className="icon-btn" onClick={() => fileRef.current?.click()}>
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                                d="M15.172 7l-6.586 6.586a2 2 0 1 0 2.828 2.828l6.414-6.586a4 4 0 0
                   0-5.656-5.656l-6.415 6.585a6 6 0 1 0 8.486 8.486L20.5 13"/>
                        </svg>
                    </button>

                    <input ref={fileRef} type="file" style={{ display: 'none' }}
                        accept="image/*,video/*,.pdf,.doc,.docx,.zip"
                        onChange={onFilePick} />

                    <div className="input-box">
                        <textarea
                            ref={textareaRef}
                            className="msg-textarea"
                            placeholder="Type a message"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                        />
                    </div>

                    <button className="send-btn" onClick={handleSend}
                        disabled={sending || (!text.trim() && !file)}>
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
                                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {showInfo && (
                <GroupInfo
                    group={activeGroup}
                    onClose={() => setShowInfo(false)}
                />
            )}
        </>
    );
}

// ── Group Message Bubble ──────────────────────────────────────
function GroupMessageBubble({ message, isOwn }) {
    const time = format(new Date(message.createdAt), 'HH:mm');
    const resolveUrl = (url) => url?.startsWith('http') ? url : `${API_URL}${url}`;

    if (message.deletedForEveryone) {
        return (
            <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}>
                <div className="msg-bubble">
                    <span className="msg-deleted">
                        {isOwn ? 'You deleted this message' : 'This message was deleted'}
                    </span>
                </div>
            </div>
        );
    }

    return (
        <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}>
            <div className="msg-bubble">
                {!isOwn && (
                    <div style={{ fontSize:'0.72rem', color:'var(--accent)', fontWeight:700, marginBottom:3 }}>
                        {message.sender?.name}
                    </div>
                )}
                {message.messageType === 'image' && (
                    <div className="msg-image">
                        <img src={resolveUrl(message.fileUrl)} alt="img"
                            onClick={() => window.open(resolveUrl(message.fileUrl), '_blank')} />
                    </div>
                )}
                {message.messageType === 'video' && (
                    <video src={resolveUrl(message.fileUrl)} controls style={{ maxWidth:260, borderRadius:6 }} />
                )}
                {message.messageType === 'file' && (
                    <a className="msg-file" href={resolveUrl(message.fileUrl)} target="_blank" rel="noopener noreferrer">
                        <div className="msg-file-icon">
                            <svg viewBox="0 0 24 24">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
                            </svg>
                        </div>
                        <span className="msg-file-name">{message.fileName || 'File'}</span>
                    </a>
                )}
                {message.messageType === 'text' && (
                    <p className="msg-text">{message.content}</p>
                )}
                <div className="msg-meta">
                    <span className="msg-time">{time}</span>
                </div>
            </div>
        </div>
    );
}