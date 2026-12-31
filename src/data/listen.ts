import { quiet } from './sound.ts'

/** The parts of the browser's speech recognition used here; TypeScript doesn't know it. */
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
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
const FIRST_WORD = 12_000
/** Left open and forgotten. */
const LAST_WORD = 45_000
/** A phone that ends a turn this fast, again and again, won't listen any more. */
const TOO_FAST = 400

export type Problem = 'blocked' | 'nothing' | 'failed'

/**
 * Listens until stopped. Phones end a turn at every pause, so each time a new one starts and adds to the text.
 * onText gets everything heard so far, onEnd comes once.
 * Returns stop, which keeps what was heard, and cancel, after which nothing more is reported.
 */
export function listen(language: SpokenLanguage, onText: (text: string) => void, onEnd: (problem?: Problem) => void) {
  let turn: Recognition | undefined
  let over = false
  let stopping = false
  let fast = 0
  /** Text of the turns that ended, and of the one going on. */
  let kept = ''
  let current = ''
  let timer: ReturnType<typeof setTimeout>

  const finish = (problem?: Problem) => {
    if (over) return
    over = true
    clearTimeout(timer)
    turn?.abort()
    onEnd(kept || current ? undefined : problem)
  }
  const wait = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => finish('nothing'), ms)
  }

  const next = () => {
    const began = Date.now()
    const recognition = new (maker()!)()
    turn = recognition
    recognition.lang = code(language)
    recognition.interimResults = true
    // Android repeats words when this is on.
    recognition.continuous = !/android/i.test(navigator.userAgent)
    recognition.onresult = ({ results }) => {
      if (over || turn !== recognition) return
      current = Array.from(results, (r) => r[0].transcript.trim()).join(' ')
      if (!stopping) wait(LAST_WORD)
      onText([kept, current].filter(Boolean).join(' '))
    }
    recognition.onerror = ({ error }) => {
      if (turn !== recognition) return
      if (error === 'not-allowed') finish('blocked')
      // A pause: the end that follows starts the next turn.
      else if (error !== 'no-speech' && error !== 'aborted') finish('failed')
    }
    recognition.onend = () => {
      if (over || turn !== recognition) return
      fast = current || Date.now() - began > TOO_FAST ? 0 : fast + 1
      kept = [kept, current].filter(Boolean).join(' ')
      current = ''
      if (stopping) finish('nothing')
      else if (fast > 2) finish('failed')
      else next()
    }
    try {
      recognition.start()
    } catch (e) {
      console.warn(e)
      // Reported after this returns, like every other ending.
      setTimeout(() => finish('failed'))
    }
  }

  quiet()
  wait(FIRST_WORD)
  next()
  return {
    stop: () => {
      stopping = true
      // The last words may still be on their way, but a phone that never answers must not keep the button on.
      wait(1500)
      turn?.stop()
    },
    cancel: () => {
      over = true
      clearTimeout(timer)
      turn?.abort()
    },
  }
}
