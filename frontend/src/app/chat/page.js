

// src/app/chat/page.js
'use client';
import { useEffect }     from 'react';
import ProtectedRoute    from '@/components/auth/ProtectedRoute';
import Sidebar           from '@/components/chat/Sidebar';
import ChatWindow        from '@/components/chat/ChatWindow';
import GroupChatWindow   from '@/components/group/GroupChatWindow';
import CallModal         from '@/components/chat/CallModal';
import NotificationManager, {
  triggerNotification,
}                        from '@/components/ui/NotificationManager';
import useAuthStore      from '@/store/useAuthStore';
import useChatStore      from '@/store/useChatStore';
import useGroupStore     from '@/store/useGroupStore';
import useCallStore      from '@/store/useCallStore';
import { connectSocket } from '@/lib/socket';
import '@/styles/chat.css';
import '@/styles/profile.css';
import '@/styles/lightbox.css';
import '@/styles/media.css';
import '@/styles/messageActions.css';
import '@/styles/group.css';
import '@/styles/status.css';
import '@/styles/call.css';
import '@/styles/userprofile.css';

const requestNotifPermission = async () => {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
};

const showBrowserNotif = (title, body) => {
  if (Notification.permission !== 'granted') return;
  if (document.hasFocus()) return;
  try { new Notification(title, { body, icon: '/favicon.ico' }); } catch (_) {}
};

function ChatApp() {
  const { user } = useAuthStore();

  const {
    receiveMessage, setUserOnline, setTyping,
    updateMessageStatus, fetchChats, setActiveChat,
    accessChat, chats, totalUnread,
    editMessageInStore, deleteMessageInStore,
  } = useChatStore();

  const { receiveGroupMessage, activeGroup } = useGroupStore();

  const {
    setIncomingCall, setActiveCall, setCallStatus, endCall,
  } = useCallStore();

  // Browser tab title
  useEffect(() => {
    document.title = totalUnread > 0
      ? `(${totalUnread}) WhatsApp Clone`
      : 'WhatsApp Clone';
  }, [totalUnread]);

  useEffect(() => {
    if (!user?._id) return;

    requestNotifPermission();
    const socket = connectSocket(user._id);

    // ── 1-on-1 message receive ──────────────────────────────────
    socket.on('message:receive', (message) => {
      receiveMessage(message);
      fetchChats();

      const name    = message.sender?.name || 'Someone';
      const preview =
        message.messageType === 'image'    ? '📷 Photo'   :
        message.messageType === 'video'    ? '🎥 Video'   :
        message.messageType === 'file'     ? '📎 File'    :
        message.messageType === 'location' ? '📍 Location':
        message.content || '...';

      triggerNotification({
        chatId: message.chat, senderName: name,
        avatar: message.sender?.avatar || null,
        message: preview, count: 1, senderId: message.sender?._id,
      });
      showBrowserNotif(name, preview);
    });

    socket.on('message:status', ({ messageId, chatId, status }) => {
      updateMessageStatus(chatId, messageId, status);
    });

    socket.on('message:seen', ({ chatId }) => {
      updateMessageStatus(chatId, null, 'seen');
    });

    socket.on('user:status', ({ userId, isOnline, lastSeen }) => {
      setUserOnline(userId, isOnline, lastSeen || null);
    });

    socket.on('typing:start', ({ chatId, userId }) => {
      setTyping(chatId, userId, true);
    });

    socket.on('typing:stop', ({ chatId, userId }) => {
      setTyping(chatId, userId, false);
    });

    socket.on('message:edited', ({ message }) => {
      editMessageInStore(message);
    });

    socket.on('message:deleted-for-everyone', ({ messageId }) => {
      deleteMessageInStore(messageId, 'everyone');
    });

    socket.on('conversation:deleted', ({ chatId }) => {
      useChatStore.setState((s) => ({
        chats:      s.chats.filter((c) => c._id !== chatId),
        activeChat: s.activeChat?._id === chatId ? null : s.activeChat,
        messages:   s.activeChat?._id === chatId ? [] : s.messages,
      }));
    });

    // ── Group messages ──────────────────────────────────────────
    socket.on('group:message:receive', ({ groupId, message }) => {
      receiveGroupMessage(groupId, message);

      const name    = message.sender?.name || 'Someone';
      const preview = message.content || '📎 Media';
      triggerNotification({
        chatId: groupId, senderName: name,
        avatar: message.sender?.avatar || null,
        message: preview, count: 1,
      });
      showBrowserNotif(name, preview);
    });

    socket.on('group:deleted', ({ groupId }) => {
      useGroupStore.setState((s) => ({
        groups:      s.groups.filter((g) => g._id !== groupId),
        activeGroup: s.activeGroup?._id === groupId ? null : s.activeGroup,
        groupMessages: s.activeGroup?._id === groupId ? [] : s.groupMessages,
      }));
    });

    // ── Call events ─────────────────────────────────────────────
    socket.on('call:incoming', ({ from, callType, callerName, callerAvatar }) => {
      setIncomingCall({ from, callType, callerName, callerAvatar, to: user._id });
    });

    socket.on('call:accepted', () => {
      setCallStatus('connected');
    });

    socket.on('call:rejected', () => {
      endCall();
    });

    socket.on('call:ended', () => {
      endCall();
    });

    return () => {
      socket.off('message:receive');
      socket.off('message:status');
      socket.off('message:seen');
      socket.off('user:status');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('message:edited');
      socket.off('message:deleted-for-everyone');
      socket.off('conversation:deleted');
      socket.off('group:message:receive');
      socket.off('group:deleted');
      socket.off('call:incoming');
      socket.off('call:accepted');
      socket.off('call:rejected');
      socket.off('call:ended');
    };
  }, [user?._id]);

  const handleNotifClick = async (notif) => {
    if (!notif.chatId) return;
    const found = chats.find((c) => c._id === notif.chatId);
    if (found) setActiveChat(found);
    else if (notif.senderId) await accessChat(notif.senderId);
  };

  return (
    <div className="chat-app">
      <Sidebar />
      {activeGroup ? <GroupChatWindow /> : <ChatWindow />}
      <CallModal />
      <NotificationManager onClickNotif={handleNotifClick} />
    </div>
  );
}

export default function ChatPage() {
  return (
    <ProtectedRoute>
      <ChatApp />
    </ProtectedRoute>
  );
}