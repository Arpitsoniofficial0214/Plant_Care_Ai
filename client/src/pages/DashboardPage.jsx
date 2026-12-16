import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFlash } from '../context/FlashContext';
import WeatherBanner from '../components/WeatherBanner';

function formatLabel(label) {
  return String(label || '')
    .replace(/___/g, ' → ')
    .replace(/_/g, ' ');
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { addFlash } = useFlash();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [scope, setScope] = useState('all');
  const [historyData, setHistoryData] = useState({ diagnoses: [], total: 0, page: 1, pages: 1 });
  const [stats, setStats] = useState({
    total: 0,
    healthy_count: 0,
    diseased_count: 0,
    healthy_pct: 0,
    top_disease: 'N/A',
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const activeScope = user ? scope : 'all';
      const [histRes, statsRes] = await Promise.all([
        api.getHistory({ page, perPage: 15, scope: activeScope }),
        api.getStats({ scope: activeScope }),
      ]);
      setHistoryData(histRes);
      setStats(statsRes);
    } catch (err) {
      addFlash(err.message || 'Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, scope, user, addFlash]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete diagnosis #${id}?`)) return;
    try {
      await api.deleteDiagnosis(id);
      addFlash(`Diagnosis #${id} deleted.`, 'success');
      fetchDashboard();
    } catch (err) {
      addFlash(err.message || 'Failed to delete diagnosis.', 'error');
    }
  };

  const goToPage = (nextPage) => {
    setSearchParams({ page: String(nextPage) });
  };

  const diagnoses = historyData.diagnoses || [];

  return (
    <main className="dashboard-main">
      <div className="container">
        <WeatherBanner />

        <div className="welcome-banner">
          <div>
            <span className="hero-badge" style={{ marginBottom: '0.6rem' }}>
              ✨ PLANTCARE AI 2.0
            </span>
            <h1 className="page-title">
              Welcome back, {user ? user.name || user.username : 'Arpit Soni'}! 👋
            </h1>
            <p className="page-subtitle">
              Here is your plant health summary, soil intelligence, crop recommendations, and active
              care schedules.
            </p>
          </div>
          <div className="welcome-actions">
            <Link to="/" className="btn-primary">
              <span>🩺 Diagnose Leaf</span>
            </Link>
            <Link to="/soilsense" className="btn-secondary">
              <span>🪨 SoilSense AI</span>
            </Link>
          </div>
        </div>

        <div className="soilsense-suite-card">
          <div>
            <h2 className="soilsense-suite-title">
              🪨 SoilSense AI Suite <span className="badge-new">NEW</span>
            </h2>
            <p className="page-subtitle">
              Optical soil clod analysis, Indian agro-climatic zoning, texture estimation, and
              verified crop suitability recommendations.
            </p>
          </div>
          <Link to="/soilsense" className="btn-primary">
            <span>✨ Open SoilSense AI →</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h2 className="page-title" style={{ fontSize: '1.5rem' }}>
              📊 Plant Health Overview
            </h2>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-icon">🔬</div>
            <div className="stat-card-content">
              <div className="stat-card-value">{stats.total}</div>
              <div className="stat-card-label">Total Diagnoses</div>
            </div>
          </div>
          <div className="stat-card stat-card-green">
            <div className="stat-card-icon">✅</div>
            <div className="stat-card-content">
              <div className="stat-card-value">{stats.healthy_count}</div>
              <div className="stat-card-label">Healthy Plants</div>
            </div>
          </div>
          <div className="stat-card stat-card-red">
            <div className="stat-card-icon">⚠️</div>
            <div className="stat-card-content">
              <div className="stat-card-value">{stats.diseased_count}</div>
              <div className="stat-card-label">Diseased Plants</div>
            </div>
          </div>
          <div className="stat-card stat-card-blue">
            <div className="stat-card-icon">💚</div>
            <div className="stat-card-content">
              <div className="stat-card-value">{stats.healthy_pct}%</div>
              <div className="stat-card-label">Health Rate</div>
            </div>
          </div>
        </div>

        {stats.top_disease && stats.top_disease !== 'N/A' && (
          <div className="top-disease-banner">
            <span className="banner-icon">🦠</span>
            <span>
              Most common disease detected: <strong>{formatLabel(stats.top_disease)}</strong>
            </span>
          </div>
        )}

        {/* History Table */}
        <div className="table-card">
          <div className="table-header">
            <h2 className="table-title">Diagnosis History</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {user && (
                <button
                  type="button"
                  className="page-btn"
                  onClick={() => {
                    setScope((s) => (s === 'all' ? 'user' : 'all'));
                    setSearchParams({ page: '1' });
                  }}
                >
                  {scope === 'all' ? 'Showing: All Records' : `Showing: ${user.username}'s Records`}
                </button>
              )}
              <span className="table-count">{historyData.total} records</span>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading diagnosis history...</p>
            </div>
          ) : diagnoses.length > 0 ? (
            <>
              <div className="table-scroll">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Image</th>
                      <th>Top Prediction</th>
                      <th>Confidence</th>
                      <th>Health Score</th>
                      <th>Severity</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diagnoses.map((item) => {
                      const isHealthy = String(item.top_prediction).toLowerCase().includes('healthy');
                      const healthLevel =
                        item.health_score >= 70 ? 'high' : item.health_score >= 40 ? 'medium' : 'low';
                      const pct = (item.top_confidence * 100).toFixed(1);
                      const imageName = item.image_name || 'unknown';
                      const shortName =
                        imageName.length > 25 ? `${imageName.slice(0, 25)}...` : imageName;

                      return (
                        <tr className="table-row" key={item.id}>
                          <td className="td-id">#{item.id}</td>
                          <td className="td-image">
                            <span className="image-badge">🖼️</span>
                            <span className="image-name" title={imageName}>
                              {shortName}
                            </span>
                          </td>
                          <td className="td-prediction">
                            <span className={`prediction-label ${isHealthy ? 'label-healthy' : 'label-disease'}`}>
                              {formatLabel(item.top_prediction)}
                            </span>
                          </td>
                          <td className="td-confidence">
                            <div className="mini-bar-wrap">
                              <div className="mini-bar" style={{ width: `${Math.round(item.top_confidence * 100)}%` }} />
                            </div>
                            {pct}%
                          </td>
                          <td className="td-health">
                            <span className={`health-badge health-${healthLevel}`}>
                              {item.health_score}/100
                            </span>
                          </td>
                          <td className="td-severity">
                            <span className={`severity-badge severity-${String(item.severity).toLowerCase()}`}>
                              {item.severity}
                            </span>
                          </td>
                          <td className="td-date">{String(item.created_at || '').slice(0, 10)}</td>
                          <td className="td-actions">
                            <Link to={`/result/${item.id}`} className="btn-view">
                              View
                            </Link>
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={() => handleDelete(item.id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {historyData.pages > 1 && (
                <div className="pagination">
                  {page > 1 && (
                    <button type="button" className="page-btn" onClick={() => goToPage(page - 1)}>
                      ← Previous
                    </button>
                  )}
                  <span className="page-info">
                    Page {page} of {historyData.pages}
                  </span>
                  {page < historyData.pages && (
                    <button type="button" className="page-btn" onClick={() => goToPage(page + 1)}>
                      Next →
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">🌱</div>
              <h3>No diagnoses yet</h3>
              <p>Upload your first plant image to get started!</p>
              <Link to="/" className="btn-primary">
                Diagnose a Plant
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
