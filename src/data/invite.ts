const KEY = 'little:invite'

/** Takes the group code out of an invite link and keeps it until used, as signing in comes first. */
export function captureInvite() {
  const code = new URLSearchParams(location.search).get('join')
  if (!code) return
  localStorage.setItem(KEY, code)
  history.replaceState(null, '', location.pathname)
}
export const inviteCode = () => localStorage.getItem(KEY)
export const clearInvite = () => localStorage.removeItem(KEY)
export const inviteLink = (code: string) => `${location.origin}${location.pathname}?join=${code}`
