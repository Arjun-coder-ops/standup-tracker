export default function Empty({ icon: Icon, title, message, action }) {
  return (
    <div className="card fade-in" style={{
      padding: '48px 32px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      background: 'var(--bg2)',
      border: '1px dashed var(--border)',
    }}>
      <div style={{
        width: 64,
        height: 64,
        borderRadius: 16,
        background: 'var(--bg3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        color: 'var(--text3)'
      }}>
        {Icon && <Icon size={32} strokeWidth={1.5} />}
      </div>
      <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>{title}</h3>
      <p style={{ fontSize: 14, color: 'var(--text2)', maxWidth: 300, lineHeight: 1.6, marginBottom: action ? 24 : 0 }}>{message}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
