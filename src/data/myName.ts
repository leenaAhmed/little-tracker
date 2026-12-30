const KEY = 'little:my-name'

/** The name last used in a group, to fill in next time. */
export const myName = () => localStorage.getItem(KEY) ?? ''
export const rememberMyName = (name: string) => localStorage.setItem(KEY, name)
