import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, LineChart as ChartIcon } from 'lucide-react';

const LEVEL_SERIES = [
  { key: 'gdp', color: '#0f766e' },
  { key: 'investment', color: '#2563eb' },
  { key: 'trade_balance', color: '#d97706' },
];

const GROWTH_SERIES = [
  { key: 'gdp_growth', color: '#0f766e' },
  { key: 'investment_growth', color: '#2563eb' },
  { key: 'trade_balance_growth', color: '#d97706' },
];

function formatUsdBillions(val) {
  if (val == null) return '—';
  const abs = Math.abs(val);
  if (abs >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(val / 1e6).toFixed(0)}M`;
  return `$${val.toFixed(0)}`;
}

function formatNumber(val) {
  if (val == null) return '—';
  return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export default function DescriptivePage({ t, data }) {
  const desc = t.descriptive;
  const [mode, setMode] = useState('levels');
  const [selectedLevels, setSelectedLevels] = useState(['gdp', 'investment']);
  const [selectedGrowth, setSelectedGrowth] = useState(['gdp_growth', 'investment_growth']);
  const [yearFilter, setYearFilter] = useState('');

  const activeSeries = mode === 'levels' ? LEVEL_SERIES : GROWTH_SERIES;
  const selectedKeys = mode === 'levels' ? selectedLevels : selectedGrowth;

  const toggleKey = (key) => {
    const setter = mode === 'levels' ? setSelectedLevels : setSelectedGrowth;
    setter((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const filteredData = useMemo(() => {
    if (!yearFilter.trim()) return data;
    return data.filter((row) => String(row.year).includes(yearFilter.trim()));
  }, [data, yearFilter]);

  return (
    <div>
      <header className="page-header">
        <h1>{desc.title}</h1>
        <p>{desc.subtitle}</p>
      </header>

      <div className="three-col">
        {desc.variables.map((v) => (
          <div key={v.key} className="card">
            <h3 className="card-title" style={{ fontSize: '0.98rem' }}>
              {v.title}
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{v.desc}</p>
          </div>
        ))}
      </div>

      <div className="card section-block">
        <div className="toolbar">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            <ChartIcon size={18} color="var(--accent)" />
            {desc.chartTitle}
          </h2>

          <div className="segmented">
            <button
              type="button"
              className={mode === 'levels' ? 'active' : ''}
              onClick={() => setMode('levels')}
            >
              {desc.modeLevels}
            </button>
            <button
              type="button"
              className={mode === 'growth' ? 'active' : ''}
              onClick={() => setMode('growth')}
            >
              {desc.modeGrowth}
            </button>
          </div>
        </div>

        <div className="pill-group" style={{ marginBottom: '1rem' }}>
          {activeSeries.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`pill ${selectedKeys.includes(s.key) ? 'active' : ''}`}
              onClick={() => toggleKey(s.key)}
            >
              {desc.seriesLabels[s.key]}
            </button>
          ))}
        </div>

        <div style={{ width: '100%', height: 360 }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={12} />
              <YAxis
                stroke="var(--text-muted)"
                fontSize={12}
                tickFormatter={(v) =>
                  mode === 'levels' ? formatUsdBillions(v) : `${v.toFixed(0)}%`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                }}
                formatter={(value, name) => [
                  mode === 'levels' ? formatUsdBillions(value) : `${Number(value).toFixed(2)}%`,
                  desc.seriesLabels[name] || name,
                ]}
              />
              <Legend formatter={(val) => desc.seriesLabels[val] || val} />
              {activeSeries
                .filter((s) => selectedKeys.includes(s.key))
                .map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={2.5}
                    dot={{ r: 2.5 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            <Database size={18} color="var(--blue)" />
            {desc.tableTitle}
          </h2>
          <input
            type="text"
            className="search-input"
            placeholder={desc.searchPlaceholder}
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{desc.colYear}</th>
                <th>{desc.colGdp}</th>
                <th>{desc.colInv}</th>
                <th>{desc.colTb}</th>
                <th>{desc.colGdpGr}</th>
                <th>{desc.colInvGr}</th>
              </tr>
            </thead>
            <tbody className="mono">
              {filteredData.map((row) => (
                <tr key={row.year}>
                  <td>{row.year}</td>
                  <td>{formatNumber(row.gdp)}</td>
                  <td>{formatNumber(row.investment)}</td>
                  <td>{formatNumber(row.trade_balance)}</td>
                  <td>{row.gdp_growth != null ? `${row.gdp_growth.toFixed(2)}%` : '—'}</td>
                  <td>
                    {row.investment_growth != null ? `${row.investment_growth.toFixed(2)}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
