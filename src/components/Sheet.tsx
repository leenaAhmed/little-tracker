import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  /** Left out when the form has its own button. */
  action?: string
  disabled?: boolean
  submit: () => void
  close: () => void
  children: ReactNode
}

/** A form that slides up over the screen. */
export function Sheet({ title, action, disabled, submit, close, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    // Tapping outside is a shortcut: Escape and Cancel do the same.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={dialog} onClose={close} onClick={(e) => e.target === dialog.current && close()} aria-labelledby="sheet-title">
      <form onSubmit={(e) => { e.preventDefault(); submit() }}>
        <header>
          <button type="button" className="link" onClick={close}>Cancel</button>
          <h2 id="sheet-title">{title}</h2>
          {action && <button className="link strong" disabled={disabled}>{action}</button>}
        </header>
        {children}
      </form>
    </dialog>
  )
}
