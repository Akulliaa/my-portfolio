/**
 * Two architectures over one set of facts.
 *
 * These are not themes. Each one is a different *shape* of site — a different
 * navigation model, a different reading direction, a different idea of what a
 * page is — wrapped around the same six chapters, the same data file and the
 * same honesty rules.
 *
 *   score    A document. Vertical, editorial, chapter by chapter. Ink and
 *            lantern gold, a piano roll running behind the name.
 *
 *   travel   A journey. Ten stops on a line through a landscape, and a camera
 *            that flies between them. This is the site a visitor lands on;
 *            `score` is the alternative, one click away in the header.
 *
 * Two earlier shells were cut. `atlas` travelled sideways through an ink
 * landscape — sideways travel as the primary navigation was hard to read and
 * hard to use, so do not bring horizontal scrolling back as a site-wide
 * navigation model. `monitor` was a terminal with a working command line; it
 * was replaced by `travel` because it was text on text, and this page needs
 * one architecture that hits before it is read.
 *
 * `defaultTheme` is applied when the variant is picked; the day/night toggle
 * still works afterwards.
 */
export const VARIANTS = [
  { id: 'travel', defaultTheme: 'dark' },
  { id: 'score', defaultTheme: 'dark' },
]

export const VARIANT_IDS = VARIANTS.map((variant) => variant.id)

export const DEFAULT_VARIANT = 'travel'
