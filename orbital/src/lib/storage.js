/** Accès sûr au stockage local (navigation privée, quota plein…). */

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

/** Identifiant de session local, non personnel (aucun envoi vers un serveur). */
export function sessionId() {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `OM-${random.replace(/-/g, '').slice(0, 4).toUpperCase()}-${random.replace(/-/g, '').slice(4, 8).toUpperCase()}`;
}
