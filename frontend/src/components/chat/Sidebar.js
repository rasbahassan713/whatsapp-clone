
// src/components/chat/Sidebar.js
// src/components/chat/Sidebar.js
'use client';
import { useEffect, useState } from 'react';
import { format }        from 'date-fns';
import useChatStore      from '@/store/useChatStore';
import useAuthStore      from '@/store/useAuthStore';
import useGroupStore     from '@/store/useGroupStore';
import useCallStore      from '@/store/useCallStore';
import Avatar            from '@/components/ui/Avatar';
import Spinner           from '@/components/ui/Spinner';
import ProfilePanel      from './ProfilePanel';
import ConfirmModal      from './ConfirmModal';
import UserProfileModal  from './UserProfileModal';
import CreateGroup       from '../group/CreateGroup';
import StatusList        from '../status/StatusList';
import { getSocket }     from '@/lib/socket';
import toast             from 'react-hot-toast';
import '@/styles/group.css';
import '@/styles/status.css';

export default function Sidebar() {
  const {
    chats, activeChat, fetchChats, fetchUsers,
    accessChat, setActiveChat, users, onlineUsers,
    searchQuery, setSearchQuery, isLoadingChats,
    unreadCounts, totalUnread, clearUnread,
    clearChat, deleteConversation,
  } = useChatStore();

  const {
    groups, fetchGroups, setActiveGroup, activeGroup,
  } = useGroupStore();

  const { setActiveCall, setCallStatus } = useCallStore();
  const { user: me, logout }             = useAuthStore();

  const [tab,           setTab]           = useState('chats');
  const [showNewChat,   setShowNewChat]   = useState(false);
  const [showProfile,   setShowProfile]   = useState(false);
  const [showNewGroup,  setShowNewGroup]  = useState(false);
  const [userSearch,    setUserSearch]    = useState('');
  const [openMenuId,    setOpenMenuId]    = useState(null);
  const [confirmModal,  setConfirmModal]  = useState(null);
  const [viewingUser,   setViewingUser]   = useState(null);

  useEffect(() => { fetchChats();  }, []);
  useEffect(() => { fetchGroups(); }, []);
  useEffect(() => {
    if (showNewChat) fetchUsers();
  }, [showNewChat]);

  useEffect(() => {
    const h = (e) => {
      if (!e.target.closest('.chat-item-menu')) setOpenMenuId(null);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const getOther = (chat) =>
    chat.participants?.find((p) => p._id !== me?._id);

  const getPreview = (chat) => {
    const msg = chat.lastMessage;
    if (!msg) return 'No messages yet';
    if (msg.deletedForEveryone)          return '🚫 This message was deleted';
    if (msg.messageType === 'image')     return '📷 Photo';
    if (msg.messageType === 'video')     return '🎥 Video';
    if (msg.messageType === 'file')      return '📎 File';
    if (msg.messageType === 'location')  return '📍 Location';
    return msg.content || '';
  };

  const getTime = (chat) => {
    const t = chat.lastMessage?.createdAt || chat.updatedAt;
    if (!t) return '';
    const d   = new Date(t);
    const now = new Date();
    return d.toDateString() === now.toDateString()
      ? format(d, 'HH:mm')
      : format(d, 'dd/MM/yy');
  };

  const filteredChats = chats.filter((c) =>
    getOther(c)?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleChatClick = (chat) => {
    setActiveChat(chat);
    setActiveGroup(null);
    clearUnread(chat._id);
    setOpenMenuId(null);
  };

  const handleGroupClick = (group) => {
    setActiveGroup(group);
    setActiveChat(null);
  };

  const handleStartChat = async (userId) => {
    await accessChat(userId);
    setShowNewChat(false);
    setUserSearch('');
  };

  // ── Voice call ────────────────────────────────────────────────
  const handleCall = (other, callType = 'voice') => {
    if (!other) return;
    const callData = {
      to:          other._id,
      from:        me._id,
      callType,
      callerName:  me.name,
      callerAvatar: me.avatar,
    };
    getSocket().emit('call:initiate', callData);
    setActiveCall({ ...callData, callerName: other.name });
    setCallStatus('ringing');
    setOpenMenuId(null);
  };

  const handleClearChat = async () => {
    const ok = await clearChat(confirmModal.chatId);
    toast[ok ? 'success' : 'error'](ok ? 'Chat cleared.' : 'Failed.');
    setConfirmModal(null);
  };

  const handleDeleteConversation = async () => {
    getSocket().emit('conversation:deleted', { chatId: confirmModal.chatId });
    const ok = await deleteConversation(confirmModal.chatId);
    toast[ok ? 'success' : 'error'](ok ? 'Conversation deleted.' : 'Failed.');
    setConfirmModal(null);
  };

  return (
    <>
      <div className="sidebar">

        {showProfile && (
          <ProfilePanel onClose={() => setShowProfile(false)} />
        )}

        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-header-left"
               onClick={() => setShowProfile(true)} title="Profile">
            <Avatar src={me?.avatar} name={me?.name || '?'} size="md" />
            <span className="sidebar-header-title">WhatsApp</span>
          </div>

          <div className="sidebar-header-icons">
            {tab === 'chats' && (
              <button className="icon-btn" title="New chat"
                      onClick={() => setShowNewChat(true)}>
                <div className="notif-icon-wrapper">
                  <svg fill="none" viewBox="0 0 24 24"
                       stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0
                         2-2v-5m-1.414-9.414a2 2 0 1 1 2.828 2.828L11.828
                         15H9v-2.828l8.586-8.586z"/>
                  </svg>
                  {totalUnread > 0 && (
                    <span className="notif-icon-badge">
                      {totalUnread > 99 ? '99+' : totalUnread}
                    </span>
                  )}
                </div>
              </button>
            )}

            {tab === 'groups' && (
              <button className="icon-btn" title="Create group"
                      onClick={() => setShowNewGroup(true)}>
                <svg fill="none" viewBox="0 0 24 24"
                     stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M12 4v16m8-8H4"/>
                </svg>
              </button>
            )}

            <button className="icon-btn" title="Logout" onClick={logout}>
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3
                     0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="sidebar-tabs">
          {[
            { key: 'chats',  label: '💬 Chats'  },
            { key: 'groups', label: '👥 Groups' },
            { key: 'status', label: '⭕ Status' },
          ].map((t) => (
            <button
              key={t.key}
              className={`sidebar-tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search */}
        {tab !== 'status' && (
          <div className="sidebar-search">
            <div className="search-wrapper">
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/>
              </svg>
              <input
                className="search-input"
                type="text"
                placeholder={tab === 'chats' ? 'Search chats...' : 'Search groups...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* ── CHATS ────────────────────────────────────────── */}
        {tab === 'chats' && (
          <div className="chat-list">
            {isLoadingChats ? (
              <div className="chat-list-empty"><Spinner size="sm" /></div>
            ) : filteredChats.length === 0 ? (
              <div className="chat-list-empty">
                <p>No chats yet.</p>
                <p style={{ color: 'var(--accent)', cursor: 'pointer' }}
                   onClick={() => setShowNewChat(true)}>
                  Start a new chat
                </p>
              </div>
            ) : (
              filteredChats.map((chat) => {
                const other    = getOther(chat);
                const isOnline = onlineUsers[other?._id] ?? other?.isOnline;
                const isActive = activeChat?._id === chat._id;
                const unread   = isActive ? 0 : (unreadCounts[chat._id] || 0);

                return (
                  <div
                    key={chat._id}
                    className={`chat-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleChatClick(chat)}
                  >
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewingUser(other);
                      }}
                    >
                      <Avatar src={other?.avatar} name={other?.name || '?'}
                              size="md" online={isOnline} />
                    </div>

                    <div className="chat-item-info">
                      <div className="chat-item-top">
                        <span className="chat-item-name">{other?.name || 'Unknown'}</span>
                        <span className={`chat-item-time ${unread > 0 ? 'unread' : ''}`}>
                          {getTime(chat)}
                        </span>
                      </div>
                      <div className="chat-item-bottom">
                        <span className="chat-item-preview"
                              style={{
                                fontWeight: unread > 0 ? 600 : 400,
                                color: unread > 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                              }}>
                          {getPreview(chat)}
                        </span>
                        {unread > 0 && (
                          <span className="unread-badge">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 3-dot menu */}
                    <div className="chat-item-menu"
                         onClick={(e) => e.stopPropagation()}>
                      <button
                        className="icon-btn"
                        style={{ opacity: openMenuId === chat._id ? 1 : 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === chat._id ? null : chat._id);
                        }}
                      >
                        <svg fill="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="5"  r="1.5"/>
                          <circle cx="12" cy="12" r="1.5"/>
                          <circle cx="12" cy="19" r="1.5"/>
                        </svg>
                      </button>

                      {openMenuId === chat._id && (
                        <div className="chat-item-options">
                          {/* Voice call */}
                          <button className="chat-item-option"
                            onClick={() => handleCall(other, 'voice')}>
                            <svg fill="none" viewBox="0 0 24 24"
                                 stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round"
                                d="M3 5a2 2 0 0 1 2-2h3.28a1 1 0 0 1 .948.684l1.498
                                   4.493a1 1 0 0 1-.502 1.21l-2.257 1.13a11.042 11.042
                                   0 0 0 5.516 5.516l1.13-2.257a1 1 0 0 1 1.21-.502l4.493
                                   1.498a1 1 0 0 1 .684.949V19a2 2 0 0 1-2 2h-1C9.716
                                   21 3 14.284 3 6V5z"/>
                            </svg>
                            Voice Call
                          </button>

                          {/* View profile */}
                          <button className="chat-item-option"
                            onClick={() => { setViewingUser(other); setOpenMenuId(null); }}>
                            <svg fill="none" viewBox="0 0 24 24"
                                 stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round"
                                d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 14a7 7 0 0 0-7
                                   7h14a7 7 0 0 0-7-7z"/>
                            </svg>
                            View Profile
                          </button>

                          {/* Clear chat */}
                          <button className="chat-item-option"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmModal({
                                type: 'clear', chatId: chat._id,
                                chatName: other?.name,
                              });
                            }}>
                            <svg fill="none" viewBox="0 0 24 24"
                                 stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round"
                                d="M19 7l-.867 12.142A2 2 0 0 1 16.138 21H7.862a2 2 0 0
                                   1-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1
                                   1 0 0 0-1 1v3M4 7h16"/>
                            </svg>
                            Clear Chat
                          </button>

                          {/* Delete conversation */}
                          <button className="chat-item-option danger"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmModal({
                                type: 'delete', chatId: chat._id,
                                chatName: other?.name,
                              });
                            }}>
                            <svg fill="none" viewBox="0 0 24 24"
                                 stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round"
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667
                                   1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34
                                   16c-.77 1.333.192 3 1.732 3z"/>
                            </svg>
                            Delete Conversation
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ── GROUPS ───────────────────────────────────────── */}
        {tab === 'groups' && (
          <div className="chat-list">
            {groups.length === 0 ? (
              <div className="chat-list-empty">
                <p>No groups yet.</p>
                <p style={{ color: 'var(--accent)', cursor: 'pointer' }}
                   onClick={() => setShowNewGroup(true)}>
                  Create a group
                </p>
              </div>
            ) : (
              groups
                .filter((g) =>
                  g.name.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((group) => (
                  <div
                    key={group._id}
                    className={`chat-item ${activeGroup?._id === group._id ? 'active' : ''}`}
                    onClick={() => handleGroupClick(group)}
                  >
                    <Avatar src={group.avatar} name={group.name} size="md" />
                    <div className="chat-item-info">
                      <div className="chat-item-top">
                        <span className="chat-item-name">{group.name}</span>
                        <span className="chat-item-time">
                          {group.lastMessage
                            ? (() => {
                                const d   = new Date(group.updatedAt);
                                const now = new Date();
                                return d.toDateString() === now.toDateString()
                                  ? format(d, 'HH:mm')
                                  : format(d, 'dd/MM/yy');
                              })()
                            : ''}
                        </span>
                      </div>
                      <div className="chat-item-bottom">
                        <span className="chat-item-preview">
                          {group.lastMessage
                            ? (group.lastMessage.content || '📎 Media')
                            : `${group.members?.length || 0} members`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {/* ── STATUS ───────────────────────────────────────── */}
        {tab === 'status' && <StatusList />}
      </div>

      {/* ── Modals ───────────────────────────────────────── */}

      {viewingUser && (
        <UserProfileModal
          user={viewingUser}
          onClose={() => setViewingUser(null)}
          onStartChat={async (uid) => {
            await accessChat(uid);
            setTab('chats');
          }}
        />
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.type === 'clear' ? 'Clear Chat?' : 'Delete Conversation?'}
          message={
            confirmModal.type === 'clear'
              ? `Clear all messages with ${confirmModal.chatName} for you only?`
              : `Delete conversation with ${confirmModal.chatName} permanently?`
          }
          confirmLabel={confirmModal.type === 'clear' ? '🗑️ Clear' : '❌ Delete'}
          onConfirm={confirmModal.type === 'clear' ? handleClearChat : handleDeleteConversation}
          onClose={() => setConfirmModal(null)}
        />
      )}

      {showNewGroup && (
        <CreateGroup
          onClose={() => setShowNewGroup(false)}
          onCreated={(group) => {
            setTab('groups');
            handleGroupClick(group);
          }}
        />
      )}

      {showNewChat && (
        <div className="modal-overlay"
             onClick={(e) => { if (e.target === e.currentTarget) setShowNewChat(false); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>New Chat</h3>
              <button className="icon-btn" onClick={() => setShowNewChat(false)}>
                <svg fill="none" viewBox="0 0 24 24"
                     stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
            <div className="modal-search">
              <div className="search-wrapper">
                <svg fill="none" viewBox="0 0 24 24"
                     stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/>
                </svg>
                <input className="search-input" placeholder="Search users..."
                       value={userSearch}
                       onChange={(e) => setUserSearch(e.target.value)} autoFocus />
              </div>
            </div>
            <div className="user-list">
              {filteredUsers.length === 0 ? (
                <div className="chat-list-empty"><p>No users found</p></div>
              ) : (
                filteredUsers.map((u) => (
                  <div key={u._id} className="user-item"
                       onClick={() => handleStartChat(u._id)}>
                    <Avatar src={u.avatar} name={u.name} size="md"
                            online={onlineUsers[u._id] ?? u.isOnline} />
                    <div className="user-item-info">
                      <div className="user-item-name">{u.name}</div>
                      <div className="user-item-about">{u.about || u.email}</div>
                    </div>
                    {(onlineUsers[u._id] ?? u.isOnline) && (
                      <div className="online-dot" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}