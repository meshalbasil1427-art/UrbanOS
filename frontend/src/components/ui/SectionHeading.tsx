import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  eyebrow?: string
  description?: ReactNode
  as?: 'h1' | 'h2' | 'h3'
  className?: string
}

/** Consistent heading + optional eyebrow/description block for panel and view sections. */
export function SectionHeading({
  title,
  eyebrow,
  description,
  as: Heading = 'h2',
  className,
}: SectionHeadingProps) {
  return (
    <div className={className}>
      {eyebrow ? <span className="rased-section-heading__eyebrow">{eyebrow}</span> : null}
      <Heading className="rased-section-heading__title">{title}</Heading>
      {description ? (
        <p className="rased-section-heading__description">{description}</p>
      ) : null}
    </div>
  )
}
