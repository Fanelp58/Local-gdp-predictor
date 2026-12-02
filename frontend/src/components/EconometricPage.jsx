import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import { runSimulation } from '../api';

function formatBillions(val) {
  if (val == null) return '—';
  return `$${(val / 1e9).toFixed(2)} B`;
}

function formatUsd(val) {
  if (val == null) return '—';
  return `${Math.round(val).toLocaleString('en-US')} $`;
}

export default function EconometricPage({ t, historicalData, diagnostics }) {
  const ec = t.econometric;
  const [horizon, setHorizon] = useState(5);
  const [confidence, setConfidence] = useState(0.95);
  const [invShock, setInvShock] = useState(0);
  const [tbShock, setTbShock] = useState(0);
  const [shockDuration, setShockDuration] = useState(1);
  const [simResult, setSimResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const hasShock = invShock !== 0 || tbShock !== 0;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    runSimulation({
      horizon,
      confidence,
      investment_shock_pp: invShock,
      trade_balance_shock_pp: tbShock,
      shock_duration: Math.min(shockDuration, horizon),
    })
      .then((res) => {
        if (!cancelled) setSimResult(res);
      })
      .catch((err) => console.error('Simulation error:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [horizon, confidence, invShock, tbShock, shockDuration]);

  const chartData = useMemo(() => {
    if (!historicalData?.length) return [];
    const lastHist = historicalData[historicalData.length - 1];
    const points = historicalData.map((d) => ({
      year: d.year,
      history_gdp: d.gdp,
      baseline_gdp: d.year === lastHist.year ? d.gdp : null,
      simulated_gdp: hasShock && d.year === lastHist.year ? d.gdp : null,
      ci_range: d.year === lastHist.year ? [d.gdp, d.gdp] : null,
    }));

    if (simResult?.simulation) {
      for (const row of simResult.simulation) {
        points.push({
          year: row.year,
          history_gdp: null,
          baseline_gdp: row.baseline_gdp,
          simulated_gdp: hasShock ? row.simulated_gdp : null,
          ci_range: [row.baseline_lower, row.baseline_upper],
        });
      }
    }
    return points;
  }, [historicalData, simResult, hasShock]);

  const resetScenario = () => {
    setInvShock(0);
    setTbShock(0);
    setShockDuration(1);
    setHorizon(5);
    setConfidence(0.95);
  };

  const dwPib = diagnostics?.durbin_watson?.Croissance_PIB;
  const swPib = diagnostics?.shapiro_wilk?.Croissance_PIB;
  const whiteP = diagnostics?.white_test_p_value;

  return (
    <div>
      <header className="page-header">
        <h1>{ec.title}</h1>
        <p>{ec.subtitle}</p>
      </header>

      {/* Interactive Controls & Shock Simulator */}
      <div className="card section-block">
        <div className="toolbar">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            <Sliders size={18} color="var(--accent)" />
            {ec.controlsTitle}
          </h2>
          <button type="button" className="btn-secondary" onClick={resetScenario}>
            <RotateCcw size={14} />
            {ec.resetBtn}
          </button>
        </div>

        <div className="controls-grid">
          <div className="control-group">
            <div className="control-header">
              <span>{ec.horizonLabel}</span>
              <strong className="mono">
                {horizon} {horizon > 1 ? ec.yearsUnit : ec.yearUnit}
              </strong>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-header">
              <span>{ec.confidenceLabel}</span>
              <strong className="mono">{Math.round(confidence * 100)}%</strong>
            </div>
            <div className="segmented" style={{ alignSelf: 'flex-start' }}>
              {[0.9, 0.95, 0.99].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={confidence === lvl ? 'active' : ''}
                  onClick={() => setConfidence(lvl)}
                >
                  {Math.round(lvl * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-header">
              <span>{ec.invShockLabel}</span>
              <strong className="mono" style={{ color: invShock !== 0 ? 'var(--amber)' : undefined }}>
                {invShock > 0 ? `+${invShock}` : invShock} pp
              </strong>
            </div>
            <input
              type="range"
              min={-15}
              max={15}
              step={0.5}
              value={invShock}
              onChange={(e) => setInvShock(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-header">
              <span>{ec.tbShockLabel}</span>
              <strong className="mono" style={{ color: tbShock !== 0 ? 'var(--amber)' : undefined }}>
                {tbShock > 0 ? `+${tbShock}` : tbShock} pp
              </strong>
            </div>
            <input
              type="range"
              min={-30}
              max={30}
              step={1}
              value={tbShock}
              onChange={(e) => setTbShock(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-header">
              <span>{ec.shockDurationLabel}</span>
              <strong className="mono">
                {Math.min(shockDuration, horizon)}{' '}
                {Math.min(shockDuration, horizon) > 1 ? ec.yearsUnit : ec.yearUnit}
              </strong>
            </div>
            <input
              type="range"
              min={1}
              max={horizon}
              step={1}
              value={Math.min(shockDuration, horizon)}
              onChange={(e) => setShockDuration(Number(e.target.value))}
              disabled={!hasShock}
            />
          </div>
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="card section-block">
        <div className="toolbar">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            <TrendingUp size={18} color="var(--blue)" />
            {ec.chartTitle}
          </h2>
          {loading && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>...</span>}
        </div>

        <div style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer>
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={12} />
              <YAxis
                stroke="var(--text-muted)"
                fontSize={12}
                tickFormatter={(v) => `${(v / 1e9).toFixed(0)}B`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                }}
                formatter={(value, name) => {
                  if (Array.isArray(value)) {
                    return [`${formatBillions(value[0])} – ${formatBillions(value[1])}`, ec.legendCI];
                  }
                  const labelMap = {
                    history_gdp: ec.legendHistory,
                    baseline_gdp: ec.legendBaseline,
                    simulated_gdp: ec.legendSimulated,
                  };
                  return [formatBillions(value), labelMap[name] || name];
                }}
              />
              <Legend
                formatter={(val) => {
                  const map = {
                    history_gdp: ec.legendHistory,
                    baseline_gdp: ec.legendBaseline,
                    ci_range: `${ec.legendCI} (${Math.round(confidence * 100)}%)`,
                    simulated_gdp: ec.legendSimulated,
                  };
                  return map[val] || val;
                }}
              />
              <Area
                type="monotone"
                dataKey="ci_range"
                stroke="none"
                fill="var(--blue)"
                fillOpacity={0.18}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="history_gdp"
                stroke="#0f766e"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
              />
              <Line
                type="monotone"
                dataKey="baseline_gdp"
                stroke="#2563eb"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 3.5 }}
              />
              {hasShock && (
                <Line
                  type="monotone"
                  dataKey="simulated_gdp"
                  stroke="#d97706"
                  strokeWidth={2.75}
                  dot={{ r: 4 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Forecast Table & Limitations */}
      <div className="card section-block">
        <h2 className="card-title">{ec.tableTitle}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{ec.colYear}</th>
                <th>{ec.colBaselineGdp}</th>
                <th>{ec.colLowerCI}</th>
                <th>{ec.colUpperCI}</th>
                <th>{ec.colGrowth}</th>
                {hasShock && <th>{ec.colSimGdp}</th>}
                {hasShock && <th>{ec.colDelta}</th>}
              </tr>
            </thead>
            <tbody className="mono">
              {simResult?.simulation?.map((row) => (
                <tr key={row.year}>
                  <td>{row.year}</td>
                  <td>{formatUsd(row.baseline_gdp)}</td>
                  <td>{formatUsd(row.baseline_lower)}</td>
                  <td>{formatUsd(row.baseline_upper)}</td>
                  <td>{row.baseline_gdp_growth.toFixed(2)}%</td>
                  {hasShock && <td>{formatUsd(row.simulated_gdp)}</td>}
                  {hasShock && (
                    <td
                      style={{
                        color:
                          row.delta_gdp_abs > 0
                            ? 'var(--success)'
                            : row.delta_gdp_abs < 0
                            ? 'var(--danger)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {row.delta_gdp_abs >= 0 ? '+' : ''}
                      {formatBillions(row.delta_gdp_abs)} ({row.delta_gdp_pct >= 0 ? '+' : ''}
                      {row.delta_gdp_pct.toFixed(2)}%)
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="alert-warning section-block">
        <strong style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} color="var(--amber)" />
          {ec.limitsTitle}
        </strong>
        <ul>
          {ec.limitsItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      {/* Diagnostics */}
      <div className="card">
        <h2 className="card-title">
          <ShieldCheck size={18} color="var(--accent)" />
          {ec.diagnosticsTitle}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          {ec.diagnosticsSubtitle}
        </p>

        <div className="three-col">
          {/* Durbin-Watson */}
          <div className="step-card">
            <h4>{ec.dwTitle}</h4>
            <div className="kpi-value mono" style={{ margin: '0.5rem 0' }}>
              {dwPib != null ? dwPib.toFixed(2) : '—'}
            </div>
            <p style={{ marginBottom: '0.6rem' }}>{ec.dwDesc}</p>
            {dwPib != null && (
              <span
                className={`badge ${
                  dwPib > 1.5 && dwPib < 2.5 ? 'badge-success' : 'badge-warning'
                }`}
              >
                <CheckCircle2 size={13} />
                {dwPib > 1.5 && dwPib < 2.5 ? ec.dwPass : ec.dwWarn}
              </span>
            )}
          </div>

          {/* Shapiro-Wilk */}
          <div className="step-card">
            <h4>{ec.swTitle}</h4>
            <div className="kpi-value mono" style={{ margin: '0.5rem 0' }}>
              {swPib != null ? swPib.toFixed(3) : '—'}
            </div>
            <p style={{ marginBottom: '0.6rem' }}>{ec.swDesc}</p>
            {swPib != null && (
              <span className={`badge ${swPib > 0.05 ? 'badge-success' : 'badge-danger'}`}>
                <CheckCircle2 size={13} />
                {swPib > 0.05 ? ec.swPass : ec.swFail}
              </span>
            )}
          </div>

          {/* White Test */}
          <div className="step-card">
            <h4>{ec.whiteTitle}</h4>
            <div className="kpi-value mono" style={{ margin: '0.5rem 0' }}>
              {whiteP != null ? whiteP.toFixed(3) : 'N/A'}
            </div>
            <p style={{ marginBottom: '0.6rem' }}>{ec.whiteDesc}</p>
            {whiteP != null ? (
              <span className={`badge ${whiteP > 0.05 ? 'badge-success' : 'badge-danger'}`}>
                <CheckCircle2 size={13} />
                {whiteP > 0.05 ? ec.whitePass : ec.whiteFail}
              </span>
            ) : (
              <span className="badge badge-warning">{ec.whiteNa}</span>
            )}
          </div>
        </div>

        {diagnostics && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1.25rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border)',
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              <strong>{ec.modelStats}:</strong>
            </span>
            <span className="mono">k_ar = {diagnostics.k_ar}</span>
            <span className="mono">nobs = {diagnostics.nobs}</span>
            <span className="mono">AIC = {diagnostics.aic.toFixed(2)}</span>
            <span className="mono">BIC = {diagnostics.bic.toFixed(2)}</span>
            <span className="mono">HQIC = {diagnostics.hqic.toFixed(2)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
