/** A reminder still goes out this many minutes late, for example after a slow scheduler run. */
const WINDOW = 30

/** "18:30" as minutes of the day. */
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Whether `at`, in minutes of the day, has just come. */
export const isTime = (at: number, now: string) => {
  const late = toMinutes(now) - at
  return late >= 0 && late < WINDOW
}
