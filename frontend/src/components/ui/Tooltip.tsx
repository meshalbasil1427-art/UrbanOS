import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react'

interface TooltipProps {
  content: string
  children: ReactElement<{ 'aria-describedby'?: string }>
}

/**
 * Accessible tooltip — shows on hover AND focus (never hover-only), closes
 * on Escape or blur. Wraps a single focusable child and wires
 * `aria-describedby` to the tooltip text automatically.
 */
export function Tooltip({ content, children }: TooltipProps) {
  const [open, setOpen] = useState(false)
  const id = useId()

  if (!isValidElement(children)) return children as ReactNode

  const trigger = cloneElement(children, {
    'aria-describedby': id,
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    },
  } as Record<string, unknown>)

  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      {trigger}
      {open ? (
        <span
          id={id}
          role="tooltip"
          className="rased-tooltip"
          style={{ insetInlineStart: 0, top: 'calc(100% + 6px)' }}
        >
          {content}
        </span>
      ) : null}
    </span>
  )
}
