import { CHAPTERS, PROJECTS, SOURCE_LABELS } from './portfolio'

/**
 * The stops of the `travel` shell: every chapter, except that Work becomes one
 * stop per project. In a single scrolling panel the first project hid the
 * other four.
 */
export const TRAVEL_STOPS = CHAPTERS.flatMap((chapter) =>
  chapter.id === 'work'
    ? PROJECTS.map((project, i) => ({
        key: project.id,
        chapter: 'work',
        part: project.id,
        num: `${chapter.num} · ${i + 1}/${PROJECTS.length}`,
        tone: project.tone,
        short: SOURCE_LABELS[project.id],
      }))
    : [{ key: chapter.id, chapter: chapter.id, num: chapter.num, tone: chapter.tone }]
)
