/**
 * Date helpers for the trace and the case studies.
 *
 * Dates are stored as `YYYY` or `YYYY-MM` strings rather than Date objects:
 * the data is about months, never days, and a Date would silently drag a
 * timezone into a timeline that has no business having one.
 */

/** `YYYY-MM` or `YYYY` to a float year, so 2023-07 is 2023.5. */
export const toYear = (value) => {
  if (!value) return null
  const [year, month] = value.split('-')
  return Number(year) + (month ? (Number(month) - 1) / 12 : 0)
}

/** Position of a date inside a range, clamped to [0, 1]. */
export const fractionIn = (value, range) => {
  const start = toYear(range.start)
  const end = toYear(range.end)
  const at = value === null ? toYear(range.end) : toYear(value)
  return Math.min(1, Math.max(0, (at - start) / (end - start)))
}

/**
 * A piecewise-linear time scale: everything before `pivot` is compressed into
 * `pivotAt` of the width, everything after gets the rest.
 *
 * On a straight axis the last eighteen months — which hold the two projects
 * worth reading about — came out as slivers too narrow to label, while two
 * years of preparatory classes took a quarter of the chart. The year ticks are
 * drawn with the same scale, so the compression is visible rather than hidden.
 */
export const makeScale = (range) => {
  const start = toYear(range.start)
  const end = toYear(range.end)
  const pivot = range.pivot ? toYear(range.pivot) : null
  const pivotAt = range.pivotAt ?? 0.5

  if (pivot === null) return (value) => fractionIn(value, range)

  return (value) => {
    const at = value === null ? end : toYear(value)
    const position =
      at <= pivot
        ? ((at - start) / (pivot - start)) * pivotAt
        : pivotAt + ((at - pivot) / (end - pivot)) * (1 - pivotAt)
    return Math.min(1, Math.max(0, position))
  }
}

const monthFormatters = new Map()

const monthFormatter = (locale) => {
  const hit = monthFormatters.get(locale)
  if (hit) return hit
  const fmt = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' })
  monthFormatters.set(locale, fmt)
  return fmt
}

/** "Jun 2026" / "juin 2026". Years without a month stay bare. */
export const formatMonth = (value, locale) => {
  if (!value) return ''
  const [year, month] = value.split('-')
  if (!month) return year
  return monthFormatter(locale).format(new Date(Number(year), Number(month) - 1, 1))
}

/** "Jun 2026 – Dec 2026", or "Jun 2026 – ongoing" when `end` is null. */
export const formatPeriod = (start, end, locale, ongoing) => {
  const from = formatMonth(start, locale)
  if (!end) return `${from} – ${ongoing}`
  const to = formatMonth(end, locale)
  return from === to ? from : `${from} – ${to}`
}
