const STORAGE_KEY = 'taskify_preferences';

export const ACCENT_COLORS = [
  { id: 'indigo', label: 'Indigo', value: '#4f46e5', dark: '#3730a3', light: '#eef2ff' },
  { id: 'blue', label: 'Blue', value: '#2563eb', dark: '#1d4ed8', light: '#eff6ff' },
  { id: 'green', label: 'Green', value: '#16a34a', dark: '#15803d', light: '#ecfdf5' },
  { id: 'pink', label: 'Pink', value: '#ec4899', dark: '#be185d', light: '#fdf2f8' },
  { id: 'orange', label: 'Orange', value: '#ea580c', dark: '#c2410c', light: '#fff7ed' },
  { id: 'teal', label: 'Teal', value: '#0d9488', dark: '#0f766e', light: '#f0fdfa' },
];

export const DEFAULT_PREFERENCES = {
  language: 'English',
  timeFormat: '12-hour',
  theme: 'light',
  accent: 'indigo',
};

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
  applyPreferences(prefs);
}

export function applyPreferences(prefs = loadPreferences()) {
  const root = document.documentElement;
  const resolvedTheme =
    prefs.theme === 'system'
      ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : prefs.theme;

  root.setAttribute('data-theme', resolvedTheme || 'light');

  const accent = ACCENT_COLORS.find((c) => c.id === prefs.accent) || ACCENT_COLORS[0];
  root.style.setProperty('--green', accent.value);
  root.style.setProperty('--green-dark', accent.dark);
  root.style.setProperty('--green-light', resolvedTheme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : accent.light);
}
