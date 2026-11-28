/**
 * Shared client-side data loader for Novum Index.
 * Fetches the lightweight compiled index once (/data/index.json) and lazy-loads
 * full per-breakthrough dossiers (/data/dossiers/<id>.json) on demand with in-memory caching.
 */

let indexPromise = null;
const dossierCache = new Map();
const dossierInFlight = new Map();

async function fetchJsonWithFallback(relPath, rootPath, errorLabel) {
  let lastErr = null;
  for (const url of [relPath, rootPath]) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
      lastErr = new Error(`${errorLabel} (HTTP ${res.status})`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(errorLabel);
}

export function loadIndexDataset() {
  if (!indexPromise) {
    indexPromise = fetchJsonWithFallback(
      './data/index.json',
      '/data/index.json',
      'Failed to load index dataset'
    ).catch((err) => {
      indexPromise = null;
      throw err;
    });
  }
  return indexPromise;
}

export function getCachedDossierDetail(id) {
  return dossierCache.get(id) || null;
}

export function loadDossierDetail(id) {
  if (!id) return Promise.resolve(null);
  if (dossierCache.has(id)) return Promise.resolve(dossierCache.get(id));
  if (dossierInFlight.has(id)) return dossierInFlight.get(id);

  const encoded = encodeURIComponent(id);
  const req = fetchJsonWithFallback(
    `./data/dossiers/${encoded}.json`,
    `/data/dossiers/${encoded}.json`,
    `Failed to load dossier "${id}"`
  )
    .then((detail) => {
      dossierCache.set(id, detail);
      dossierInFlight.delete(id);
      return detail;
    })
    .catch((err) => {
      dossierInFlight.delete(id);
      throw err;
    });

  dossierInFlight.set(id, req);
  return req;
}

export function prefetchDossierDetail(id) {
  if (!id || dossierCache.has(id) || dossierInFlight.has(id)) return;
  loadDossierDetail(id).catch(() => {
    // non-fatal prefetch failure
  });
}
