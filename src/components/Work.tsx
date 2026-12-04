import { useEffect, useRef, useState } from 'react'
import type { Media, Project } from '../data/portfolio'
import { MediaView } from './MediaView'
import { reducedMotion } from './effects'

/**
 * Projects as large cards that stick and stack as you scroll: each new card
 * slides up over the previous one, which shrinks and dims behind it.
 */
export function Work({ projects }: { projects: Project[] }) {
  const inner = useRef<(HTMLDivElement | null)[]>([])
  const outer = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    if (reducedMotion()) return
    let queued = false
    const update = () => {
      queued = false
      const vh = window.innerHeight
      const sticky = window.matchMedia('(min-width: 768px)').matches
      // read first, then write
      const tops = outer.current.map((el) => el?.getBoundingClientRect().top ?? 0)
      inner.current.forEach((el, i) => {
        if (!el) return
        const next = tops[i + 1]
        if (!sticky || next === undefined) {
          el.style.transform = ''
          el.style.filter = ''
          return
        }
        // how far the next card has slid over this one (0 … 1)
        const over = Math.min(1, Math.max(0, (vh - next) / (vh * 0.8)))
        el.style.transform = `scale(${(1 - over * 0.06).toFixed(4)})`
        el.style.filter = `brightness(${(1 - over * 0.45).toFixed(3)})`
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
    <div className="space-y-8 md:space-y-0">
      {projects.map((p, i) => (
        <div
          key={p.title}
          ref={(el) => {
            outer.current[i] = el
          }}
          className="md:sticky md:pb-10"
          style={{ top: `calc(5.5rem + ${i * 14}px)` }}
        >
          <div
            ref={(el) => {
              inner.current[i] = el
            }}
            className="origin-top will-change-transform"
          >
            <ProjectCard project={p} index={i} />
          </div>
        </div>
      ))}
    </div>
  )
}

function ProjectCard({ project: p, index }: { project: Project; index: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [shot, setShot] = useState(0)
  const media = p.media ?? []
  const cover = media[0]
  const open = () => {
    setShot(0)
    dialog.current?.showModal()
  }

  return (
    <article className="card overflow-hidden shadow-[0_-20px_60px_-30px_rgba(0,0,0,0.8)]" aria-labelledby={`p-${index}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4 sm:px-8">
        <p className="mono text-faint">
          <span className="text-accent">{String(index + 1).padStart(2, '0')}</span> · {p.context} · {p.year}
        </p>
        <p className="mono hidden text-faint sm:block">{p.stack.slice(0, 3).join('  ·  ')}</p>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        <button
          type="button"
          onClick={open}
          className="zoom-card relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-xl border border-line bg-surface-2"
          aria-label={`Open ${p.title} screenshots`}
        >
          <span className="zoom-img absolute inset-0 block">
            {cover ? <Cover media={cover} /> : <span className="grid h-full place-items-center text-3xl font-extrabold text-faint">{p.title}</span>}
          </span>
          {cover && (
            <span className="zoom-overlay">
              <span className="mono rounded-full border border-white/30 bg-black/40 px-4 py-2 text-white">
                View {media.length > 1 ? `${media.length} screenshots` : 'screenshot'} ↗
              </span>
            </span>
          )}
        </button>

        <div className="flex min-w-0 flex-col">
          <h3 id={`p-${index}`} className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {p.title}
          </h3>
          <p className="mono mt-3 text-accent">
            {p.role}
            {p.kind && <span className="text-faint"> · {p.kind}</span>}
          </p>
          <p className="mt-5 leading-relaxed text-muted">{p.description}</p>
          <ul className="mt-5 space-y-2 text-[15px] leading-relaxed">
            {p.highlights.slice(0, 3).map((h) => (
              <li key={h} className="flex gap-3">
                <span aria-hidden className="mt-2.5 h-1 w-3 shrink-0 bg-accent" />
                <span className="text-ink/85">{h}</span>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
            {p.stack.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-3 pt-7">
            <button type="button" onClick={open} className="btn primary">
              Details <span className="arrow">↗</span>
            </button>
            {p.repo ? (
              <a href={p.repo} target="_blank" rel="noreferrer" className="btn">
                Source <span className="arrow">↗</span>
              </a>
            ) : (
              <span className="mono self-center px-2 text-faint">Repo private</span>
            )}
          </div>
        </div>
      </div>

      <ProjectDialog ref={dialog} project={p} shot={shot} setShot={setShot} />
    </article>
  )
}

function Cover({ media }: { media: Media }) {
  return (
    <>
      {media.portrait && <MediaView media={media} decorative className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-md" />}
      <MediaView
        media={media}
        className={`relative h-full w-full ${media.portrait ? 'object-contain' : 'object-cover object-top'}`}
        style={media.zoom ? { transform: `scale(${media.zoom})`, transformOrigin: '50% 5%' } : undefined}
      />
    </>
  )
}

/** Full gallery + all highlights. ←/→ to browse, Esc or click outside to close. */
function ProjectDialog({
  ref,
  project: p,
  shot,
  setShot,
}: {
  ref: React.RefObject<HTMLDialogElement | null>
  project: Project
  shot: number
  setShot: (n: number | ((n: number) => number)) => void
}) {
  const media = p.media ?? []
  const current = media[shot]
  const go = (d: number) => setShot((i) => (i + d + media.length) % media.length)

  useEffect(() => {
    const el = ref.current
    if (!el || media.length < 2) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  })

  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      aria-labelledby={`dlg-${p.title}`}
      className="m-auto max-h-[92vh] w-[min(1120px,94vw)] bg-transparent p-0 text-ink backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="card flex max-h-[92vh] flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <h3 id={`dlg-${p.title}`} className="text-lg font-semibold">
            {p.title}
          </h3>
          <button type="button" onClick={close} className="mono rounded-md px-2 py-1 text-faint hover:text-ink" aria-label="Close">
            Close ✕
          </button>
        </div>

        <div className={`grid overflow-y-auto ${media.length ? 'lg:grid-cols-[1.5fr_1fr]' : ''}`}>
          {media.length > 0 && current && (
            <div className="min-w-0 border-b border-line p-5 lg:border-b-0 lg:border-r">
              <div className={`relative overflow-hidden rounded-lg border border-line ${current.portrait ? 'bg-white' : 'bg-surface-2'}`}>
                <MediaView
                  key={current.src}
                  media={current}
                  className={current.portrait ? 'mx-auto block h-[min(60vh,620px)] w-auto' : 'block h-auto w-full'}
                />
                {media.length > 1 && (
                  <>
                    <button type="button" onClick={() => go(-1)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80" aria-label="Previous screenshot">
                      ←
                    </button>
                    <button type="button" onClick={() => go(1)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80" aria-label="Next screenshot">
                      →
                    </button>
                  </>
                )}
              </div>
              <p className="mono mt-3 text-faint">
                {current.caption} {media.length > 1 && `· ${shot + 1}/${media.length}`}
              </p>
              {media.length > 1 && (
                <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Screenshots">
                  {media.map((m, i) => (
                    <li key={m.src}>
                      <button
                        type="button"
                        onClick={() => setShot(i)}
                        aria-label={`Show ${m.caption ?? `screenshot ${i + 1}`}`}
                        aria-pressed={i === shot}
                        className={`block aspect-video w-full overflow-hidden rounded-md border ${m.portrait ? 'bg-white' : 'bg-surface-2'} ${
                          i === shot ? 'border-accent' : 'border-line opacity-60 hover:opacity-100'
                        }`}
                      >
                        <MediaView media={m} decorative className={`h-full w-full ${m.portrait ? 'object-contain' : 'object-cover object-top'}`} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="min-w-0 p-6">
            <p className="mono text-faint">
              {p.context} · {p.year}
            </p>
            <p className="mono mt-2 text-accent">{p.role}</p>
            <p className="mt-4 leading-relaxed text-muted">{p.description}</p>
            <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden className="mt-2.5 h-1 w-3 shrink-0 bg-accent" />
                  {h}
                </li>
              ))}
            </ul>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
              {p.stack.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
            {(p.live || p.repo) && (
              <div className="mt-6 flex flex-wrap gap-3">
                {p.live && (
                  <a href={p.live} target="_blank" rel="noreferrer" className="btn primary">
                    Live demo <span className="arrow">↗</span>
                  </a>
                )}
                {p.repo && (
                  <a href={p.repo} target="_blank" rel="noreferrer" className="btn">
                    Source code <span className="arrow">↗</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
