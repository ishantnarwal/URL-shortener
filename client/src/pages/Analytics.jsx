import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api from '../api/axios';

const CHART_COLORS = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626', '#64748b'];

export default function Analytics() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true);
      setError('');
      try {
        const { data: response } = await api.get(`/api/links/${id}/analytics?days=${days}`);
        setData(response);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, [id, days]);

  if (loading) {
    return (
      <div className="page-center">
        <p className="muted">Loading analytics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container narrow">
        <div className="card">
          <p className="error">{error}</p>
          <Link to="/dashboard">← Back to dashboard</Link>
        </div>
      </div>
    );
  }

  const { link, analytics } = data;

  return (
    <div className="container">
      <header className="page-header">
        <div>
          <Link to="/dashboard" className="back-link">
            ← Dashboard
          </Link>
          <h1>Analytics</h1>
          <p className="muted truncate" title={link.longUrl}>
            {link.shortUrl} → {link.longUrl}
          </p>
        </div>
        <div className="toggle-group">
          <button
            type="button"
            className={`btn btn-sm ${days === 7 ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setDays(7)}
          >
            7 days
          </button>
          <button
            type="button"
            className={`btn btn-sm ${days === 30 ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setDays(30)}
          >
            30 days
          </button>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card card">
          <p className="stat-label">Total clicks</p>
          <p className="stat-value">{analytics.totalClicks}</p>
        </div>
        <div className="stat-card card">
          <p className="stat-label">Unique visitors</p>
          <p className="stat-value">{analytics.uniqueVisitors}</p>
        </div>
      </div>

      <div className="card chart-card">
        <h2>Clicks over time</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={analytics.timeline}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} name="Clicks" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="charts-row">
        <div className="card chart-card">
          <h2>Referrers</h2>
          {analytics.referrers.length === 0 ? (
            <p className="muted">No click data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={analytics.referrers}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, count }) => `${name}: ${count}`}
                >
                  {analytics.referrers.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card chart-card">
          <h2>Browsers</h2>
          {analytics.browsers.length === 0 ? (
            <p className="muted">No click data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={analytics.browsers} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7c3aed" radius={[0, 4, 4, 0]} name="Clicks" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card chart-card">
          <h2>Devices</h2>
          {analytics.devices.length === 0 ? (
            <p className="muted">No click data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={analytics.devices}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, count }) => `${name}: ${count}`}
                >
                  {analytics.devices.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
