import { useEffect, useState } from 'react'

/**
 * Which chapter the reader is currently in, for the side rail.
 *
 * Uses a band across the middle of the viewport rather than a threshold, so a
 * short chapter between two tall ones still becomes active, and the rail never
 * flickers between two neighbours at a boundary.
 */
export const useActiveChapter = (ids) => {
  const [active, setActive] = useState(ids[0])

  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((element) => element !== null)
    if (!sections.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.01, 0.5, 1] }
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [ids])

  return active
}
