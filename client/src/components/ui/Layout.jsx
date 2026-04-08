import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  CheckSquare, 
  BarChart3, 
  User, 
  LogOut, 
  ChevronDown, 
  Plus, 
  UserPlus 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTeam } from '../../context/TeamContext';
import Avatar from './Avatar';
import logo from '../../assets/logo.svg';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/standup',   icon: ClipboardList, label: 'Standup'   },
  { to: '/tasks',     icon: CheckSquare, label: 'Tasks'      },
  { to: '/analytics', icon: BarChart3, label: 'Analytics'  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { teams, activeTeam, switchTeam, addTeam } = useTeam();
  const navigate = useNavigate();
  const [showTeamMenu, setShowTeamMenu] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    try {
      const api = (await import('../../utils/api')).default;
      const { data } = await api.post('/teams/join', { inviteCode: joinCode.trim() });
      addTeam(data.team);
      toast.success(`Joined ${data.team.name}!`);
      setJoinCode(''); setShowJoin(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid invite code');
    } finally { setJoining(false); }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: 'var(--bg2)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', position: 'fixed',
        top: 0, left: 0, bottom: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <Link to="/dashboard" style={{ padding: '20px 18px 16px', borderBottom: '1px solid var(--border)', display: 'block' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={logo} alt="StandupTracker Logo" style={{ width: 28, height: 28 }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>
              Standup<span style={{ color: 'var(--accent)' }}>Tracker</span>
            </div>
          </div>
        </Link>

        {/* Team switcher */}
        <div style={{ padding: '12px 12px 8px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 6, paddingLeft: 6 }}>Team</div>
          <button onClick={() => setShowTeamMenu(!showTeamMenu)} style={{
            width: '100%', background: 'var(--bg3)', border: '1px solid var(--border2)',
            borderRadius: 8, padding: '8px 10px', display: 'flex', alignItems: 'center',
            gap: 8, color: 'var(--text)', fontSize: 13, fontWeight: 500, cursor: 'pointer',
          }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'var(--accent2)', fontWeight: 700 }}>
              {activeTeam?.name?.[0]?.toUpperCase() || '?'}
            </div>
            <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeTeam?.name || 'No team'}
            </span>
            <ChevronDown size={14} color="var(--text3)" />
          </button>

          {showTeamMenu && (
            <div style={{
              background: 'var(--bg3)', border: '1px solid var(--border2)',
              borderRadius: 8, marginTop: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            }}>
              {teams.map(t => (
                <button key={t._id} onClick={() => { switchTeam(t); setShowTeamMenu(false); }}
                  style={{
                    width: '100%', padding: '10px 12px', background: activeTeam?._id === t._id ? 'var(--accent-dim)' : 'transparent',
                    color: activeTeam?._id === t._id ? 'var(--accent2)' : 'var(--text2)',
                    fontSize: 13, textAlign: 'left', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: activeTeam?._id === t._id ? 'var(--accent2)' : 'transparent' }} />
                  {t.name}
                </button>
              ))}
              <button onClick={() => { setShowJoin(!showJoin); setShowTeamMenu(false); }}
                style={{ width: '100%', padding: '10px 12px', color: 'var(--accent2)', fontSize: 13, textAlign: 'left', cursor: 'pointer', background: 'transparent', border: 'none', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserPlus size={14} /> Join a team
              </button>
              <button onClick={() => { navigate('/team/settings'); setShowTeamMenu(false); }}
                style={{ width: '100%', padding: '10px 12px', color: 'var(--text2)', fontSize: 13, textAlign: 'left', cursor: 'pointer', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={14} /> Create team
              </button>
            </div>
          )}

          {showJoin && (
            <form onSubmit={handleJoin} style={{ marginTop: 8, display: 'flex', gap: 6 }}>
              <input className="input" value={joinCode} onChange={e => setJoinCode(e.target.value)}
                placeholder="Invite code" style={{ fontSize: 12, padding: '7px 10px' }} />
              <button type="submit" className="btn btn-primary" disabled={joining}
                style={{ padding: '7px 12px', fontSize: 12, flexShrink: 0 }}>
                {joining ? '...' : 'Join'}
              </button>
            </form>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '4px 12px' }}>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 8, marginBottom: 2,
              fontSize: 14, fontWeight: 500,
              background: isActive ? 'var(--accent-dim)' : 'transparent',
              color: isActive ? 'var(--accent2)' : 'var(--text2)',
              transition: 'all .15s',
            })}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom user */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Avatar name={user?.name} avatar={user?.avatar} size={34} />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Member</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <NavLink to="/profile" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '7px', borderRadius: 7, background: 'var(--bg3)', fontSize: 11, color: 'var(--text2)', border: '1px solid var(--border)' }}>
              <User size={12} /> Profile
            </NavLink>
            <button onClick={handleLogout} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '7px', borderRadius: 7, background: 'var(--bg3)', fontSize: 11, color: 'var(--text2)', border: '1px solid var(--border)', cursor: 'pointer' }}>
              <LogOut size={12} /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft: 220, flex: 1, padding: '28px 32px', minHeight: '100vh' }}>
        <Outlet />
      </main>
    </div>
  );
}
