/** A person's first letter in a circle. The name is always written next to it. */
export const Face = ({ name, me }: { name: string; me?: boolean }) => <span className={`face${me ? ' me' : ''}`} aria-hidden="true">{[...name][0]?.toUpperCase()}</span>
