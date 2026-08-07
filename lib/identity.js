// Shared guest identity (name + color) for a browser tab.
// Used by presence, chat, and live cursors so a person looks the same everywhere.
const KEY = 'whiteboard_identity';

export const IDENTITY_COLORS = [
  '#7c3aed', '#ec4899', '#06b6d4', '#f59e0b',
  '#ef4444', '#22c55e', '#6366f1', '#f97316',
  '#d946ef', '#14b8a6', '#eab308', '#0ea5e9',
  '#e11d48', '#84cc16', '#a855f7', '#fb7185',
];

function randomName() {
  return 'Guest ' + Math.floor(1000 + Math.random() * 9000);
}

function randomColor() {
  return IDENTITY_COLORS[Math.floor(Math.random() * IDENTITY_COLORS.length)];
}

export function getIdentity() {
  if (typeof window === 'undefined') return { name: 'Guest', color: IDENTITY_COLORS[0] };
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fall through to generating a fresh one
  }
  const identity = { name: randomName(), color: randomColor() };
  sessionStorage.setItem(KEY, JSON.stringify(identity));
  return identity;
}

export function setIdentity(next) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('identity-change', { detail: next }));
}

// Deterministic fallback color for names we don't have a live color for
// (e.g. chat history loaded from the database, which predates this feature).
export function colorForName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return IDENTITY_COLORS[hash % IDENTITY_COLORS.length];
}

export function initials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
