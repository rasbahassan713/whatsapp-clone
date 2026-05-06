// src/components/group/GroupHeader.js
'use client';
import Avatar        from '@/components/ui/Avatar';
import useGroupStore from '@/store/useGroupStore';
import useAuthStore  from '@/store/useAuthStore';
import { getSocket } from '@/lib/socket';
import useCallStore  from '@/store/useCallStore';

export default function GroupHeader({ group, onInfo, onBack }) {
  const { user: me }  = useAuthStore();
  const { setActiveCall, setCallStatus } = useCallStore();

  if (!group) return null;

  const membersText = `${group.members?.length || 0} members`;

  return (
    <div className="chat-header">
      <div className="chat-header-left" onClick={onInfo} style={{ cursor: 'pointer' }}>
        <Avatar src={group.avatar} name={group.name} size="md" />
        <div className="chat-header-info">
          <div className="chat-header-name">{group.name}</div>
          <div className="chat-header-status">{membersText}</div>
        </div>
      </div>

      <div className="chat-header-icons">
        <button className="icon-btn" onClick={onInfo} title="Group info">
          <svg fill="none" viewBox="0 0 24 24"
               stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10"/>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M12 16v-4m0-4h.01"/>
          </svg>
        </button>
      </div>
    </div>
  );
}