import React, { useEffect, useState } from 'react';
import { BarChart3, Compass, Moon, Sun, TrendingUp } from 'lucide-react';
import { translations } from './i18n';
import { fetchDiagnostics, fetchHistoricalData, fetchOverview } from './api';
import OverviewPage from './components/OverviewPage';
import DescriptivePage from './components/DescriptivePage';
import EconometricPage from './components/EconometricPage';

export default function App() {
  const [page, setPage] = useState('overview');
  const [lang, setLang] = useState('fr');
  const [theme, setTheme] = useState('light');
  const [overview, setOverview] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [diagnostics, setDiagnostics] = useState(null);
  const [error, setError] = useState(null);

  const t = translations[lang];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    Promise.all([fetchOverview(), fetchHistoricalData(), fetchDiagnostics()])
      .then(([ov, hist, diag]) => {
        setOverview(ov);
        setHistoricalData(hist.data || []);
        setDiagnostics(diag);
      })
      .catch((err) => {
        setError(err.message);
      });
  }, []);

  const navItems = [
    { id: 'overview', label: t.nav.overview, icon: Compass },
    { id: 'descriptive', label: t.nav.descriptive, icon: BarChart3 },
    { id: 'econometric', label: t.nav.econometric, icon: TrendingUp },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-badge">BJ</div>
            <div>
              <div className="brand-title">{t.brandTitle}</div>
              <div className="brand-sub">{t.brandSubtitle}</div>
            </div>
          </div>

          <nav className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${page === item.id ? 'active' : ''}`}
                  onClick={() => setPage(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="control-row">
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {t.controls.language}
            </span>
            <div className="segmented">
              <button
                type="button"
                className={lang === 'fr' ? 'active' : ''}
                onClick={() => setLang('fr')}
              >
                FR
              </button>
              <button
                type="button"
                className={lang === 'en' ? 'active' : ''}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
          </div>

          <button
            type="button"
            className="theme-btn"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? t.controls.themeDark : t.controls.themeLight}</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        {error ? (
          <div className="card" style={{ borderColor: 'var(--danger)' }}>
            <strong style={{ color: 'var(--danger)' }}>API Error:</strong> {error}
          </div>
        ) : !overview ? (
          <div className="loading-state">Loading...</div>
        ) : (
          <>
            {page === 'overview' && <OverviewPage t={t} overview={overview} />}
            {page === 'descriptive' && <DescriptivePage t={t} data={historicalData} />}
            {page === 'econometric' && (
              <EconometricPage
                t={t}
                historicalData={historicalData}
                diagnostics={diagnostics}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
