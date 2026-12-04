import { useEffect, useRef, useState } from 'react'
import { Backdrop } from './components/Backdrop'
import { WordReveal } from './components/WordReveal'
import { Work } from './components/Work'
import { reducedMotion, useActiveSection, useReveal, useScrollBar } from './components/effects'
import { tap } from './components/sfx'
import { certifications, education, featured, others, profile, skills } from './data/portfolio'
import type { Certification } from './data/portfolio'

const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'skills', label: 'Skills' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]
const NAV_IDS = NAV.map((n) => n.id)

export default function App() {
  useReveal()
  // subtle "tap" sound on links and buttons
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest('a, button')
      if (el) tap(el.classList.contains('primary'))
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return (
    <>
      <Backdrop />
      <a
        href="#work"
        className="mono sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:bg-ink focus:px-3 focus:py-2 focus:text-bg"
      >
        Skip to work
      </a>
      <Header />
      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <Hero />
        <Statement />
        <Work_ />
        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  )
}

/* ───────────────────────── Header ───────────────────────── */

function Header() {
  const bar = useScrollBar()
  const active = useActiveSection(NAV_IDS)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? 'border-b border-line bg-bg/85 backdrop-blur-md' : 'border-b border-transparent'}`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-3" aria-label="Back to top">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-ink text-sm font-extrabold text-bg">JQ</span>
          <span className="hidden text-sm font-medium sm:inline">{profile.name}</span>
        </a>

        <div className="flex items-center gap-6">
          <nav aria-label="Sections" className="hidden md:block">
            <ul className="mono flex gap-7">
              {NAV.map((n) => (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    aria-current={active === n.id ? 'true' : undefined}
                    className={`transition-colors hover:text-ink ${active === n.id ? 'text-ink' : 'text-faint'}`}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-md border border-line-2 md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label="Menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Sections" className="border-t border-line md:hidden">
          <ul className="mono px-5 py-2">
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={() => setOpen(false)} className="block py-3 text-muted">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="absolute inset-x-0 -bottom-px h-px" aria-hidden>
        <div ref={bar} className="h-full origin-left bg-accent will-change-transform" style={{ transform: 'scaleX(0)' }} />
      </div>
    </header>
  )
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark')
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem('theme', next)
        } catch {
          /* ignore */
        }
        window.dispatchEvent(new Event('themechange'))
        setTheme(next)
      }}
      aria-label={`Switch to ${next} mode`}
      className="relative flex h-9 w-[4.25rem] items-center rounded-full border border-line-2 px-1"
    >
      <span
        aria-hidden
        className="absolute h-7 w-7 rounded-full bg-ink transition-transform duration-300"
        style={{ transform: theme === 'light' ? 'translateX(1.9rem)' : 'none' }}
      />
      <span aria-hidden className={`relative grid w-7 place-items-center text-sm transition-colors ${theme === 'dark' ? 'text-bg' : 'text-faint'}`}>
        ☾
      </span>
      <span aria-hidden className={`relative ml-auto grid w-7 place-items-center text-sm transition-colors ${theme === 'light' ? 'text-bg' : 'text-faint'}`}>
        ☀
      </span>
    </button>
  )
}

/* ───────────────────────── Sections ───────────────────────── */

function Heading({ id, kicker, thin, bold }: { id: string; kicker: string; thin: string; bold: string }) {
  return (
    <div className="reveal mb-14">
      <p className="kicker">{kicker}</p>
      <h2 id={`${id}-title`} className="display mt-6 text-[clamp(2.6rem,7vw,5.5rem)]">
        <span className="block font-extralight">{thin}</span>
        <span className="block font-extrabold">{bold}</span>
      </h2>
    </div>
  )
}

function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col justify-center pb-24 pt-28">
      <p className="mono fade-in flex items-center gap-3 text-ok" style={{ animationDelay: '0.1s' }}>
        <span className="pulse inline-block h-2 w-2 rounded-full bg-ok" aria-hidden />
        {profile.status}
      </p>
      <p className="mono fade-in mt-10 text-faint" style={{ animationDelay: '0.2s' }}>
        Hi, I'm
      </p>
      <h1 className="display mt-4">
        <span className="sr-only">{profile.name}</span>
        <span aria-hidden className="rise-mask">
          <span className="rise text-[clamp(2.4rem,8.2vw,7rem)] font-extrabold" style={{ animationDelay: '0.25s' }}>
            Jazpher Neil P.
          </span>
        </span>
        <span aria-hidden className="rise-mask">
          <span className="rise text-[clamp(3rem,10.5vw,9rem)] font-extrabold" style={{ animationDelay: '0.4s' }}>
            Quirante<span className="text-accent">.</span>
          </span>
        </span>
      </h1>
      <p className="fade-in mt-9 max-w-2xl font-mono text-[0.8rem] uppercase leading-[2] tracking-[0.18em] text-muted" style={{ animationDelay: '0.7s' }}>
        I'm a 4th-year IT student at CIT‑U who builds full-stack web platforms, Android apps and games.
      </p>
      <div className="fade-in mt-10 flex flex-wrap gap-3" style={{ animationDelay: '0.85s' }}>
        <a href="#work" className="btn primary">
          View my work <span className="arrow">↗</span>
        </a>
        {profile.links.resume ? (
          <a href={profile.links.resume} target="_blank" rel="noreferrer" className="btn">
            Résumé <span className="arrow">↗</span>
          </a>
        ) : (
          <a href="#contact" className="btn">
            Contact <span className="arrow">↗</span>
          </a>
        )}
      </div>

      <a href="#about-statement" className="mono absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-faint sm:flex" aria-label="Scroll down">
        Scroll
        <span className="cue-line" aria-hidden />
      </a>
    </section>
  )
}

/** Big statement that lights up word by word as you scroll, plus quick numbers. */
function Statement() {
  const skillCount = skills.reduce((n, g) => n + g.items.length, 0)
  const stats: [number, string, string][] = [
    [featured.length, '', 'Featured projects'],
    [certifications.length, '', 'Certifications & courses'],
    [skillCount, '', 'Tools & languages'],
    [4, 'th', 'Year of BS IT'],
  ]
  return (
    <section id="about-statement" className="py-24 sm:py-32">
      <p className="kicker reveal">What I do</p>
      <WordReveal
        className="display mt-8 text-[clamp(1.9rem,4.6vw,3.9rem)] leading-[1.08]"
        text="I build software end to end. I ^design ^the ^database, ^build ^and ^secure ^the ^API, and ^ship ^the ^web ^or ^mobile ^app on top of it."
      />
      <dl className="mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        {stats.map(([n, suffix, label]) => (
          <div key={label} className="reveal bg-bg px-6 py-7">
            <dd className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              <CountUp to={n} />
              {suffix && <span className="text-2xl">{suffix}</span>}
            </dd>
            <dt className="mono mt-3 text-faint">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Counts up from 0 the first time it scrolls into view. */
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(() => (reducedMotion() ? to : 0))
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1200)
        setN(Math.round(to * (1 - (1 - p) ** 3)))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])
  return <span ref={ref}>{n}</span>
}

function Work_() {
  return (
    <section id="work" aria-labelledby="work-title" className="pb-28 pt-10">
      <Heading id="work" kicker={`Selected work · ${featured.length} projects`} thin="Things I've" bold="Built." />
      <Work projects={featured} />
    </section>
  )
}

// Skills I've actually used in the projects above are highlighted.
const USED = new Set(
  [...featured, ...others]
    .flatMap((p) => p.stack)
    .map((s) => (s === 'JS' ? 'JavaScript' : s))
    .concat(['REST APIs', 'JWT / OAuth', 'Git', 'GitHub', 'HTML', 'CSS']),
)

function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="pb-28">
      <Heading id="skills" kicker="Toolbox" thin="The stack" bold="I work with." />
      <p className="mono reveal -mt-6 mb-10 flex flex-wrap gap-6 text-faint">
        <span className="flex items-center gap-2">
          <span className="chip on px-1.5 py-0">■</span> Used in my projects
        </span>
        <span className="flex items-center gap-2">
          <span className="chip px-1.5 py-0">■</span> Familiar
        </span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((g, gi) => (
          <div key={g.group} className="card reveal p-6" style={{ transitionDelay: `${(gi % 3) * 80}ms` }}>
            <h3 className="mono text-faint">
              <span className="text-accent">{String(gi + 1).padStart(2, '0')}</span> · {g.group}
            </h3>
            <ul className="mt-5 flex flex-wrap gap-2">
              {g.items.map((s) => (
                <li key={s} className={`chip ${USED.has(s) ? 'on' : ''}`}>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

function About() {
  const { email, linkedin, github } = profile.links
  const college = education[0]
  const coursework = [
    'Object-oriented programming (Java)',
    'Web development & information management',
    'Application development & systems integration',
    'Mobile app development (Android)',
    'Capstone project',
  ]
  return (
    <section id="about" aria-labelledby="about-title" className="pb-28">
      <Heading id="about" kicker="About" thin="A bit" bold="About me." />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card reveal p-7 sm:p-9">
          <div className="space-y-5 text-[17px] leading-relaxed text-ink/90">
            {profile.about.map((para) => (
              <p key={para.slice(0, 24)}>{para}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {email && (
              <a href={`mailto:${email}`} className="btn">
                Email <span className="arrow">↗</span>
              </a>
            )}
            {linkedin && (
              <a href={linkedin} target="_blank" rel="noreferrer" className="btn">
                LinkedIn <span className="arrow">↗</span>
              </a>
            )}
            <a href={github} target="_blank" rel="noreferrer" className="btn">
              GitHub <span className="arrow">↗</span>
            </a>
          </div>
        </div>

        <div className="card reveal p-7 sm:p-9">
          <p className="mono text-faint">Education</p>
          <h3 className="mt-4 text-2xl font-semibold leading-snug tracking-tight">Bachelor of Science in Information Technology</h3>
          <dl className="mt-6 space-y-4 border-t border-line pt-6">
            {(
              [
                ['School', college.school],
                ['Standing', 'Fourth-year student'],
                ['Academic years', college.years],
                ['Based in', profile.location],
                ['Seeking', 'OJT / internship placement'],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="mono text-faint">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="card reveal p-7 sm:p-9">
          <p className="mono text-faint">Coursework</p>
          <ul className="mt-5 space-y-3">
            {coursework.map((c) => (
              <li key={c} className="flex gap-3">
                <span aria-hidden className="text-accent">
                  /
                </span>
                {c}
              </li>
            ))}
          </ul>
        </div>
        <Certifications />
      </div>
    </section>
  )
}

function Certifications() {
  const viewer = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState<Certification | null>(null)
  const show = (c: Certification) => {
    setOpen(c)
    viewer.current?.showModal()
  }

  return (
    <div id="certs" className="card reveal p-7 sm:p-9">
      <p className="mono text-faint">Certifications & courses</p>
      <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {certifications.map((c) => (
          <li key={c.title} className="flex items-center gap-4">
            {c.image ? (
              <button
                type="button"
                onClick={() => show(c)}
                className="zoom-card relative block aspect-[13/10] w-20 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-line bg-surface-2"
                aria-label={`View ${c.title} certificate`}
              >
                <img src={c.image} alt={`${c.title} certificate from ${c.issuer}`} loading="lazy" className="zoom-img h-full w-full object-cover object-top" />
                <span className="zoom-overlay">
                  <span className="text-white">⤢</span>
                </span>
              </button>
            ) : (
              <span className="grid aspect-[13/10] w-20 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-lg text-faint" aria-hidden>
                ✓
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[15px] font-medium leading-snug">{c.title}</p>
              <p className="mono mt-1 text-faint">
                {c.issuer}
                {c.date && ` · ${c.date}`}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={viewer}
        className="m-auto w-fit max-w-[94vw] bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
        aria-label={open ? `${open.title} certificate` : 'Certificate'}
        onClick={(e) => {
          if (e.target === e.currentTarget) viewer.current?.close()
        }}
        onClose={() => setOpen(null)}
      >
        {open?.image && (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <p className="truncate text-sm font-medium">{open.title}</p>
              <button type="button" onClick={() => viewer.current?.close()} className="mono px-2 text-faint hover:text-ink" aria-label="Close">
                Close ✕
              </button>
            </div>
            <img src={open.image} alt={`${open.title} certificate from ${open.issuer}`} className="block h-auto max-h-[78vh] w-auto max-w-full" />
          </div>
        )}
      </dialog>
    </div>
  )
}

function Contact() {
  const { email, linkedin, github } = profile.links
  return (
    <section id="contact" aria-labelledby="contact-title" className="pb-32 pt-10">
      <div className="reveal text-center">
        <p className="kicker justify-center before:h-px before:w-[min(18rem,40vw)] before:bg-gradient-to-l before:from-line-2 before:to-transparent before:content-['']">
          Contact
        </p>
        <h2 id="contact-title" className="display mt-8 text-[clamp(2.4rem,7vw,5.5rem)] font-extrabold">
          Get in touch<span className="text-accent">.</span>
        </h2>
        <p className="mx-auto mt-8 max-w-xl leading-relaxed text-muted">
          I'm looking for an OJT / internship placement. You can reach me by email, LinkedIn or GitHub.
        </p>
        {email && (
          <a href={`mailto:${email}`} className="btn primary mt-10">
            {email} <span className="arrow">↗</span>
          </a>
        )}
        <div className="mono mt-8 flex justify-center gap-8 text-faint">
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noreferrer" className="hover:text-ink">
              LinkedIn ↗
            </a>
          )}
          <a href={github} target="_blank" rel="noreferrer" className="hover:text-ink">
            GitHub ↗
          </a>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = () =>
      setTime(new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' }).format(new Date()))
    fmt()
    const id = window.setInterval(fmt, 30_000)
    return () => clearInterval(id)
  }, [])
  return (
    <footer className="mx-auto max-w-6xl px-5 pb-10 sm:px-8">
      <div className="mono flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-faint">
        <p>
          © {new Date().getFullYear()} {profile.name}
        </p>
        <p>{time && `${time} in Cebu, PH`}</p>
        <a href="#top" className="hover:text-ink">
          Back to top ↑
        </a>
      </div>
    </footer>
  )
}
