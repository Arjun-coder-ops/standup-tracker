const COLORS = [
  '#7c6af7','#3ecf8e','#4f9cf9','#f5a623',
  '#f26c6c','#a78bfa','#34d399','#60a5fa',
];

const getColor = (name = '') => COLORS[name.charCodeAt(0) % COLORS.length];

export default function Avatar({ name = '', avatar, size = 36 }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  if (avatar) return (
    <img src={avatar} alt={name} style={{
      width: size, height: size, borderRadius: '50%',
      objectFit: 'cover', flexShrink: 0,
    }} />
  );
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: getColor(name), flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 600, color: '#fff',
    }}>
      {initials}
    </div>
  );
}
