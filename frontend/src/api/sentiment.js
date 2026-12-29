const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch {
    const err = new Error('Backend is offline. Make sure the Flask server is running on port 5000.');
    err.code = 'OFFLINE';
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // Vite's dev proxy returns an empty 500/502/504 when the Flask server on port 5000 is down
    if (!data && [500, 502, 503, 504].includes(response.status)) {
      const err = new Error(
        'Backend is offline (cannot reach Flask on port 5000). Start backend/app.py and try again.'
      );
      err.status = response.status;
      err.code = 'OFFLINE';
      throw err;
    }
    const message = data?.error || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.code = response.status === 503 ? 'MODEL_MISSING' : 'API_ERROR';
    throw err;
  }
  return data;
}

export function checkHealth() {
  return request('/health');
}

export function fetchModelInfo() {
  return request('/model-info');
}

export function predictSentiment(text) {
  return request('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

export function predictBatchCsv(file) {
  const formData = new FormData();
  formData.append('file', file);
  return request('/predict/batch', {
    method: 'POST',
    body: formData,
  });
}

export function predictBatchReviews(reviews) {
  return request('/predict/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviews }),
  });
}

export function searchMovie(query, imdbId = null) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (imdbId) params.set('imdb_id', imdbId);
  return request(`/movie/search?${params.toString()}`);
}

export function suggestMovies(query, signal) {
  return request(`/movie/suggest?q=${encodeURIComponent(query)}`, { signal });
}
