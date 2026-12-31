const KEY = 'little:sound'

export const soundOn = () => localStorage.getItem(KEY) !== 'off'
export const setSound = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off')

let audio: AudioContext | undefined

/** Two soft rising notes for a finished step. Made here, so there is no file to load. Call from a tap: phones allow sound only then. */
export function chime() {
  if (!soundOn() || !('AudioContext' in window)) return
  try {
    // Plays over music or Quran instead of stopping it, and respects the silent switch.
    mixing('ambient')
    audio ??= new AudioContext()
    // iPhone pauses it when the app goes to the background.
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    note(audio, 659.25, 0)
    note(audio, 987.77, 0.09)
  } catch (e) {
    // A missing sound must never stop the step from being saved.
    console.warn(e)
  }
}

const mixing = (type: 'ambient' | 'auto') => {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

/** Lets go of the sound before the microphone opens: iPhone may hear nothing while a page holds it. */
export function quiet() {
  mixing('auto')
  void audio?.close().catch(() => {})
  audio = undefined
}

function note(ctx: AudioContext, pitch: number, delay: number) {
  const at = ctx.currentTime + delay
  const tone = ctx.createOscillator()
  const volume = ctx.createGain()
  tone.frequency.value = pitch
  volume.gain.setValueAtTime(0, at)
  volume.gain.linearRampToValueAtTime(0.16, at + 0.012)
  volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.45)
  tone.connect(volume).connect(ctx.destination)
  tone.start(at)
  tone.stop(at + 0.5)
}
