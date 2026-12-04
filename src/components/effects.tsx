import { useEffect, useRef, useState } from 'react'

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Adds `.in` to every `.reveal` element when it scrolls into view. Elements
 * that enter together come in one after another. Also watches for `.reveal`
 * elements added later (re-renders, hot reload) so nothing stays invisible.
 */
export function useReveal() {
  useEffect(() => {
    const showAll = () => document.querySelectorAll('.reveal:not(.in)').forEach((e) => e.classList.add('in'))
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      showAll()
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        let n = 0
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const el = e.target as HTMLElement
          if (!el.style.transitionDelay) {
            el.style.transitionDelay = `${Math.min(n, 5) * 90}ms`
            // clear it afterwards so hover effects stay instant
            window.setTimeout(() => (el.style.transitionDelay = ''), 1400)
          }
          n++
          el.classList.add('in')
          io.unobserve(el)
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    const observeNew = () => document.querySelectorAll('.reveal:not(.in)').forEach((e) => io.observe(e))
    observeNew()
    const mo = new MutationObserver(observeNew)
    mo.observe(document.body, { childList: true, subtree: true })
    // print / "save as PDF" should never show blank sections
    window.addEventListener('beforeprint', showAll)
    return () => {
      io.disconnect()
      mo.disconnect()
      window.removeEventListener('beforeprint', showAll)
    }
  }, [])
}

/** The id of the section currently in the middle of the screen. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [ids])
  return active
}

/** Scroll-progress bar that writes its transform directly (no re-renders). */
export function useScrollBar() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let queued = false
    const update = () => {
      queued = false
      const max = document.documentElement.scrollHeight - window.innerHeight
      const v = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (ref.current) ref.current.style.transform = `scaleX(${v.toFixed(4)})`
    }
    const on = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])
  return ref
}
