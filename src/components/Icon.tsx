const PATHS = {
  check: 'M4 12.5l5 5L20 6.5',
  bell: 'M6 16.5v-6a6 6 0 0112 0v6l1.5 1.5h-15zM10 21h4',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
