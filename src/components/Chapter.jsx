import { useReveal } from '../hooks/useReveal'

/**
 * One chapter of the page.
 *
 * Every chapter opens the same way — number, label, title, optional lead —
 * because the roll underneath only reads as a score if the bars are regular.
 * `tone` tints the accents for the whole section.
 */
const Chapter = ({
  id,
  num,
  label,
  title,
  lead,
  tone = 'gold',
  className = '',
  bare = false,
  children,
}) => {
  const headRef = useReveal()

  return (
    <section
      id={bare ? undefined : id}
      className={`chapter ${className}`.trim()}
      data-tone={tone}
    >
      {/* A chapter split across several places only announces itself once. */}
      <header className={`chapter__head reveal ${bare ? 'visually-hidden' : ''}`} ref={headRef}>
        <p className="chapter__label">
          <span className="chapter__num">{num}</span>
          <span className="chapter__rule" aria-hidden="true" />
          {label}
        </p>
        <h2 className="chapter__title">{title}</h2>
        {lead && <p className="chapter__lead">{lead}</p>}
      </header>
      {children}
    </section>
  )
}

export default Chapter
