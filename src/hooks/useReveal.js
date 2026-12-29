import { useEffect, useRef } from 'react'

/**
 * Adds `is-revealed` the first time an element enters the viewport, and never
 * takes it off again — content must not fade out when scrolling back up.
 *
 * The class is toggled directly instead of through state: a reveal is a
 * presentational detail, and routing twenty of them through React re-renders
 * the page for nothing.
 */
export const useReveal = ({ threshold = 0.18, rootMargin = '0px 0px -8% 0px' } = {}) => {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.classList.add('is-revealed')
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-revealed')
        observer.disconnect()
      },
      { threshold, rootMargin }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [threshold, rootMargin])

  return ref
}
