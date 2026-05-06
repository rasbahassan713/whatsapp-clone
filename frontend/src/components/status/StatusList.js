// src/components/status/StatusList.js
'use client';
import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import Avatar         from '@/components/ui/Avatar';
import Spinner        from '@/components/ui/Spinner';
import useAuthStore   from '@/store/useAuthStore';
import useStatusStore from '@/store/useStatusStore';
import CreateStatus   from './CreateStatus';
import StatusViewer   from './StatusViewer';
import '@/styles/status.css';

export default function StatusList() {
  const { user }        = useAuthStore();
  const {
    statuses, myStatuses,
    fetchStatuses, fetchMyStatuses, isLoading,
  } = useStatusStore();

  const [showCreate, setShowCreate] = useState(false);
  const [viewing,    setViewing]    = useState(null);

  useEffect(() => {
    fetchStatuses();
    fetchMyStatuses();
  }, []);

  const others = statuses.filter((s) => s.user._id !== user?._id);

  return (
    <>
      <div className="status-list">

        {/* My status */}
        <div className="status-section">
          <div className="status-section-label">My Status</div>
          <div
            className="status-item"
            onClick={() =>
              myStatuses.length > 0
                ? setViewing({ user, statuses: myStatuses, isMine: true })
                : setShowCreate(true)
            }
          >
            <div className={`status-ring ${myStatuses.length === 0 ? 'add' : ''}`}>
              {myStatuses.length > 0 ? (
                <div className="status-inner">
                  <Avatar src={user?.avatar} name={user?.name || '?'} size="md" />
                </div>
              ) : (
                <Avatar src={user?.avatar} name={user?.name || '?'} size="md" />
              )}
            </div>
            <div className="status-info">
              <div className="status-name">My Status</div>
              <div className="status-time">
                {myStatuses.length > 0
                  ? `${myStatuses.length} update${myStatuses.length > 1 ? 's' : ''} · Tap to view`
                  : 'Tap to add status update'}
              </div>
            </div>
            <button
              className="icon-btn"
              style={{ color: 'var(--accent)' }}
              onClick={(e) => { e.stopPropagation(); setShowCreate(true); }}
              title="Add status"
            >
              <svg fill="none" viewBox="0 0 24 24"
                   stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Others */}
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
            <Spinner size="sm" />
          </div>
        ) : others.length > 0 ? (
          <div className="status-section">
            <div className="status-section-label">Recent Updates</div>
            {others.map((us) => (
              <div
                key={us.user._id}
                className="status-item"
                onClick={() => setViewing({ ...us, isMine: false })}
              >
                <div className="status-ring">
                  <div className="status-inner">
                    <Avatar src={us.user.avatar} name={us.user.name} size="md" />
                  </div>
                </div>
                <div className="status-info">
                  <div className="status-name">{us.user.name}</div>
                  <div className="status-time">
                    {formatDistanceToNow(
                      new Date(us.statuses[0].createdAt), { addSuffix: true }
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            padding: '24px 16px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '0.875rem',
          }}>
            No status updates yet
          </div>
        )}
      </div>

      {showCreate && <CreateStatus onClose={() => setShowCreate(false)} />}
      {viewing    && (
        <StatusViewer
          userStatuses={viewing}
          onClose={() => { setViewing(null); fetchStatuses(); fetchMyStatuses(); }}
        />
      )}
    </>
  );
}