import { useState, useEffect } from 'react';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  LineElement, 
  PointElement, 
  ArcElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from 'chart.js';
import { 
  BarChart3, 
  AlertTriangle, 
  Activity, 
  Flame, 
  CheckCircle2, 
  Users,
  Calendar,
  PieChart
} from 'lucide-react';
import { useTeam } from '../context/TeamContext';
import api from '../utils/api';
import Avatar from '../components/ui/Avatar';
import Empty from '../components/ui/Empty';
import Spinner from '../components/ui/Spinner';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const chartDefaults = {
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#16161d', borderColor: '#2a2a38', borderWidth: 1, titleColor: '#f0eeff', bodyColor: '#9b9bb8', padding: 10 } },
  scales: {
    x: { grid: { color: '#2a2a38' }, ticks: { color: '#5c5c7a', font: { family: 'Inter, sans-serif', size: 11 } } },
    y: { grid: { color: '#2a2a38' }, ticks: { color: '#5c5c7a', font: { family: 'Inter, sans-serif', size: 11 } } },
  },
  maintainAspectRatio: true,
};

export default function AnalyticsPage() {
  const { activeTeam } = useTeam();
  const [streaks, setStreaks] = useState([]);
  const [days, setDays] = useState([]);
  const [blockers, setBlockers] = useState([]);
  const [velocity, setVelocity] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeTeam) return;
    setLoading(true);
    Promise.all([
      api.get(`/analytics/streaks/${activeTeam._id}`),
      api.get(`/analytics/blockers/${activeTeam._id}`),
      api.get(`/analytics/velocity/${activeTeam._id}`),
    ]).then(([s, b, v]) => {
      setStreaks(s.data.streaks || []);
      setDays(s.data.days || []);
      setBlockers(b.data.blockers || []);
      setVelocity(v.data.velocity || []);
    }).catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [activeTeam]);

  if (!activeTeam) return <Empty icon={Users} title="No team selected" />;
  if (loading) return <Spinner />;

  // Prepare chart data
  const last14Days = days.slice(-14);
  const blockerChartData = {
    labels: blockers.map(b => b.date),
    datasets: [{
      label: 'Blockers',
      data: blockers.map(b => b.blockerCount),
      borderColor: '#f26c6c',
      backgroundColor: 'rgba(242,108,108,0.1)',
      fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#f26c6c',
    }],
  };

  const velocityChartData = {
    labels: velocity.map(v => v.sprint),
    datasets: [
      { label: 'Total', data: velocity.map(v => v.total), backgroundColor: 'rgba(124,106,247,0.3)', borderColor: '#7c6af7', borderWidth: 2 },
      { label: 'Done', data: velocity.map(v => v.done), backgroundColor: 'rgba(62,207,142,0.3)', borderColor: '#3ecf8e', borderWidth: 2 },
    ],
  };

  const totalTasks = velocity.reduce((a, v) => a + v.total, 0);
  const doneTasks = velocity.reduce((a, v) => a + v.done, 0);
  const donutData = {
    labels: ['Done', 'In Progress', 'Todo'],
    datasets: [{
      data: [
        doneTasks,
        velocity.reduce((a, v) => a + v.inProgress, 0),
        totalTasks - doneTasks - velocity.reduce((a, v) => a + v.inProgress, 0),
      ],
      backgroundColor: ['#3ecf8e', '#f5a623', '#2a2a38'],
      borderWidth: 0,
    }],
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-sub">{activeTeam.name} · Last 30 days</p>
        </div>
        <div style={{ background: 'var(--bg2)', padding: '8px 16px', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={20} color="var(--accent2)" />
          <span style={{ fontSize: 13, fontWeight: 600 }}>Team performance</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Blockers over time */}
        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} color="var(--red)" /> Blockers over time
          </div>
          {blockers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text3)', fontSize: 13, border: '1px dashed var(--border)', borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={24} color="var(--green)" /> No blockers reported
            </div>
          ) : <Line data={blockerChartData} options={{ ...chartDefaults }} />}
        </div>

        {/* Sprint velocity */}
        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={16} color="var(--accent2)" /> Sprint velocity
          </div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: 'var(--accent2)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 8, height: 8, background: '#7c6af7', borderRadius: 2 }} /> Total
            </span>
            <span style={{ fontSize: 11, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 8, height: 8, background: '#3ecf8e', borderRadius: 2 }} /> Done
            </span>
          </div>
          {velocity.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text3)', fontSize: 13, border: '1px dashed var(--border)', borderRadius: 12 }}>No sprint data yet</div>
          ) : <Bar data={velocityChartData} options={{ ...chartDefaults }} />}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginBottom: 20 }}>
        {/* Submission streaks */}
        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={16} color="var(--amber)" /> Submission streaks
          </div>
          {streaks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text3)', fontSize: 13, border: '1px dashed var(--border)', borderRadius: 12 }}>No submission data yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {streaks.map(s => {
                const rate = Math.round((s.totalSubmissions / 30) * 100);
                return (
                  <div key={s._id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <Avatar name={s.user.name} avatar={s.user.avatar} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{s.user.name}</span>
                      <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: rate > 70 ? 'var(--green)' : rate > 40 ? 'var(--amber)' : 'var(--red)' }}>
                        {s.totalSubmissions}/30 ({rate}%)
                      </span>
                    </div>
                    {/* Heatmap */}
                    <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', paddingLeft: 38 }}>
                      {last14Days.map(d => {
                        const submitted = s.submittedDates.includes(d);
                        const isWeekend = [0, 6].includes(new Date(d).getDay());
                        return (
                          <div key={d} title={d} style={{
                            width: 14, height: 14, borderRadius: 4,
                            background: submitted ? 'var(--accent)' : isWeekend ? 'var(--bg)' : 'var(--bg3)',
                            border: `1px solid ${submitted ? 'var(--accent-dim2)' : 'var(--border)'}`,
                          }} />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Task completion donut */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 20, alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="var(--green)" /> Task overview
          </div>
          {totalTasks === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text3)', fontSize: 13, border: '1px dashed var(--border)', borderRadius: 12, width: '100%' }}>No tasks yet</div>
          ) : (
            <>
              <div style={{ width: 180, height: 180, position: 'relative' }}>
                <Doughnut data={donutData} options={{ ...chartDefaults, plugins: { ...chartDefaults.plugins, tooltip: { ...chartDefaults.plugins.tooltip, enabled: true } }, scales: undefined, cutout: '75%' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Done</div>
                </div>
              </div>
              <div style={{ marginTop: 24, width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Done', value: doneTasks, color: 'var(--green)' },
                  { label: 'In progress', value: velocity.reduce((a, v) => a + v.inProgress, 0), color: 'var(--amber)' },
                  { label: 'Todo', value: totalTasks - doneTasks - velocity.reduce((a, v) => a + v.inProgress, 0), color: 'var(--text3)' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, background: 'var(--bg3)', padding: '8px 12px', borderRadius: 8 }}>
                    <span style={{ color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
                      {label}
                    </span>
                    <span style={{ color, fontWeight: 700 }}>{value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
