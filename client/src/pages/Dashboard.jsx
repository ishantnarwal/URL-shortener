import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Dashboard() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLinks = async () => {
    try {
      const { data } = await api.get('/api/links/mine');
      setLinks(data.links);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load links');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLinks();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this link and all its click data?')) return;
    try {
      await api.delete(`/api/links/${id}`);
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="page-center">
        <p className="muted">Loading your links…</p>
      </div>
    );
  }

  return (
    <div className="container">
      <header className="page-header">
        <div>
          <h1>Your links</h1>
          <p className="muted">Manage shortened URLs and view analytics.</p>
        </div>
        <Link to="/" className="btn btn-primary">
          + New link
        </Link>
      </header>

      {error && <p className="error">{error}</p>}

      {links.length === 0 ? (
        <div className="empty-state card">
          <p>You haven&apos;t created any links yet.</p>
          <Link to="/" className="btn btn-primary">
            Shorten your first URL
          </Link>
        </div>
      ) : (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Short link</th>
                <th>Original URL</th>
                <th>Clicks</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.id}>
                  <td>
                    <a href={link.shortUrl} target="_blank" rel="noreferrer">
                      /{link.shortCode}
                    </a>
                    {link.customAlias && <span className="badge">custom</span>}
                  </td>
                  <td className="truncate" title={link.longUrl}>
                    {link.longUrl}
                  </td>
                  <td>{link.clickCount}</td>
                  <td>{new Date(link.createdAt).toLocaleDateString()}</td>
                  <td className="actions">
                    <Link to={`/analytics/${link.id}`} className="btn btn-secondary btn-sm">
                      Analytics
                    </Link>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(link.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
