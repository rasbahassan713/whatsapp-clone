// src/components/ui/Spinner.js
export default function Spinner({ size = 'md', color = '#00a884' }) {
  const sizes = {
    sm: { wh: '16px', border: '2px' },
    md: { wh: '28px', border: '3px' },
    lg: { wh: '40px', border: '4px' },
    xl: { wh: '56px', border: '4px' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div style={{
      width:        s.wh,
      height:       s.wh,
      border:       `${s.border} solid rgba(255,255,255,0.1)`,
      borderTop:    `${s.border} solid ${color}`,
      borderRadius: '50%',
      animation:    'spin 0.75s linear infinite',
      flexShrink:   0,
    }} />
  );
}