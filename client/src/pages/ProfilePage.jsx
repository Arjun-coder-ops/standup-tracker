import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bell, Lock } from 'lucide-react';
import api from '../utils/api';
import Avatar from '../components/ui/Avatar';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    avatar: user?.avatar || '',
    notifyEmail: user?.notifyEmail ?? true,
    reminderTime: user?.reminderTime || '09:00',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally { setSaving(false); }
  };

  const handlePwChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setSavingPw(true);
    try {
      await api.put('/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally { setSavingPw(false); }
  };

  return (
    <div className="fade-in" style={{ maxWidth: 560 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 className="page-title">Profile</h1>
        <p className="page-sub">Manage your account settings</p>
      </div>

      {/* Profile form */}
      <form onSubmit={handleSave}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
            <Avatar name={form.name} avatar={form.avatar} size={56} />
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>{user?.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>{user?.email}</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="label">Display name</label>
              <input className="input" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="label">Avatar URL</label>
              <input className="input" placeholder="https://example.com/avatar.jpg"
                value={form.avatar}
                onChange={e => setForm(p => ({ ...p, avatar: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={16} color="var(--accent2)" /> Notifications
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
              <div>
                <div style={{ fontSize: 14, color: 'var(--text)' }}>Email reminders</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>Get reminded if you haven't submitted</div>
              </div>
              <div style={{ position: 'relative', width: 40, height: 22 }}>
                <input type="checkbox" checked={form.notifyEmail}
                  onChange={e => setForm(p => ({ ...p, notifyEmail: e.target.checked }))}
                  style={{ opacity: 0, width: 0, height: 0 }} />
                <div onClick={() => setForm(p => ({ ...p, notifyEmail: !p.notifyEmail }))}
                  style={{
                    position: 'absolute', inset: 0, borderRadius: 11, cursor: 'pointer',
                    background: form.notifyEmail ? 'var(--accent)' : 'var(--border2)',
                    transition: 'background .2s',
                  }}>
                  <div style={{
                    position: 'absolute', top: 3, left: form.notifyEmail ? 20 : 3,
                    width: 16, height: 16, borderRadius: '50%', background: '#fff',
                    transition: 'left .2s',
                  }} />
                </div>
              </div>
            </label>
            {form.notifyEmail && (
              <div>
                <label className="label">Reminder time</label>
                <input className="input" type="time" value={form.reminderTime}
                  onChange={e => setForm(p => ({ ...p, reminderTime: e.target.value }))}
                  style={{ maxWidth: 160 }} />
              </div>
            )}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}
          style={{ padding: '10px 24px' }}>
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>

      {/* Change password */}
      <div style={{ marginTop: 24 }}>
        <form onSubmit={handlePwChange}>
          <div className="card">
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={16} color="var(--accent2)" /> Change password
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="label">Current password</label>
                <input className="input" type="password" placeholder="••••••••"
                  value={pwForm.currentPassword}
                  onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required />
              </div>
              <div>
                <label className="label">New password</label>
                <input className="input" type="password" placeholder="Min 6 characters"
                  value={pwForm.newPassword}
                  onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Confirm new password</label>
                <input className="input" type="password" placeholder="Repeat new password"
                  value={pwForm.confirm}
                  onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))} required />
              </div>
              <button type="submit" className="btn btn-ghost" disabled={savingPw}
                style={{ alignSelf: 'flex-start' }}>
                {savingPw ? 'Updating...' : 'Change password'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
