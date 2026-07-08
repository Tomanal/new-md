// Single source of truth for the app theme (light / dark / follow-system).
// Consumed by main.tsx (pre-paint boot), the app store, and the Settings panel.

export type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'newmd-theme'

export function getStoredMode(): ThemeMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    /* localStorage unavailable */
  }
  return 'system'
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
}

/** Resolve a mode to a concrete boolean (dark = true). */
export function resolveIsDark(mode: ThemeMode): boolean {
  return mode === 'dark' || (mode === 'system' && systemPrefersDark())
}

/** Toggle the `dark` class on <html> and persist the native window bg for next launch. */
export function applyThemeClass(isDark: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark)
  }
  // Best-effort: let the main process remember the theme so the next cold start
  // paints the window with the right background color (no white flash).
  try {
    ;(window as unknown as { electronAPI?: { setNativeTheme?: (d: boolean) => void } }).electronAPI?.setNativeTheme?.(isDark)
  } catch {
    /* not in Electron */
  }
}

/** Persist the chosen mode and apply it immediately. Returns the resolved isDark. */
export function setThemeMode(mode: ThemeMode): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    /* ignore */
  }
  const isDark = resolveIsDark(mode)
  applyThemeClass(isDark)
  return isDark
}

/** Apply the persisted theme without rewriting storage. Call this before first paint. */
export function applyStoredTheme(): boolean {
  const isDark = resolveIsDark(getStoredMode())
  applyThemeClass(isDark)
  return isDark
}

/** Subscribe to OS theme changes; the callback fires only while the app is in `system` mode. */
export function watchSystemTheme(onChange: (isDark: boolean) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = (e: MediaQueryListEvent) => {
    if (getStoredMode() === 'system') onChange(e.matches)
  }
  mql.addEventListener('change', handler)
  return () => mql.removeEventListener('change', handler)
}
