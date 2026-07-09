import { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [longUrl, setLongUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setCopied(false);
    setLoading(true);

    try {
      const payload = { longUrl };
      if (user && customAlias.trim()) payload.customAlias = customAlias.trim();
      if (user && expiresAt) payload.expiresAt = expiresAt;

      const { data } = await api.post('/api/links', payload);
      setResult(data.link);
      setLongUrl('');
      setCustomAlias('');
      setExpiresAt('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!result?.shortUrl) return;
    await navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container">
      <header className="hero">
        <h1>Shorten your links</h1>
        <p className="muted">
          Paste a long URL and get a short link instantly.{' '}
          {user ? 'Your links appear in the dashboard with analytics.' : 'Log in to track analytics for your links.'}
        </p>
      </header>

      <div className="card">
        <form onSubmit={handleSubmit} className="form">
          <label htmlFor="longUrl">Long URL</label>
          <input
            id="longUrl"
            type="url"
            placeholder="https://example.com/my-long-page"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            required
          />

          {user && (
            <>
              <label htmlFor="customAlias">Custom alias (optional)</label>
              <input
                id="customAlias"
                type="text"
                placeholder="my-resume"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
              />

              <label htmlFor="expiresAt">Expiry date (optional)</label>
              <input
                id="expiresAt"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </>
          )}

          {error && <p className="error">{error}</p>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Shortening…' : 'Shorten URL'}
          </button>
        </form>

        {result && (
          <div className="result-box">
            <p className="result-label">Your short link</p>
            <div className="result-row">
              <a href={result.shortUrl} target="_blank" rel="noreferrer">
                {result.shortUrl}
              </a>
              <button type="button" className="btn btn-secondary btn-sm" onClick={copyToClipboard}>
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            {!user && (
              <p className="hint">
                You created this link anonymously — analytics are not available.{' '}
                <a href="/register">Register</a> to track clicks on future links.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
