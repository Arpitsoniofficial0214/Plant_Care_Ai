import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFlash } from '../context/FlashContext';
import { api } from '../api/client';
import {
  downloadPlantDiagnosisPdf,
  downloadSavedPlantPdf,
  getActivePlantReport,
} from '../utils/plantReportDownload';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { addFlash } = useFlash();
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => localStorage.getItem('plantcare_theme') || 'light');
  const [moreOpen, setMoreOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('plantcare_theme', theme);
  }, [theme]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    const handleDownloadPlantPdf = async () => {
    const active = getActivePlantReport();
    if (active) {
      downloadPlantDiagnosisPdf(active);
      addFlash('Downloaded Plant Details PDF!', 'success');
      return;
    }
    try {
      const hist = await api.getHistory({ page: 1, perPage: 1, scope: 'all' });
      const latest = hist.diagnoses?.[0];
      if (latest) {
        downloadPlantDiagnosisPdf(latest);
        addFlash('Downloaded latest Plant Details PDF!', 'success');
        return;
      }
      if (user) {
        const plantRes = await api.getPlants();
        if (plantRes.plants?.[0]) {
          downloadSavedPlantPdf(plantRes.plants[0]);
          addFlash('Downloaded Plant Details PDF!', 'success');
          return;
        }
      }
      addFlash('Please diagnose or select a plant first to download Plant Details PDF.', 'warning');
    } catch {
      addFlash('Unable to fetch plant details for PDF.', 'error');
    }
  };

  return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      addFlash('You have been signed out.', 'success');
      navigate('/');
    } catch (err) {
      addFlash(err.message || 'Sign out failed.', 'error');
    }
  };

  const handleDownloadApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    addFlash(
      'To install PlantCare AI on desktop or mobile, click the Install / Add to Home Screen icon in your browser address bar.',
      'success'
    );
  };

  const handleDownloadPlantPdf = async () => {
    const active = getActivePlantReport();
    if (active) {
      downloadPlantDiagnosisPdf(active);
      addFlash('Downloaded Plant Details PDF!', 'success');
      return;
    }
    try {
      const hist = await api.getHistory({ page: 1, perPage: 1, scope: 'all' });
      const latest = hist.diagnoses?.[0];
      if (latest) {
        downloadPlantDiagnosisPdf(latest);
        addFlash('Downloaded latest Plant Details PDF!', 'success');
        return;
      }
      if (user) {
        const plantRes = await api.getPlants();
        if (plantRes.plants?.[0]) {
          downloadSavedPlantPdf(plantRes.plants[0]);
          addFlash('Downloaded Plant Details PDF!', 'success');
          return;
        }
      }
      addFlash('Please diagnose or select a plant first to download Plant Details PDF.', 'warning');
    } catch {
      addFlash('Unable to fetch plant details for PDF.', 'error');
    }
  };

  return (
    <header className="navbar">
      <div className="nav-top-row">
        <NavLink to="/dashboard" className="nav-logo">
          <span className="logo-badge-square">🌱</span>
          <div>
            <div className="logo-brand-name">
              PlantCare <strong>AI</strong>
            </div>
            <div className="logo-brand-sub">Smart Agricultural Intelligence &amp; Crop Platform</div>
          </div>
        </NavLink>

        <div className="nav-utility-actions">
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '0.45rem 1.1rem', width: 'auto', fontSize: '0.88rem' }}
            onClick={handleDownloadApp}
          >
            ⬇ Download App
          </button>

          {user ? <span className="user-chip">👤 {user.name || user.username}</span> : null}

          <button
            type="button"
            className="util-icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Toggle Light / Dark Theme"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          <button
            type="button"
            className="util-pill-btn"
            onClick={handleDownloadPlantPdf}
            title="Download Plant Details PDF"
          >
            ⬇ Plant PDF
          </button>

          {user ? (
            <button type="button" onClick={handleLogout} className="nav-link btn-auth-outline">
              Sign Out
            </button>
          ) : (
            <div className="auth-btn-pair">
              <NavLink to="/login" className="nav-link">
                Sign In
              </NavLink>
              <NavLink to="/signup" className="nav-link btn-auth">
                Sign Up
              </NavLink>
            </div>
          )}
        </div>
      </div>

      <nav className="nav-tabs-row">
        <ul className="nav-links">
          <li>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              📊 My Dashboard
            </NavLink>
          </li>
          <li>
            <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              🩺 AI Diagnosis
            </NavLink>
          </li>
          <li>
            <NavLink to="/soilsense" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              🪨 SoilSense AI <span className="badge-new">NEW</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/remedies" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              🛒 Products &amp; Remedies
            </NavLink>
          </li>
          <li>
            <NavLink to="/msp" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              📈 Crop Prices &amp; MSP
            </NavLink>
          </li>
          <li>
            <NavLink to="/my-plants" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              🪴 My Garden
            </NavLink>
          </li>

          <li className="nav-more-wrap">
            <button
              type="button"
              className="nav-link"
              onClick={() => setMoreOpen((o) => !o)}
              onBlur={() => setTimeout(() => setMoreOpen(false), 180)}
            >
              More ▾
            </button>
            {moreOpen && (
              <div className="nav-more-menu">
                <NavLink to="/plants" className="nav-more-item" onClick={() => setMoreOpen(false)}>
                  🌱 Species Guide
                </NavLink>
                <NavLink to="/reminders" className="nav-more-item" onClick={() => setMoreOpen(false)}>
                  ⏰ Care Reminders
                </NavLink>
                <NavLink to="/ai-chat" className="nav-more-item" onClick={() => setMoreOpen(false)}>
                  🤖 AI Assistant
                </NavLink>
                <NavLink to="/about" className="nav-more-item" onClick={() => setMoreOpen(false)}>
                  ℹ️ About Us
                </NavLink>
                <NavLink to="/contact" className="nav-more-item" onClick={() => setMoreOpen(false)}>
                  📬 Contact Us
                </NavLink>
              </div>
            )}
          </li>
        </ul>
      </nav>
    </header>
  );
}
