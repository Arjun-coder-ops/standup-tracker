export default function Spinner({ fullPage, size = 24 }) {
  const el = (
    <div style={{
      width: size, height: size,
      border: `2px solid rgba(124,106,247,0.2)`,
      borderTop: `2px solid #7c6af7`,
      borderRadius: '50%',
      animation: 'spin .7s linear infinite',
    }} />
  );
  if (!fullPage) return el;
  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)',
    }}>
      {el}
    </div>
  );
}
