import { useCallback, useEffect, useState } from 'react'

// Not `portfolio-theme`: that key was written on every visit, chosen or not,
// and would keep returning visitors on whatever their OS said back then.
const STORAGE_KEY = 'portfolio-theme-choice'

/** The visitor's own choice if they made one, otherwise dark. */
const detectTheme = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') return stored
  } catch {
    // localStorage can be unavailable (private mode, blocked cookies).
  }

  return 'dark'
}

/** Dark/light theme state, applied to <body>; only a choice is persisted. */
export const useTheme = () => {
  const [theme, setThemeState] = useState(detectTheme)

  useEffect(() => {
    document.body.classList.remove('dark', 'light')
    document.body.classList.add(theme)
    document.documentElement.style.colorScheme = theme
  }, [theme])

  const setTheme = useCallback((next) => {
    setThemeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Persisting the preference is best-effort only.
    }
  }, [])

  const toggleTheme = useCallback(
    () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    [setTheme, theme]
  )

  return { theme, toggleTheme, setTheme }
}
