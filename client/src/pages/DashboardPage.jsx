import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Rocket, 
  Smile, 
  Meh, 
  Construction, 
  Zap, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ClipboardCheck, 
  Inbox,
  Clock3
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTeam } from '../context/TeamContext';
import api from '../utils/api';
import { connectSocket } from '../utils/socket';
import Avatar from '../components/ui/Avatar';
import Empty from '../components/ui/Empty';
import Spinner from '../components/ui/Spinner';
import toast from 'react-hot-toast';

const MOOD_MAP = { 
  great: Rocket, 
  good: Smile, 
  okay: Meh, 
  blocked: Construction, 
  stressed: Zap 
};

const MOOD_COLOR = { 
  great: 'var(--green)', 
  good: 'var(--accent2)', 
  okay: 'var(--amber)', 
  blocked: 'var(--red)', 
  stressed: 'var(--red)' 
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { activeTeam } = useTeam();
  const navigate = useNavigate();
  const [standups, setStandups] = useState([]);
  const [missing, setMissing] = useState([]);
  const [loading, setLoading] = useState(false);
  const [myStandup, setMyStandup] = useState(null);

  const fetchToday = useCallback(async () => {
    if (!activeTeam) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/standups/today/${activeTeam._id}`);
      setStandups(data.standups);
      setMissing(data.missing || []);
      const mine = data.standups.find(s => s.user._id === user?._id);
      setMyStandup(mine || null);
    } catch {
      toast.error('Failed to load standups');
    } finally { setLoading(false); }
  }, [activeTeam, user]);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  // Real-time socket
  useEffect(() => {
    if (!activeTeam) return;
    const socket = connectSocket();
    socket.emit('join-team', activeTeam._id);
    socket.on('standup-submitted', ({ standup, userName }) => {
      setStandups(prev => {
        const exists = prev.find(s => s._id === standup._id);
        if (exists) return prev.map(s => s._id === standup._id ? standup : s);
        return [standup, ...prev];
      });
      setMissing(prev => prev.filter(m => m._id !== standup.user._id));
      if (standup.user._id !== user?._id)
        toast.success(`${userName} submitted their standup!`);
    });
    return () => {
      socket.off('standup-submitted');
      socket.emit('leave-team', activeTeam._id);
    };
  }, [activeTeam]);

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' });

  if (!activeTeam) return (
    <Empty icon={Inbox} title="No team yet"
      message="Create or join a team to see standups"
      action={<button className="btn btn-primary" onClick={() => navigate('/team/settings')}>Create team</button>} />
  );

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">{today} · {activeTeam.name}</p>
        </div>
        {!myStandup && (
          <button className="btn btn-primary" onClick={() => navigate('/standup')}>
            <ClipboardCheck size={18} /> Submit standup
          </button>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Submitted today', value: standups.length, color: 'var(--green)', icon: CheckCircle2 },
          { label: 'Yet to submit', value: missing.length, color: 'var(--amber)', icon: Clock },
          { label: 'Blockers reported', value: standups.reduce((a, s) => a + s.blockers.length, 0), color: 'var(--red)', icon: AlertTriangle },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
              <Icon size={24} />
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* My standup banner */}
      {myStandup && (
        <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(62,207,142,0.2)', borderRadius: 10, padding: '12px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle2 size={18} color="var(--green)" />
          <span style={{ fontSize: 14, color: 'var(--green)', fontWeight: 500 }}>You've submitted your standup for today!</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20 }}>
        {/* Standup feed */}
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 12 }}>
            Team standups — today
          </div>
          {loading ? <Spinner /> : standups.length === 0 ? (
            <Empty icon={Inbox} title="No standups yet" message="Be the first to submit!" />
          ) : (
            standups.map(s => {
              const MoodIcon = MOOD_MAP[s.mood] || Smile;
              return (
                <div key={s._id} className="card" style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <Avatar name={s.user.name} avatar={s.user.avatar} size={36} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{s.user.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                        {new Date(s.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div style={{ color: MOOD_COLOR[s.mood] || 'var(--text2)' }}>
                      <MoodIcon size={20} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: s.blockers.length ? 10 : 0 }}>
                    <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 5 }}>Yesterday</div>
                      <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.5 }}>{s.did}</div>
                    </div>
                    <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 5 }}>Today</div>
                      <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.5 }}>{s.doing}</div>
                    </div>
                  </div>

                  {s.blockers.length > 0 && (
                    <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(242,108,108,0.1)', borderRadius: 8, padding: '10px 12px', marginTop: 8 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--red)', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <AlertTriangle size={12} /> Blockers
                      </div>
                      {s.blockers.map((b, i) => (
                        <div key={i} style={{ fontSize: 13, color: 'var(--text)', marginBottom: 2 }}>· {b}</div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Missing sidebar */}
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 12 }}>
            Haven't submitted
          </div>
          <div className="card" style={{ padding: 14 }}>
            {missing.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 13, color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <CheckCircle2 size={16} /> Everyone submitted!
              </div>
            ) : missing.map(m => (
              <div key={m._id || m} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <Avatar name={m.name || '?'} avatar={m.avatar} size={28} />
                <span style={{ fontSize: 13, color: 'var(--text2)' }}>{m.name || 'Member'}</span>
                <span className="badge badge-amber" style={{ marginLeft: 'auto' }}>
                  <Clock3 size={10} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
