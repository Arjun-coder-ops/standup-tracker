import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Rocket, 
  Smile, 
  Meh, 
  Construction, 
  Zap, 
  CheckCircle2, 
  Target, 
  AlertTriangle, 
  Link, 
  Send, 
  Plus, 
  X,
  Users
} from 'lucide-react';
import { useTeam } from '../context/TeamContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import Empty from '../components/ui/Empty';

const MOODS = [
  { key: 'great', label: 'Great', icon: Rocket },
  { key: 'good',  label: 'Good',  icon: Smile },
  { key: 'okay',  label: 'Okay',  icon: Meh },
  { key: 'blocked', label: 'Blocked', icon: Construction },
  { key: 'stressed', label: 'Stressed', icon: Zap },
];

export default function StandupPage() {
  const { activeTeam } = useTeam();
  const navigate = useNavigate();
  const [form, setForm] = useState({ did: '', doing: '', mood: 'good' });
  const [blockers, setBlockers] = useState(['']);
  const [tasks, setTasks] = useState([]);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Check if standup already submitted today
  useEffect(() => {
    if (!activeTeam) { setChecking(false); return; }
    api.get(`/standups/me/${activeTeam._id}`)
      .then(({ data }) => {
        const today = new Date().toISOString().split('T')[0];
        const mine = data.standups.find(s => s.date === today);
        setExisting(mine || null);
        if (mine) {
          setForm({ did: mine.did, doing: mine.doing, mood: mine.mood });
          setBlockers(mine.blockers.length ? mine.blockers : ['']);
          setSelectedTasks(mine.tasks?.map(t => t._id || t) || []);
        }
      })
      .finally(() => setChecking(false));

    api.get(`/tasks/my/${activeTeam._id}`)
      .then(({ data }) => setTasks(data.tasks || []))
      .catch(() => {});
  }, [activeTeam]);

  const addBlocker = () => setBlockers(p => [...p, '']);
  const updateBlocker = (i, val) => setBlockers(p => p.map((b, j) => j === i ? val : b));
  const removeBlocker = (i) => setBlockers(p => p.filter((_, j) => j !== i));

  const toggleTask = (id) => setSelectedTasks(p => p.includes(id) ? p.filter(t => t !== id) : [...p, id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.did.trim() || !form.doing.trim()) {
      toast.error('Yesterday and today fields are required');
      return;
    }
    setLoading(true);
    const payload = {
      teamId: activeTeam._id,
      did: form.did.trim(),
      doing: form.doing.trim(),
      mood: form.mood,
      blockers: blockers.filter(b => b.trim()),
      tasks: selectedTasks,
    };
    try {
      if (existing) {
        await api.put(`/standups/${existing._id}`, payload);
        toast.success('Standup updated!');
      } else {
        await api.post('/standups', payload);
        toast.success('Standup submitted!');
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit standup');
    } finally { setLoading(false); }
  };

  if (!activeTeam) return <Empty icon={Users} title="No team selected" message="Join or create a team first" />;
  if (checking) return <div style={{ padding: 40, color: 'var(--text2)', textAlign: 'center' }}>Loading standup data...</div>;

  return (
    <div className="fade-in" style={{ maxWidth: 680, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 className="page-title">{existing ? 'Edit standup' : 'Daily standup'}</h1>
        <p className="page-sub">
          {now.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata' })} · {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' })} (IST) · {activeTeam.name}
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Mood */}
        <div className="card">
          <label className="label" style={{ marginBottom: 12 }}>How are you feeling?</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {MOODS.map(m => {
              const Icon = m.icon;
              return (
                <button key={m.key} type="button"
                  onClick={() => setForm(p => ({ ...p, mood: m.key }))}
                  style={{
                    padding: '8px 16px', borderRadius: 20, fontSize: 13, fontWeight: 500,
                    border: '1.5px solid transparent',
                    borderColor: form.mood === m.key ? 'var(--accent)' : 'var(--border2)',
                    background: form.mood === m.key ? 'var(--accent-dim)' : 'transparent',
                    color: form.mood === m.key ? 'var(--accent2)' : 'var(--text2)',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                    transition: 'all 0.2s',
                  }}>
                  <Icon size={16} /> {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Yesterday */}
        <div className="card">
          <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={12} color="var(--green)" /> What did you do yesterday?
          </label>
          <textarea className="input" placeholder="Completed the login page, fixed auth bug, reviewed PRs..."
            value={form.did} onChange={e => setForm(p => ({ ...p, did: e.target.value }))}
            style={{ minHeight: 90 }} required />
        </div>

        {/* Today */}
        <div className="card">
          <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Target size={12} color="var(--accent2)" /> What are you doing today?
          </label>
          <textarea className="input" placeholder="Working on the dashboard design, API integration..."
            value={form.doing} onChange={e => setForm(p => ({ ...p, doing: e.target.value }))}
            style={{ minHeight: 90 }} required />
        </div>

        {/* Blockers */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <label className="label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={12} color="var(--red)" /> Any blockers?
            </label>
            <button type="button" className="btn btn-ghost" onClick={addBlocker}
              style={{ padding: '5px 10px', fontSize: 12 }}>
              <Plus size={12} /> Add
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {blockers.map((b, i) => (
              <div key={i} style={{ display: 'flex', gap: 8 }}>
                <input className="input" placeholder={`Blocker ${i + 1} (optional)`}
                  value={b} onChange={e => updateBlocker(i, e.target.value)} />
                {blockers.length > 1 && (
                  <button type="button" onClick={() => removeBlocker(i)}
                    style={{ padding: '0 12px', background: 'var(--red-dim)', border: 'none', borderRadius: 8, color: 'var(--red)', cursor: 'pointer', flexShrink: 0 }}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Link tasks */}
        {tasks.length > 0 && (
          <div className="card">
            <label className="label" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link size={12} /> Link your tasks
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.filter(t => t.status !== 'done').map(t => (
                <label key={t._id} style={{ 
                  display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', 
                  padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)',
                  background: selectedTasks.includes(t._id) ? 'var(--accent-dim)' : 'var(--bg3)',
                  transition: 'all 0.2s',
                }}>
                  <input type="checkbox" checked={selectedTasks.includes(t._id)}
                    onChange={() => toggleTask(t._id)}
                    style={{ accentColor: 'var(--accent)', width: 16, height: 16 }} />
                  <span style={{ fontSize: 13, color: 'var(--text)', flex: 1 }}>{t.title}</span>
                  <span className={`badge badge-${t.priority === 'high' ? 'red' : t.priority === 'medium' ? 'amber' : 'blue'}`}>
                    {t.priority}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}
            style={{ flex: 1, padding: '14px', fontSize: 15 }}>
            {loading ? 'Submitting...' : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Rocket size={18} /> {existing ? 'Update standup' : 'Submit standup'}
              </span>
            )}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')} style={{ padding: '0 24px' }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
