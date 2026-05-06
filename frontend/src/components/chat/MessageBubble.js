

// src/components/chat/MessageBubble.js
'use client';
import { useState }       from 'react';
import { format }         from 'date-fns';
import toast              from 'react-hot-toast';
import ImageLightbox      from './ImageLightbox';
import MessageContextMenu from './MessageContextMenu';
import EditMessageModal   from './EditMessageModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import LocationMessage    from './LocationMessage';
import useChatStore       from '@/store/useChatStore';
import axiosInstance      from '@/lib/axios';
import { getSocket }      from '@/lib/socket';

const API_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

// ── Tick icons ─────────────────────────────────────────────────
// Single grey  = sent (delivered to server, recipient offline)
// Double grey  = delivered (recipient online but not opened)
// Double blue  = seen (recipient opened the chat)
const Ticks = ({ status }) => {
  if (status === 'seen') {
    return (
      <span className="msg-ticks tick-seen" title="Seen">
        <svg viewBox="0 0 16 15" fill="currentColor">
          <path d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666
                   9.88a.32.32 0 0 1-.484.032l-.358-.325a.319.319 0 0
                   0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32
                   1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366
                   0 0 0-.064-.512zm-4.1 0l-.478-.372a.365.365 0 0
                   0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892
                   7.77a.366.366 0 0 0-.516.005l-.423.433a.364.364 0
                   0 0 .006.514l3.255 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365
                   0 0 0-.063-.51z"/>
        </svg>
      </span>
    );
  }
  if (status === 'delivered') {
    return (
      <span className="msg-ticks tick-delivered" title="Delivered">
        <svg viewBox="0 0 16 15" fill="currentColor">
          <path d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666
                   9.88a.32.32 0 0 1-.484.032l-.358-.325a.319.319 0 0
                   0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32
                   1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366
                   0 0 0-.064-.512zm-4.1 0l-.478-.372a.365.365 0 0
                   0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892
                   7.77a.366.366 0 0 0-.516.005l-.423.433a.364.364 0
                   0 0 .006.514l3.255 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365
                   0 0 0-.063-.51z"/>
        </svg>
      </span>
    );
  }
  // Single tick = sent
  return (
    <span className="msg-ticks tick-sent" title="Sent">
      <svg viewBox="0 0 16 15" fill="currentColor">
        <path d="M10.91 3.316l-.478-.372a.365.365 0 0 0-.51.063L4.566
                 9.88a.32.32 0 0 1-.484.032L1.892 7.77a.366.366 0 0
                 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255
                 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365
                 0 0 0-.064-.51z"/>
      </svg>
    </span>
  );
};

