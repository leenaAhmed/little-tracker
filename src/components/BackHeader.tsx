import { Icon } from './Icon'

/** The top of a page opened from another one. */
export const BackHeader = ({ title, back }: { title: string; back: () => void }) => (
  <header className="top back">
    <button className="round" aria-label="Back" onClick={back}><Icon name="left" /></button>
    <h1>{title}</h1>
  </header>
)
