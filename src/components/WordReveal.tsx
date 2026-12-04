import { useEffect, useRef } from 'react'
import { reducedMotion } from './effects'

/**
 * A big statement whose words light up one by one as you scroll through it.
 * Prefix a word with ^ to make it bold, e.g. "I build ^APIs".
 */
export function WordReveal({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const words = text.split(' ')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const spans = [...el.querySelectorAll<HTMLSpanElement>('[data-w]')]
    if (reducedMotion()) {
      spans.forEach((s) => (s.style.opacity = '1'))
      return
    }
    let queued = false
    const update = () => {
      queued = false
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 when the paragraph's top reaches 85% of the screen, 1 when its bottom reaches 55%
      const start = vh * 0.85
      const end = vh * 0.55
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height)))
      const lit = p * (spans.length + 2)
      spans.forEach((s, i) => {
        s.style.opacity = Math.min(1, Math.max(0.14, lit - i)).toFixed(2)
      })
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

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text.replace(/\^/g, '')}</span>
      <span aria-hidden>
        {words.map((w, i) => {
          const bold = w.startsWith('^')
          return (
            <span key={i} data-w className={`transition-opacity duration-300 ${bold ? 'font-extrabold' : 'font-extralight'}`} style={{ opacity: 0.14 }}>
              {bold ? w.slice(1) : w}{' '}
            </span>
          )
        })}
      </span>
    </p>
  )
}
