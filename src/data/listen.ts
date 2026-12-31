import { quiet } from './sound.ts'

/** The parts of the browser's speech recognition used here; TypeScript doesn't know it. */
interface Recognition {
  lang: string
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type Maker = new () => Recognition

const maker = () => {
  const w = window as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canListen = () => !!maker()

export type SpokenLanguage = 'ar' | 'en'
const KEY = 'little:speak'
export const spokenLanguage = () => (localStorage.getItem(KEY) as SpokenLanguage | null) ?? 'ar'
export const rememberLanguage = (l: SpokenLanguage) => localStorage.setItem(KEY, l)

// Only iPhone and iPad have navigator.standalone. Their Arabic is listed as Saudi, not Egyptian.
const code = (l: SpokenLanguage) => (l === 'en' ? 'en-US' : 'standalone' in navigator ? 'ar-SA' : 'ar-EG')

/** Some iPhone versions open the microphone and then never answer. */
const SILENCE = 9000

export type Problem = 'blocked' | 'nothing' | 'failed'

/**
 * Listens to one sentence. onText gets everything heard so far, onEnd comes once.
 * Returns stop, which keeps what was heard, and cancel, after which nothing more is reported.
 */
export function listen(language: SpokenLanguage, onText: (text: string) => void, onEnd: (problem?: Problem) => void) {
  const recognition = new (maker()!)()
  let over = false
  let heard = false
  const finish = (problem?: Problem) => {
    if (over) return
    over = true
    clearTimeout(timer)
    onEnd(heard ? undefined : problem)
  }
  const timer = setTimeout(() => {
    if (heard) return
    finish('nothing')
    recognition.abort()
  }, SILENCE)

  recognition.lang = code(language)
  recognition.interimResults = true
  recognition.onresult = ({ results }) => {
    if (over) return
    heard = true
    onText(Array.from(results, (r) => r[0].transcript.trim()).join(' '))
  }
  recognition.onerror = ({ error }) => finish(error === 'not-allowed' ? 'blocked' : error === 'no-speech' ? 'nothing' : 'failed')
  recognition.onend = () => finish('nothing')
  quiet()
  try {
    recognition.start()
  } catch (e) {
    console.warn(e)
    // Reported after this returns, like every other ending.
    setTimeout(() => finish('failed'))
  }
  return {
    stop: () => recognition.stop(),
    cancel: () => {
      over = true
      clearTimeout(timer)
      recognition.abort()
    },
  }
}
