export type Theme = 'light' | 'dark' | 'auto'

const KEY = 'little:theme'
const system = matchMedia('(prefers-color-scheme: dark)')

export const theme = () => (localStorage.getItem(KEY) as Theme | null) ?? 'light'

/** index.html does the same before the first paint, so opening in the dark never flashes white. */
function apply() {
  const dark = theme() === 'dark' || (theme() === 'auto' && system.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  // The phone's status bar.
  document.querySelector('meta[name="theme-color"]')!.setAttribute('content', dark ? '#17201d' : '#f8f6f1')
}

export function setTheme(next: Theme) {
  localStorage.setItem(KEY, next)
  apply()
}

/** Follows the phone while set to auto. */
export function startTheme() {
  apply()
  system.addEventListener('change', apply)
}
