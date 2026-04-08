import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Settings, 
  Users, 
  Sparkles, 
  Link as LinkIcon, 
  Copy, 
  RotateCw, 
  Trash2, 
  Plus,
  Webhook
} from 'lucide-react';
import { useTeam } from '../context/TeamContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import Avatar from '../components/ui/Avatar';
import toast from 'react-hot-toast';

export default function TeamSettingsPage() {
  const { activeTeam, addTeam, updateActiveTeam } = useTeam();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('settings');
  const [form, setForm] = useState({ name: '', description: '', slackWebhook: '', timezone: 'Asia/Kolkata' });
  const [newTeamName, setNewTeamName] = useState('');
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeTeam) {
      setForm({
        name: activeTeam.name || '',
        description: activeTeam.description || '',
        slackWebhook: activeTeam.slackWebhook || '',
        timezone: activeTeam.timezone || 'Asia/Kolkata',
      });
    }
  }, [activeTeam]);

  const isAdmin = activeTeam?.admin === user?._id ||
    activeTeam?.members?.find(m => m.user?._id === user?._id)?.role === 'admin';

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/teams/${activeTeam._id}`, form);
      updateActiveTeam(data.team);
      toast.success('Team updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update team');
    } finally { setSaving(false); }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post('/teams', { name: newTeamName.trim() });
      addTeam(data.team);
      toast.success(`Team "${data.team.name}" created!`);
      setNewTeamName('');
      setTab('settings');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create team');
    } finally { setCreating(false); }
  };

  const handleRegenInvite = async () => {
    try {
      const { data } = await api.post(`/teams/${activeTeam._id}/invite`);
      updateActiveTeam({ ...activeTeam, inviteCode: data.inviteCode });
      toast.success('Invite code regenerated!');
    } catch {
      toast.error('Failed to regenerate invite code');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member from the team?')) return;
    try {
      await api.delete(`/teams/${activeTeam._id}/members/${memberId}`);
      const updated = {
        ...activeTeam,
        members: activeTeam.members.filter(m => m.user?._id !== memberId),
      };
      updateActiveTeam(updated);
      toast.success('Member removed');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(activeTeam?.inviteCode || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Invite code copied!');
  };

  const TABS = [
    { key: 'settings', label: 'Settings', icon: Settings },
    { key: 'members',  label: 'Members', icon: Users },
    { key: 'create',   label: 'New team', icon: Sparkles },
  ];

  return (
    <div className="fade-in" style={{ maxWidth: 640 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Team settings</h1>
        <p className="page-sub">{activeTeam?.name || 'No team selected'}</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              padding: '9px 16px', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 13, fontWeight: 500,
              color: tab === t.key ? 'var(--accent2)' : 'var(--text2)',
              borderBottom: `2px solid ${tab === t.key ? 'var(--accent)' : 'transparent'}`,
              marginBottom: -1, transition: 'all .15s',
              display: 'flex', alignItems: 'center', gap: 7,
            }}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Settings tab */}
      {tab === 'settings' && activeTeam && (
        <div>
          {/* Invite code */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <LinkIcon size={16} color="var(--accent2)" /> Invite code
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{
                flex: 1, background: 'var(--bg3)', border: '1px solid var(--border2)',
                borderRadius: 8, padding: '10px 14px', fontFamily: 'var(--mono)',
                fontSize: 18, fontWeight: 700, letterSpacing: '.15em', color: 'var(--accent2)',
                display: 'flex', alignItems: 'center',
              }}>
                {activeTeam.inviteCode}
              </div>
              <button className="btn btn-ghost" onClick={copyInviteCode} style={{ flexShrink: 0 }}>
                {copied ? <><Sparkles size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
              </button>
              {isAdmin && (
                <button className="btn btn-ghost" onClick={handleRegenInvite} style={{ flexShrink: 0, fontSize: 12 }}>
                  <RotateCw size={14} /> Regen
                </button>
              )}
            </div>
            <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>
              Share this code with teammates to invite them
            </p>
          </div>

          {/* Edit form */}
          {isAdmin ? (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Team details</div>
                <div>
                  <label className="label">Team name</label>
                  <input className="input" value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea className="input" placeholder="What does this team work on?"
                    value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    style={{ minHeight: 70 }} />
                </div>
                <div>
                  <label className="label">Timezone</label>
                  <select className="input" value={form.timezone}
                    onChange={e => setForm(p => ({ ...p, timezone: e.target.value }))}>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Webhook size={16} color="var(--accent2)" /> Slack integration
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                    Get notified in Slack when teammates submit standups
                  </div>
                </div>
                <div>
                  <label className="label">Slack webhook URL</label>
                  <input className="input" placeholder="https://hooks.slack.com/services/..."
                    value={form.slackWebhook}
                    onChange={e => setForm(p => ({ ...p, slackWebhook: e.target.value }))} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={saving}
                style={{ alignSelf: 'flex-start', padding: '10px 24px' }}>
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          ) : (
            <div className="card" style={{ color: 'var(--text2)', fontSize: 14 }}>
              Only the team admin can edit settings.
            </div>
          )}
        </div>
      )}

      {/* Members tab */}
      {tab === 'members' && activeTeam && (
        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
            {activeTeam.members?.length || 0} members
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {activeTeam.members?.map(m => {
              const memberUser = m.user;
              if (!memberUser) return null;
              const isSelf = memberUser._id === user?._id;
              const isTeamAdmin = m.role === 'admin';
              return (
                <div key={memberUser._id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 0', borderBottom: '1px solid var(--border)',
                }}>
                  <Avatar name={memberUser.name} avatar={memberUser.avatar} size={36} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>
                      {memberUser.name} {isSelf && <span style={{ fontSize: 11, color: 'var(--text3)' }}>(you)</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>{memberUser.email}</div>
                  </div>
                  {isTeamAdmin && (
                    <span className="badge badge-accent">admin</span>
                  )}
                  {isAdmin && !isSelf && !isTeamAdmin && (
                    <button className="btn btn-danger" onClick={() => handleRemoveMember(memberUser._id)}
                      style={{ padding: '5px 10px', fontSize: 12 }}>
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create new team tab */}
      {tab === 'create' && (
        <div className="card" style={{ maxWidth: 400 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16 }}>Create a new team</div>
          <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="label">Team name</label>
              <input className="input" placeholder="e.g. Frontend Squad"
                value={newTeamName}
                onChange={e => setNewTeamName(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : <><Sparkles size={14} /> Create team</>}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
