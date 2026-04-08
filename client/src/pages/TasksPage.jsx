import { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Filter, 
  CheckCircle2, 
  Circle, 
  Clock, 
  Trash2, 
  Calendar, 
  ArrowRight,
  MoreVertical,
  Users,
  Search,
  Inbox,
  X
} from 'lucide-react';
import { useTeam } from '../context/TeamContext';
import { useAuth } from '../context/AuthContext';
import { connectSocket } from '../utils/socket';
import api from '../utils/api';
import Avatar from '../components/ui/Avatar';
import Empty from '../components/ui/Empty';
import Spinner from '../components/ui/Spinner';
import toast from 'react-hot-toast';

const COLS = [
  { key: 'todo',       label: 'To Do',      color: 'var(--text3)', icon: Circle },
  { key: 'inprogress', label: 'In Progress', color: 'var(--amber)', icon: Clock },
  { key: 'done',       label: 'Done',        color: 'var(--green)', icon: CheckCircle2 },
];

const PRIORITY_COLOR = { high: 'badge-red', medium: 'badge-amber', low: 'badge-blue' };

export default function TasksPage() {
  const { activeTeam } = useTeam();
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ title: '', description: '', assignee: '', priority: 'medium', sprint: 'Sprint 1', dueDate: '' });
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!activeTeam) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/tasks/team/${activeTeam._id}`);
      setTasks(data.tasks);
    } finally { setLoading(false); }
  }, [activeTeam]);

  useEffect(() => {
    fetchTasks();
    if (activeTeam) {
      api.get(`/teams/${activeTeam._id}`)
        .then(({ data }) => setMembers(data.team.members.map(m => m.user) || []))
        .catch(() => {});
    }
  }, [fetchTasks]);

  // Real-time task updates
  useEffect(() => {
    if (!activeTeam) return;
    const socket = connectSocket();
    socket.emit('join-team', activeTeam._id);
    socket.on('task-created', ({ task }) => setTasks(p => [task, ...p]));
    socket.on('task-updated', ({ task }) => setTasks(p => p.map(t => t._id === task._id ? task : t)));
    socket.on('task-deleted', ({ taskId }) => setTasks(p => p.filter(t => t._id !== taskId)));
    return () => {
      socket.off('task-created'); socket.off('task-updated'); socket.off('task-deleted');
    };
  }, [activeTeam]);

  const openCreate = () => {
    setEditTask(null);
    setForm({ title: '', description: '', assignee: '', priority: 'medium', sprint: 'Sprint 1', dueDate: '' });
    setShowForm(true);
  };

  const openEdit = (task) => {
    setEditTask(task);
    setForm({
      title: task.title, description: task.description || '',
      assignee: task.assignee?._id || '', priority: task.priority,
      sprint: task.sprint, dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    try {
      if (editTask) {
        await api.put(`/tasks/${editTask._id}`, { ...form, teamId: activeTeam._id });
        toast.success('Task updated');
      } else {
        await api.post('/tasks', { ...form, teamId: activeTeam._id });
        toast.success('Task created');
      }
      setShowForm(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save task');
    } finally { setSaving(false); }
  };

  const handleStatusChange = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}/status`, { status });
    } catch { toast.error('Failed to update status'); }
  };

  const handleDelete = async (task) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      toast.success('Task deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    }
  };

  const filtered = filter === 'mine' ? tasks.filter(t => t.assignee?._id === user?._id) : tasks;

  if (!activeTeam) return <Empty icon={Users} title="No team selected" />;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-sub">{activeTeam.name} · {tasks.length} total</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', background: 'var(--bg2)', padding: 4, borderRadius: 10, border: '1px solid var(--border)' }}>
            <button className={`btn ${filter === 'all' ? 'btn-primary' : ''}`} onClick={() => setFilter('all')} style={{ padding: '6px 12px', fontSize: 13, background: filter === 'all' ? 'var(--accent)' : 'transparent', color: filter === 'all' ? '#fff' : 'var(--text2)', border: 'none' }}>All</button>
            <button className={`btn ${filter === 'mine' ? 'btn-primary' : ''}`} onClick={() => setFilter('mine')} style={{ padding: '6px 12px', fontSize: 13, background: filter === 'mine' ? 'var(--accent)' : 'transparent', color: filter === 'mine' ? '#fff' : 'var(--text2)', border: 'none' }}>Mine</button>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={18} strokeWidth={2.5} /> New task
          </button>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, alignItems: 'start' }}>
          {COLS.map(col => {
            const colTasks = filtered.filter(t => t.status === col.key);
            const ColIcon = col.icon;
            return (
              <div key={col.key}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '0 4px' }}>
                  <ColIcon size={16} color={col.color} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{col.label}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: 'var(--text3)', background: 'var(--bg3)', padding: '2px 8px', borderRadius: 20 }}>{colTasks.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {colTasks.map(task => (
                    <div key={task._id} className="card" style={{ padding: 16, cursor: 'pointer', border: '1px solid var(--border)', transition: 'transform 0.15s' }} onClick={() => openEdit(task)}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 8, lineHeight: 1.4 }}>{task.title}</div>
                      {task.description && (
                        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 12, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{task.description}</div>
                      )}
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                        <span className={`badge ${PRIORITY_COLOR[task.priority]}`}>{task.priority}</span>
                        {task.dueDate && (
                          <span style={{ fontSize: 11, color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Calendar size={12} /> {new Date(task.dueDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
                        <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                          {COLS.filter(c => c.key !== col.key).map(c => {
                            const TargetIcon = c.icon;
                            return (
                              <button key={c.key} onClick={() => handleStatusChange(task, c.key)}
                                title={`Move to ${c.label}`}
                                style={{ padding: '6px', background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 8, color: 'var(--text3)', cursor: 'pointer', transition: 'all 0.2s' }}>
                                <ArrowRight size={14} />
                              </button>
                            );
                          })}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {task.createdBy?._id === user?._id && (
                            <button onClick={(e) => { e.stopPropagation(); handleDelete(task); }}
                              style={{ padding: '6px', background: 'transparent', border: 'none', color: 'var(--text3)', cursor: 'pointer', transition: 'color 0.2s' }}
                              onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                              onMouseLeave={e => e.currentTarget.style.color = 'var(--text3)'}>
                              <Trash2 size={14} />
                            </button>
                          )}
                          {task.assignee && (
                            <Avatar name={task.assignee.name} avatar={task.assignee.avatar} size={24} />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <div style={{ padding: '32px 20px', textAlign: 'center', fontSize: 13, color: 'var(--text3)', background: 'var(--bg2)', border: '1px dashed var(--border)', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <Inbox size={24} strokeWidth={1.2} />
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task form modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 24 }}>
          <div className="card fade-in" style={{ width: '100%', maxWidth: 480, padding: 28, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>{editTask ? 'Edit task' : 'Create new task'}</h3>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label className="label">Title</label>
                <input className="input" placeholder="What needs to be done?" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input" placeholder="Add more context..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} style={{ minHeight: 80 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label className="label">Priority</label>
                  <select className="input" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="label">Sprint</label>
                  <input className="input" placeholder="Sprint name" value={form.sprint} onChange={e => setForm(p => ({ ...p, sprint: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label className="label">Assignee</label>
                  <select className="input" value={form.assignee} onChange={e => setForm(p => ({ ...p, assignee: e.target.value }))}>
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Due date</label>
                  <input className="input" type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 1, padding: '12px' }}>
                  {saving ? 'Saving...' : editTask ? 'Update task' : 'Create task'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} style={{ padding: '0 20px' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
