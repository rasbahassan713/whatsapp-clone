// // src/components/chat/LocationMessage.js
// 'use client';
// import { useState } from 'react';

// export default function LocationMessage({ location, isOwn }) {
//   const [showMap, setShowMap] = useState(false);

//   if (!location?.lat || !location?.lng) return null;

//   const mapsUrl = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
//   const staticMapUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${location.lat},${location.lng}&zoom=15&size=280x160&markers=${location.lat},${location.lng}`;

//   // Use OpenStreetMap as fallback (no API key needed)
//   const osmUrl = `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}&zoom=15`;
//   const osmTile = `https://staticmap.openstreetmap.de/staticmap.php?center=${location.lat},${location.lng}&zoom=15&size=280x150&markers=${location.lat},${location.lng},red`;

//   return (
//     <div
//       style={{
//         borderRadius:    8,
//         overflow:        'hidden',
//         cursor:          'pointer',
//         maxWidth:        280,
//         border:          '1px solid rgba(255,255,255,0.1)',
//       }}
//       onClick={() => window.open(osmUrl, '_blank')}
//     >
//       {/* Map thumbnail */}
//       <div style={{
//         width:      280,
//         height:     150,
//         background: 'var(--bg-panel)',
//         display:    'flex',
//         alignItems: 'center',
//         justifyContent: 'center',
//         position:   'relative',
//         overflow:   'hidden',
//       }}>
//         {/* Simple map visual */}
//         <div style={{
//           width:           '100%',
//           height:          '100%',
//           background:      'linear-gradient(135deg, #1a3a2a, #0d2b1e)',
//           display:         'flex',
//           flexDirection:   'column',
//           alignItems:      'center',
//           justifyContent:  'center',
//           gap:             8,
//         }}>
//           <svg
//             style={{ width: 40, height: 40, color: 'var(--danger)' }}
//             fill="currentColor"
//             viewBox="0 0 24 24"
//           >
//             <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75
//                      7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5
//                      2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
//           </svg>
//           <span style={{
//             fontSize: '0.75rem',
//             color:    'rgba(255,255,255,0.7)',
//             textAlign: 'center',
//             padding:  '0 12px',
//           }}>
//             {location.address || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`}
//           </span>
//         </div>
//       </div>

//       {/* Open in maps button */}
//       <div style={{
//         background: isOwn ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.05)',
//         padding:    '8px 12px',
//         display:    'flex',
//         alignItems: 'center',
//         gap:        8,
//         fontSize:   '0.8rem',
//         color:      'var(--accent)',
//         fontWeight: 500,
//       }}>
//         <svg style={{ width: 14, height: 14 }} fill="currentColor" viewBox="0 0 24 24">
//           <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
//         </svg>
//         Open in Maps
//         <svg style={{ width: 12, height: 12, marginLeft: 'auto' }}
//              fill="none" viewBox="0 0 24 24"
//              stroke="currentColor" strokeWidth={2}>
//           <path strokeLinecap="round" strokeLinejoin="round"
//             d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0
//                0 0 2-2v-4M14 4h6m0 0v6m0-6L10 14"/>
//         </svg>
//       </div>
//     </div>
//   );
// }































// 5 may new code
// src/components/chat/LocationMessage.js
'use client';
import { useEffect, useRef } from 'react';

export default function LocationMessage({ location, isOwn }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!location?.lat || !location?.lng) return;
    if (typeof window === 'undefined') return;
    if (mapInstanceRef.current) return;

    import('leaflet').then((L) => {
      if (mapInstanceRef.current) return;

      // Fix leaflet icon issue in Next.js
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(mapRef.current, {
        center: [location.lat, location.lng],
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      L.marker([location.lat, location.lng]).addTo(map);

      mapInstanceRef.current = map;
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [location?.lat, location?.lng]);

  if (!location?.lat || !location?.lng) return null;

  const osmUrl = `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}&zoom=15`;

  return (
    <div style={{
      borderRadius: 10,
      overflow: 'hidden',
      maxWidth: 280,
      border: '1px solid rgba(255,255,255,0.1)',
      cursor: 'pointer',
    }}>
      {/* Leaflet map */}
      <div
        ref={mapRef}
        style={{ width: 280, height: 160 }}
        onClick={() => window.open(osmUrl, '_blank')}
      />

      {/* Address + open button */}
      <div
        style={{
          background: isOwn ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.07)',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.8rem',
          color: 'var(--accent)',
          fontWeight: 500,
        }}
        onClick={() => window.open(osmUrl, '_blank')}
      >
        <svg style={{ width: 14, height: 14, flexShrink: 0 }} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>
        <span style={{
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontSize: '0.75rem',
          color: 'var(--text-secondary)',
        }}>
          {location.address || `${Number(location.lat).toFixed(4)}, ${Number(location.lng).toFixed(4)}`}
        </span>
        <svg style={{ width: 12, height: 12, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M14 4h6m0 0v6m0-6L10 14"/>
        </svg>
      </div>
    </div>
  );
}