export default function MessageBubble({ message: initialMessage, isOwn }) {
  const [message,    setMessage]    = useState(initialMessage);
  const [lightbox,   setLightbox]   = useState(null);
  const [ctxMenu,    setCtxMenu]    = useState(null);
  const [showEdit,   setShowEdit]   = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const { activeChat, editMessageInStore, deleteMessageInStore } = useChatStore();

  const time       = format(new Date(message.createdAt), 'HH:mm');
  const resolveUrl = (url) =>
    url?.startsWith('http') ? url : `${API_URL}${url}`;

  const handleContextMenu = (e) => {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY });
  };

  // ── EDIT ──────────────────────────────────────────────────────
  const handleEdit = async (newContent) => {
    try {
      const { data } = await axiosInstance.put(
        `/message-actions/${message._id}/edit`,
        { content: newContent }
      );
      if (data.success) {
        setMessage((p) => ({
          ...p,
          content:  data.message.content,
          isEdited: true,
          editedAt: data.message.editedAt,
        }));
        editMessageInStore(data.message);
        getSocket().emit('message:edited', {
          chatId: activeChat._id, message: data.message,
        });
        toast.success('Message edited ✅');
        setShowEdit(false);
      }
    } catch (err) {
      if (err.response?.data?.expired) {
        toast.error('Edit window expired (5 minutes).');
      } else {
        toast.error(err.response?.data?.message || 'Edit failed.');
      }
    }
  };

  // ── DELETE FOR ME ─────────────────────────────────────────────
  const handleDeleteForMe = async () => {
    try {
      const { data } = await axiosInstance.put(
        `/message-actions/${message._id}/delete-for-me`
      );
      if (data.success) {
        deleteMessageInStore(message._id, 'me');
        toast.success('Message deleted for you.');
        setShowDelete(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  };

  // ── DELETE FOR EVERYONE ───────────────────────────────────────
  const handleDeleteForEveryone = async () => {
    try {
      const { data } = await axiosInstance.put(
        `/message-actions/${message._id}/delete-for-everyone`
      );
      if (data.success) {
        setMessage((p) => ({ ...p, deletedForEveryone: true, content: '' }));
        deleteMessageInStore(message._id, 'everyone');
        getSocket().emit('message:deleted-for-everyone', {
          chatId: activeChat._id, messageId: message._id,
        });
        toast.success('Message deleted for everyone.');
        setShowDelete(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  };

  // ── Context menu props ────────────────────────────────────────
  const ctxProps = {
    message, isOwn,
    position: ctxMenu,
    onClose:  () => setCtxMenu(null),
    onEdit:   () => { setShowEdit(true);   setCtxMenu(null); },
    onDeleteForMe:       () => { setShowDelete(true); setCtxMenu(null); },
    onDeleteForEveryone: () => { setShowDelete(true); setCtxMenu(null); },
  };

  const deleteProps = {
    message, isOwn,
    onDeleteForMe:       handleDeleteForMe,
    onDeleteForEveryone: handleDeleteForEveryone,
    onClose: () => setShowDelete(false),
  };

  // ── Deleted for everyone ──────────────────────────────────────
  if (message.deletedForEveryone) {
    return (
      <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}>
        <div className="msg-bubble">
          <span className="msg-deleted">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"
                 strokeWidth={2} style={{ width: 14, height: 14 }}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0
                   0 1 5.636 5.636m12.728 12.728L5.636 5.636"/>
            </svg>
            {isOwn ? 'You deleted this message' : 'This message was deleted'}
          </span>
          <div className="msg-meta">
            <span className="msg-time">{time}</span>
          </div>
        </div>
      </div>
    );
  }

  // ── Image ─────────────────────────────────────────────────────
  if (message.messageType === 'image') {
    const imgUrl = resolveUrl(message.fileUrl);
    return (
      <>
        <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}
             onContextMenu={handleContextMenu}>
          <div className="msg-bubble" style={{ padding: '4px' }}>
            <div className="msg-image" style={{ cursor: 'zoom-in' }}
                 onClick={() => setLightbox({
                   url: imgUrl, createdAt: message.createdAt,
                   senderName: message.sender?.name || '',
                 })}>
              <img src={imgUrl} alt="sent image" />
            </div>
            <div className="msg-meta" style={{ padding: '2px 4px 2px 0' }}>
              <span className="msg-time">{time}</span>
              {isOwn && <Ticks status={message.status} />}
            </div>
          </div>
        </div>
        {lightbox && <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} />}
        {ctxMenu   && <MessageContextMenu {...ctxProps} />}
        {showDelete && <DeleteConfirmModal {...deleteProps} />}
      </>
    );
  }

  // ── Video ─────────────────────────────────────────────────────
  if (message.messageType === 'video') {
    const vidUrl = resolveUrl(message.fileUrl);
    return (
      <>
        <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}
             onContextMenu={handleContextMenu}>
          <div className="msg-bubble" style={{ padding: '4px' }}>
            <div style={{
              maxWidth:     280,
              borderRadius: 6,
              overflow:     'hidden',
            }}>
              <video
                src={vidUrl}
                controls
                style={{
                  width:        '100%',
                  maxHeight:    300,
                  display:      'block',
                  background:   '#000',
                  borderRadius: 6,
                }}
              />
            </div>
            <div className="msg-meta" style={{ padding: '2px 4px 2px 0' }}>
              <span className="msg-time">{time}</span>
              {isOwn && <Ticks status={message.status} />}
            </div>
          </div>
        </div>
        {ctxMenu   && <MessageContextMenu {...ctxProps} />}
        {showDelete && <DeleteConfirmModal {...deleteProps} />}
      </>
    );
  }

  // ── Location ──────────────────────────────────────────────────
  if (message.messageType === 'location') {
    return (
      <>
        <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}
             onContextMenu={handleContextMenu}>
          <div className="msg-bubble" style={{ padding: '4px' }}>
            <LocationMessage location={message.location} isOwn={isOwn} />
            <div className="msg-meta" style={{ padding: '2px 4px 2px 0' }}>
              <span className="msg-time">{time}</span>
              {isOwn && <Ticks status={message.status} />}
            </div>
          </div>
        </div>
        {ctxMenu   && <MessageContextMenu {...ctxProps} />}
        {showDelete && <DeleteConfirmModal {...deleteProps} />}
      </>
    );
  }

  // ── File ──────────────────────────────────────────────────────
  if (message.messageType === 'file') {
    const fileUrl = resolveUrl(message.fileUrl);
    return (
      <>
        <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}
             onContextMenu={handleContextMenu}>
          <div className="msg-bubble">
            <a className="msg-file" href={fileUrl}
               target="_blank" rel="noopener noreferrer">
              <div className="msg-file-icon">
                <svg viewBox="0 0 24 24">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0
                           2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/>
                </svg>
              </div>
              <span className="msg-file-name">{message.fileName || 'File'}</span>
            </a>
            <div className="msg-meta">
              <span className="msg-time">{time}</span>
              {isOwn && <Ticks status={message.status} />}
            </div>
          </div>
        </div>
        {ctxMenu   && <MessageContextMenu {...ctxProps} />}
        {showDelete && <DeleteConfirmModal {...deleteProps} />}
      </>
    );
  }

  // ── Text ──────────────────────────────────────────────────────
  return (
    <>
      <div className={`msg-wrapper ${isOwn ? 'out' : 'in'}`}
           onContextMenu={handleContextMenu}>
        <div className="msg-bubble">
          <p className="msg-text">{message.content}</p>
          <div className="msg-meta">
            {message.isEdited && (
              <span className="msg-edited-label">edited</span>
            )}
            <span className="msg-time">{time}</span>
            {isOwn && <Ticks status={message.status} />}
          </div>
        </div>
      </div>

      {ctxMenu    && <MessageContextMenu {...ctxProps} />}
      {showEdit   && <EditMessageModal message={message} onSave={handleEdit}
                       onClose={() => setShowEdit(false)} />}
      {showDelete && <DeleteConfirmModal {...deleteProps} />}
    </>
  );
}