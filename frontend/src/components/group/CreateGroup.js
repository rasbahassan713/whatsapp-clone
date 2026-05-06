
// new
// src/components/group/CreateGroup.js
'use client';
import { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import Avatar from '@/components/ui/Avatar';
import Spinner from '@/components/ui/Spinner';
import useAuthStore from '@/store/useAuthStore';
import useChatStore from '@/store/useChatStore';
import useGroupStore from '@/store/useGroupStore';
import '@/styles/group.css';

export default function CreateGroup({ onClose, onCreated }) {
  const { user } = useAuthStore();
  const { users, fetchUsers } = useChatStore();
  const { createGroup } = useGroupStore();

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPrev, setAvatarPrev] = useState(null);
  const [saving, setSaving] = useState(false);

  const fileRef = useRef(null);

  useEffect(() => { fetchUsers(); }, []);

  const toggleMember = (uid) => {
    setSelected((p) => p.includes(uid) ? p.filter((id) => id !== uid) : [...p, uid]);
  };

  const onAvatarPick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setAvatarFile(f);
    const r = new FileReader();
    r.onload = (ev) => setAvatarPrev(ev.target.result);
    r.readAsDataURL(f);
    e.target.value = '';
  };

  const handleCreate = async () => {
    if (!name.trim()) { toast.error('Group name required.'); return; }
    if (!selected.length) { toast.error('Add at least 1 member.'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('description', desc);
      selected.forEach((id) => fd.append('members', id));
      if (avatarFile) fd.append('avatar', avatarFile);
      const group = await createGroup(fd);
      toast.success('Group created! 🎉');
      onCreated?.(group);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = users.filter(
    (u) => u._id !== user?._id &&
      (u.name.toLowerCase().includes(search.toLowerCase()) ||
       u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const selectedUsers = users.filter((u) => selected.includes(u._id));

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="create-group-modal">
        <div className="create-group-header">
          <button className="icon-btn" onClick={onClose}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h3>New Group</h3>
        </div>

        <div className="create-group-body">
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:14, gap:6 }}>
            <div className="group-avatar-circle" onClick={() => fileRef.current?.click()}>
              {avatarPrev
                ? <img src={avatarPrev} alt="group avatar" />
                : <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0 1.664-.89l.812-1.22A2 2 0 0 1
                         10.07 4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2 2 0 0 0 18.07 7H19a2
                         2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" />
                    <circle cx="12" cy="13" r="3" />
                  </svg>
              }
            </div>
            <span style={{ fontSize:'0.73rem', color:'var(--text-secondary)' }}>Group photo (optional)</span>
          </div>

          <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={onAvatarPick} />
          <input className="group-input" placeholder="Group name *" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
          <input className="group-input" placeholder="Description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={200} />

          {selectedUsers.length > 0 && (
            <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:10 }}>
              {selectedUsers.map((u) => (
                <div key={u._id} className="member-chip">
                  <Avatar src={u.avatar} name={u.name} size="xs" />
                  {u.name.split(' ')[0]}
                  <button onClick={() => toggleMember(u._id)}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize:'0.72rem', color:'var(--accent)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:8 }}>
            Add Members ({selected.length} selected)
          </div>

          <input className="group-input" placeholder="Search people..." value={search} onChange={(e) => setSearch(e.target.value)} />

          {filtered.map((u) => (
            <div key={u._id} className={`group-member-item ${selected.includes(u._id) ? 'selected' : ''}`} onClick={() => toggleMember(u._id)}>
              <Avatar src={u.avatar} name={u.name} size="sm" />
              <span style={{ flex:1, fontSize:'0.875rem', color:'var(--text-primary)', fontWeight:500 }}>{u.name}</span>
              <div className={`group-check ${selected.includes(u._id) ? 'checked' : ''}`}>
                {selected.includes(u._id) && (
                  <svg viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="create-group-footer">
          <button
            onClick={handleCreate}
            disabled={saving || !name.trim() || !selected.length}
            style={{
              width:'100%', padding:11,
              background: name.trim() && selected.length ? 'var(--accent)' : 'var(--bg-panel)',
              color: name.trim() && selected.length ? '#fff' : 'var(--text-secondary)',
              borderRadius:10, border:'none', fontWeight:600,
              fontSize:'0.9rem', cursor: name.trim() && selected.length ? 'pointer' : 'not-allowed',
              display:'flex', alignItems:'center', justifyContent:'center',
              gap:6, fontFamily:'inherit', transition:'all 0.2s',
            }}
          >
            {saving ? <><Spinner size="sm" color="#fff" /> Creating...</> : `✓ Create Group (${selected.length + 1} people)`}
          </button>
        </div>
      </div>
    </div>
  );
}