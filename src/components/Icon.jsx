/**
 * The handful of icons the page uses, inline.
 *
 * An icon font or an icon package would be a network request and a few dozen
 * kilobytes for eleven glyphs. These are drawn on the same 24-unit grid with
 * the same stroke weight so they sit together.
 */

const PATHS = {
  soundOn: (
    <>
      <path d="M4 9v6h3.5L13 19V5L7.5 9H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19.5 6a9 9 0 0 1 0 12" />
    </>
  ),
  soundOff: (
    <>
      <path d="M4 9v6h3.5L13 19V5L7.5 9H4z" />
      <path d="m17 9.5 4 5M21 9.5l-4 5" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M19.1 4.9l-1.5 1.5M6.4 17.6l-1.5 1.5" />
    </>
  ),
  menu: <path d="M3.5 7h17M3.5 12h17M3.5 17h17" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
  download: <path d="M12 4v11m0 0 4-4m-4 4-4-4M4.5 19h15" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  award: (
    <>
      <circle cx="12" cy="9" r="5.2" />
      <path d="m8.4 13.4-1.4 7 5-2.6 5 2.6-1.4-7" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m3.8 7 8.2 6 8.2-6" />
    </>
  ),
  github: (
    <path d="M9.5 20.5c-4 1.2-4-2.2-5.5-2.7m11 4.2v-3.4a2.9 2.9 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.5 3.5 5.5 3.8 5.5 3.8a4.3 4.3 0 0 0-.1 3.2A4.7 4.7 0 0 0 4 10.3c0 4.6 2.8 5.6 5.5 6a2.9 2.9 0 0 0-.8 2.2v3.5" />
  ),
  linkedin: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
      <path d="M8 10.5V16M8 7.6v.1M12 16v-3.2a1.8 1.8 0 0 1 3.6 0V16" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s6.5-5.6 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </>
  ),
  phone: (
    <path d="M7 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5 5.7 2 2 0 0 1 7 3.5z" />
  ),
}

const Icon = ({ name, size = 18, className = '' }) => (
  <svg
    className={`icon ${className}`.trim()}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {PATHS[name]}
  </svg>
)

export default Icon
