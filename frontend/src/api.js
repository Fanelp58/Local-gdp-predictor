const API_BASE = '/api';

async function handleResponse(res) {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchOverview() {
  return handleResponse(await fetch(`${API_BASE}/overview`));
}

export async function fetchHistoricalData() {
  return handleResponse(await fetch(`${API_BASE}/data`));
}

export async function fetchForecast(horizon = 5, confidence = 0.95) {
  return handleResponse(
    await fetch(`${API_BASE}/forecast?horizon=${horizon}&confidence=${confidence}`)
  );
}

export async function runSimulation(payload) {
  return handleResponse(
    await fetch(`${API_BASE}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  );
}

export async function fetchDiagnostics() {
  return handleResponse(await fetch(`${API_BASE}/diagnostics`));
}
