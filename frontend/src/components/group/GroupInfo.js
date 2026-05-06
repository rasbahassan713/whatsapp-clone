// src/components/group/GroupInfo.js
'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Avatar from '@/components/ui/Avatar';
import Spinner from '@/components/ui/Spinner';
import useGroupStore from '@/store/useGroupStore';
import useAuthStore from '@/store/useAuthStore';
import useChatStore from '@/store/useChatStore';

export default function GroupInfo({ group, onClose }) {
  const { updateGroup, deleteGroup, addMember, removeMember } = useGroupStore();
  const { user: me } = useAuthStore();
  const { users, fetchUsers } = useChatStore();

  const [saving, setSaving] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  const isAdmin =
    group.admin?._id === me?._id || group.admin === me?._id;

  const memberIds = group.members?.map((m) => m._id) || [];

  const availableUsers = users.filter(
    (u) =>
      !memberIds.includes(u._id) &&
      u._id !== me?._id &&
      (u.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  const handleDeleteGroup = async () => {
    if (!confirm('Delete this group for everyone?')) return;
    setSaving(true);
    const ok = await deleteGroup(group._id);
    if (ok) {
      toast.success('Group deleted.');
      onClose();
    } else {
      toast.error('Failed to delete group.');
    }
    setSaving(false);
  };

  const handleAddMember = async (userId) => {
    try {
      await addMember(group._id, userId);
      toast.success('Member added!');
      setShowAddMember(false);
      setMemberSearch('');
    } catch {
      toast.error('Failed to add member.');
    }
  };

  const handleRemoveMember = async (member) => {
    if (!confirm(`Remove ${member.name} from group?`)) return;
    const ok = await removeMember(group._id, member._id);
    if (ok) toast.success(`${member.name} removed.`);
    else toast.error('Failed to remove member.');
  };

  return (
    <div
      className="group-info-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="group-info-modal">
        <div className="group-info-header">
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h3>Group Info</h3>
        </div>

        <div className="group-info-cover">
          <Avatar src={group.avatar} name={group.name} size="xl" />
        </div>

        <div className="group-info-body">
          <div className="group-info-section">
            <div className="group-info-label">Group Name</div>
            <div className="group-info-value">{group.name}</div>
          </div>

          {group.description && (
            <div className="group-info-section">
              <div className="group-info-label">Description</div>
              <div className="group-info-value">{group.description}</div>
            </div>
          )}

          <div className="group-info-section" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div className="group-info-label">{group.members?.length || 0} Members</div>
            {isAdmin && (
              <button
                className="icon-btn"
                style={{ color: 'var(--accent)' }}
                title="Add member"
                onClick={() => { setShowAddMember((p) => !p); fetchUsers(); }}
              >
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </button>
            )}
          </div>

          {showAddMember && isAdmin && (
            <div className="group-info-section">
              <input
                style={{
                  width:'100%', background:'var(--bg-panel)',
                  border:'1.5px solid var(--border)', borderRadius:10,
                  padding:'8px 12px', color:'var(--text-primary)',
                  fontSize:'0.875rem', fontFamily:'inherit',
                  marginBottom:8, boxSizing:'border-box',
                }}
                placeholder="Search users to add..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                autoFocus
              />
              {availableUsers.length === 0 ? (
                <div style={{ color:'var(--text-secondary)', fontSize:'0.8rem', textAlign:'center', padding:'8px 0' }}>
                  No users found
                </div>
              ) : (
                availableUsers.slice(0, 5).map((u) => (
                  <div key={u._id} className="group-member-row" style={{ cursor:'pointer' }} onClick={() => handleAddMember(u._id)}>
                    <Avatar src={u.avatar} name={u.name} size="sm" />
                    <div className="group-member-info">
                      <div className="group-member-name">{u.name}</div>
                      <div className="group-member-sub">{u.about || u.email}</div>
                    </div>
                    <span style={{ fontSize:'0.75rem', color:'var(--accent)', fontWeight:600 }}>Add</span>
                  </div>
                ))
              )}
            </div>
          )}

          {group.members?.map((m) => (
            <div key={m._id} className="group-member-row">
              <Avatar src={m.avatar} name={m.name} size="sm" online={m.isOnline} />
              <div className="group-member-info">
                <div className="group-member-name">{m.name}</div>
                <div className="group-member-sub">{m.about || m.email}</div>
              </div>
              {(group.admin?._id === m._id || group.admin === m._id) && (
                <span className="admin-chip">Admin</span>
              )}
              {isAdmin && m._id !== me?._id && (
                <button
                  className="icon-btn"
                  style={{ color:'var(--danger)', marginLeft:4 }}
                  title={`Remove ${m.name}`}
                  onClick={() => handleRemoveMember(m)}
                >
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}

          {isAdmin && (
            <div className="group-info-section" style={{ marginTop:16 }}>
              <button
                onClick={handleDeleteGroup}
                disabled={saving}
                style={{
                  width:'100%', padding:'10px',
                  background:'rgba(241,92,109,0.1)',
                  color:'var(--danger)',
                  border:'1px solid rgba(241,92,109,0.3)',
                  borderRadius:10, fontWeight:600,
                  fontSize:'0.875rem', cursor:'pointer',
                  fontFamily:'inherit', display:'flex',
                  alignItems:'center', justifyContent:'center', gap:6,
                }}
              >
                {saving ? <Spinner size="sm" color="var(--danger)" /> : '🗑️ Delete Group'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}