// src/components/ui/Avatar.js
'use client';

const API_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

const COLORS = [
  '#1c6b48','#2563eb','#7c3aed','#db2777',
  '#ea580c','#ca8a04','#0891b2','#475569',
];

const SIZES = {
  xs: { box: 28,  font: 11, dot: 8  },
  sm: { box: 36,  font: 13, dot: 10 },
  md: { box: 44,  font: 16, dot: 12 },
  lg: { box: 56,  font: 20, dot: 14 },
  xl: { box: 80,  font: 28, dot: 16 },
};

export default function Avatar({
  src,
  name = '?',
  size = 'md',
  online = false,
  style: extraStyle = {},
}) {
  const s   = SIZES[size] || SIZES.md;
  const bg  = COLORS[name.charCodeAt(0) % COLORS.length];

  // Backend stores avatar as /uploads/filename.jpg
  // We prefix with server URL to make it absolute
  const url = src
    ? src.startsWith('http') ? src : `${API_URL}${src}`
    : null;

  return (
    <div style={{ position: 'relative', flexShrink: 0, ...extraStyle }}>
      <div style={{
        width:          s.box,
        height:         s.box,
        borderRadius:   '50%',
        overflow:       'hidden',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        background:     url ? '#2a3942' : bg,
        color:          '#fff',
        fontWeight:     600,
        fontSize:       s.font,
        userSelect:     'none',
        flexShrink:     0,
      }}>
        {url ? (
          <img
            src={url}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.parentNode.style.background = bg;
              e.target.parentNode.textContent =
                name.charAt(0).toUpperCase();
            }}
          />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>

      {/* Green dot — online status */}
      {online && (
        <span style={{
          position:     'absolute',
          bottom:       0,
          right:        0,
          width:        s.dot,
          height:       s.dot,
          background:   'var(--accent)',
          borderRadius: '50%',
          border:       '2px solid var(--bg-primary)',
        }} />
      )}
    </div>
  );
}