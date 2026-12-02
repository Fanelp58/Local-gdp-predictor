import React from 'react';
import { Activity, BookOpen, Layers, TrendingUp } from 'lucide-react';

function formatBillions(value) {
  if (value == null) return '—';
  return `$${(value / 1e9).toFixed(2)} B`;
}

export default function OverviewPage({ t, overview }) {
  const ov = t.overview;

  return (
    <div>
      <header className="page-header">
        <h1>{ov.title}</h1>
        <p>{ov.subtitle}</p>
      </header>

      <div className="kpi-grid">
        <div className="card kpi-card">
          <span className="kpi-label">{ov.kpis.latestGdp}</span>
          <span className="kpi-value mono">{formatBillions(overview?.latest_gdp)}</span>
          <span className="kpi-sub">{ov.kpis.latestGdpSub}</span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">{ov.kpis.gdpGrowth}</span>
          <span className="kpi-value mono" style={{ color: 'var(--accent)' }}>
            {overview ? `+${overview.latest_gdp_growth.toFixed(2)}%` : '—'}
          </span>
          <span className="kpi-sub">{ov.kpis.gdpGrowthSub}</span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">{ov.kpis.investment}</span>
          <span className="kpi-value mono">{formatBillions(overview?.latest_investment)}</span>
          <span className="kpi-sub">{ov.kpis.investmentSub}</span>
        </div>

        <div className="card kpi-card">
          <span className="kpi-label">{ov.kpis.modelLag}</span>
          <span className="kpi-value mono">
            {overview ? `VAR(${overview.k_ar})` : '—'}
          </span>
          <span className="kpi-sub">
            {overview ? `AIC: ${overview.aic.toFixed(2)}` : ov.kpis.modelLagSub}
          </span>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2 className="card-title">
            <BookOpen size={18} color="var(--accent)" />
            {ov.contextTitle}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
            {ov.contextBody}
          </p>
        </div>

        <div className="card">
          <h2 className="card-title">
            <TrendingUp size={18} color="var(--blue)" />
            {ov.theoryTitle}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            {ov.theoryIntro}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div className="step-card" style={{ padding: '0.75rem 1rem' }}>
              <strong>{ov.theoryInvTitle}</strong>
              <p>{ov.theoryInvDesc}</p>
            </div>
            <div className="step-card" style={{ padding: '0.75rem 1rem' }}>
              <strong>{ov.theoryTbTitle}</strong>
              <p>{ov.theoryTbDesc}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card section-block">
        <h2 className="card-title">
          <Layers size={18} color="var(--accent)" />
          {ov.methodologyTitle}
        </h2>
        <div className="steps-grid">
          {ov.steps.map((step) => (
            <div key={step.num} className="step-card">
              <span className="step-num mono">{step.num}</span>
              <h4>{step.title}</h4>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
