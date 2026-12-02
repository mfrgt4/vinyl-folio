import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/**
 * TES FILMS À TOI
 * cover = affiche dans public/images/films/ · audio = ta BO (MP3) dans public/audio/
 * soundtrack = nom de la BO affiché sous le titre
 */
interface Movie {
  id: string; title: string; director: string; year: number; desc: string
  genres: string[]; color: string; cover?: string; soundtrack: string; audio?: string
}
const MOVIES: Movie[] = [
  {
    id: 'film-1', title: ' Hunger Games : Lever de soleil sur la moisson', director: 'Francis Lawrence', year: 2026,
    desc: '50èmes Hunger Games, la deuxième Expiation. Le Capitole double le nombre de tributs : 48 adolescents sont envoyés dans l’arène. Parmi eux, Haymitch Abernathy, 16 ans, du district 12. Un garçon futé et rebelle qui va devoir survivre à une arène plus cruelle que jamais, et comprendre que le vrai combat ne se joue pas seulement dans l’arène, mais contre le Capitole lui-même.',
    genres: ['Dystopie', 'Action', 'Aventure', 'Drame'], color: '#C99A2E',
    cover: '/images/affiches/HG_Lever-de-soleil-sur-la-moisson.jpeg',
    soundtrack: 'Draw You Out — 【entity-Noah Kahan¦canonical_name=Noah Kahan】', audio: '/audios/Draw-you-out.mp3',
  },
  {
    id: 'film-2', title: 'Interstellar', director: 'Christopher Nolan', year: 2014,
    desc: 'La Terre se meurt. Un groupe d’explorateurs traverse un trou de ver à la recherche d’une nouvelle planète pour l’humanité.',
    genres: ['Science-fiction', 'Drame'], color: '#171717',
    cover: '/images/films/interstellar.jpg',
    soundtrack: 'No Time For Caution — 【entity-Hans Zimmer¦canonical_name=Hans Zimmer】', audio: '/audio/interstellar-no-time-for-caution.mp3',
  },
  {
    id: 'film-3', title: 'Parasite', director: 'Bong Joon-ho', year: 2019,
    desc: 'La famille Ki-taek s’immisce peu à peu dans la vie de la riche famille Park. Jusqu’à ce que tout dérape.',
    genres: ['Thriller', 'Drame'], color: '#2B2B2B',
    cover: '/images/films/parasite.jpg',
    soundtrack: 'The Belt of Faith — Jung Jae-il', audio: '/audio/parasite-belt-of-faith.mp3',
  },
]

const PW = 200, PH = 300, RS = 190 // taille de l'affiche et de la bobine
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/* Tracé SVG de la bobine : disque percé de 6 trous (evenodd) */
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`
const REEL_PATH = [
  circ(50, 50, 48),
  ...[0, 60, 120, 180, 240, 300].map(a => circ(50 + 27 * Math.cos((a * Math.PI) / 180), 50 + 27 * Math.sin((a * Math.PI) / 180), 10)),
  circ(50, 50, 4),
].join('')

/**
 * Bobine : 3 états enchaînés de façon fluide
 *  - repos   : cachée derrière l'affiche
 *  - survol  : sort un peu, sans tourner
 *  - lecture : sort davantage et tourne, avec accélération / ralentissement progressifs
 */
function Reel({ spinning, hover }: { spinning: boolean; hover: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  const s = useRef({ a: 0, v: 0 })
  const target = useRef(0)
  target.current = spinning ? 110 : 0

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      s.current.v += (target.current - s.current.v) * Math.min(1, dt * 2.2) // inertie
      s.current.a = (s.current.a + s.current.v * dt) % 360
      if (el.current) el.current.style.transform = `rotate(${s.current.a}deg)`
      if (target.current === 0 && s.current.v < 0.3) return
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [spinning])

  const x = spinning ? 70 : hover ? 35 : 0
  return (
    <div style={{ position: 'absolute', width: RS, height: RS, top: (PH - RS) / 2, left: (PW - RS) / 2, transform: `translateX(${x}%)`, transition: 'transform .9s cubic-bezier(.22,1,.36,1)' }}>
      <div ref={el} style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 10px 14px #0006)' }}>
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden>
          <path d={REEL_PATH} fillRule="evenodd" fill="#171717" />
          <circle cx="50" cy="50" r="48" fill="none" stroke="#3a3a38" strokeWidth="1.5" />
          <circle cx="50" cy="50" r="12" fill="var(--pink)" />
          <circle cx="50" cy="50" r="4" fill="#E8E7E2" />
        </svg>
      </div>
    </div>
  )
}

/* Perforations de pellicule en haut et en bas de l'affiche */
const Perfs = () => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#111' }}>
    {Array.from({ length: 11 }).map((_, k) => <i key={k} style={{ width: 9, height: 6, background: '#E8E7E2', borderRadius: 1, display: 'block' }} />)}
  </div>
)

export default function Movies() {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const n = MOVIES.length
  const lock = useRef(false)
  const touchX = useRef(0)
  const a = useRef<HTMLAudioElement>(null)
  const go = (d: number) => setI(x => Math.min(n - 1, Math.max(0, x + d)))
  const cur = MOVIES[i]
  const progress = dur ? Math.min(1, t / dur) : 0

  // Recherche : filtre sur titre + réalisateur
  const results = MOVIES.filter(v => (v.title + ' ' + v.director).toLowerCase().includes(query.toLowerCase()))
  const choose = (id: string) => {
    const k = MOVIES.findIndex(v => v.id === id)
    if (k >= 0) setI(k)
    setSearchOpen(false)
    setQuery('')
  }

  // Pas de défilement de la page ici
  useEffect(() => {
    const b = document.body.style.overflow, h = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    return () => { document.body.style.overflow = b; document.documentElement.style.overflow = h }
  }, [])

  // Changement de film : la BO s'arrête et la bobine rentre dans son affiche
  useEffect(() => { a.current?.pause(); setPlaying(false); setT(0); setDur(0) }, [i])

  const toggle = () => {
    const el = a.current
    if (!el || !cur.audio) { setOpen(true); return } // pas d'audio => on ouvre la fiche
    if (playing) { el.pause(); setPlaying(false) }
    else el.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setSearchOpen(false); setOpen(false); return }
      if (searchOpen || open) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [searchOpen, open])

  const onWheel = (e: React.WheelEvent) => {
    if (searchOpen || open) return
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (lock.current || Math.abs(d) < 30) return
    lock.current = true
    go(Math.sign(d))
    setTimeout(() => (lock.current = false), 450)
  }

  return (
    <div
      className="page"
      onWheel={onWheel}
      onTouchStart={e => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={e => {
        if (searchOpen || open) return
        const dx = e.changedTouches[0].clientX - touchX.current
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
      }}
      style={{ height: '100dvh', minHeight: 0, overflow: 'hidden', padding: '90px 4vw 24px', display: 'flex', flexDirection: 'column', position: 'relative' }}
    >
      <audio
        ref={a}
        src={cur.audio}
        onTimeUpdate={e => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={e => setDur(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
      />

      <button
        className="mono"
        onClick={() => setSearchOpen(true)}
        aria-label="Rechercher un film"
        style={{ position: 'absolute', top: 96, left: '4vw', zIndex: 20, background: 'none', border: 0, cursor: 'pointer', opacity: 0.7, padding: 0 }}
      >
        Rechercher ⌕
      </button>

      <p className="mono" style={{ position: 'absolute', top: 96, right: '4vw', margin: 0 }}>
        <span style={{ color: 'var(--pink)' }}>{String(i + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
      </p>

      <div className="stage" style={{ flex: 1, minHeight: 0, height: 'auto', marginTop: 0 }}>
        {MOVIES.map((v, k) => {
          const o = k - i
          const spinning = o === 0 && playing
          return (
            <motion.div
              key={v.id}
              role="button"
              tabIndex={0}
              aria-label={o === 0 ? (playing ? `Pause la BO de ${v.title}` : `Écouter la BO de ${v.title}`) : v.title}
              onClick={() => (o === 0 ? toggle() : setI(k))}
              onKeyDown={e => e.key === 'Enter' && (o === 0 ? toggle() : setI(k))}
              onMouseEnter={() => setHoverId(v.id)}
              onMouseLeave={() => setHoverId(null)}
              style={{ position: 'absolute', left: '50%', top: '50%', width: PW, height: PH, marginLeft: -PW / 2, marginTop: -PH / 2, cursor: 'pointer' }}
              animate={{
                // quand la bobine sort, les affiches de droite s'écartent pour lui laisser la place
                x: o * 170 + Math.sign(o) * 60 + (playing && o > 0 ? 150 : 0),
                scale: o === 0 ? 1.25 : 0.8,
                rotateY: o * -32,
                zIndex: 10 - Math.abs(o),
                opacity: Math.abs(o) > 3 ? 0 : 1,
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            >
              <Reel spinning={spinning} hover={hoverId === v.id} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#111', boxShadow: '0 18px 30px -18px #0008' }}>
                <Perfs />
                {/* AFFICHE = VRAIE IMAGE, PLUS DE COULEUR */}
                <div style={{ flex: 1, position: 'relative', background: '#111', overflow: 'hidden' }}>
                  {v.cover && (
                    <img
                      src={v.cover}
                      alt={`Affiche ${v.title}`}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  )}
                  {!v.cover && <span className="mono" style={{ color: '#fff', padding: 12, display: 'block' }}>{v.title}</span>}
                  {/* petit ticket de cinéma */}
                  <div style={{ position: 'absolute', left: 8, right: 8, bottom: 8, background: '#E8E7E2', color: '#171717', padding: '6px 10px', display: 'flex', justifyContent: 'space-between', zIndex: 2 }}>
                    <span className="mono" style={{ margin: 0, color: '#171717' }}>{String(k + 1).padStart(2, '0')} — {v.year}</span>
                    <span className="mono" style={{ margin: 0, color: 'var(--pink)' }}>{spinning ? 'BO ❚❚' : 'BO ▶'}</span>
                  </div>
                </div>
                <Perfs />
              </div>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <h2 style={{ fontSize: 'clamp(28px, 5vh, 48px)', margin: 0 }}>{cur.title}</h2>
          <p className="mono" style={{ color: 'var(--pink)', margin: 0 }}>{cur.director} / {cur.year}</p>
          <p className="mono" style={{ margin: 0, opacity: 0.7 }}>
            BO — {cur.soundtrack}{playing ? `  ·  ${fmt(t)} / ${dur ? fmt(dur) : '—:—'}` : ''}
          </p>
          {/* fine ligne de progression de la BO */}
          <div
            role="slider" tabIndex={0} aria-label="Position dans la bande originale"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}
            onClick={e => { if (a.current && dur) { const r = e.currentTarget.getBoundingClientRect(); a.current.currentTime = ((e.clientX - r.left) / r.width) * dur } }}
            style={{ width: 'min(360px, 70vw)', height: 2, background: 'var(--line)', cursor: 'pointer', marginTop: 4 }}
          >
            <div style={{ width: `${progress * 100}%`, height: '100%', background: 'var(--pink)' }} />
          </div>
        </motion.div>
      </AnimatePresence>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
        <button className="mono" onClick={() => go(-1)}>← Préc.</button>
        <button className="mono" onClick={toggle}>{playing ? 'Pause BO' : 'Écouter la BO'}</button>
        <button className="mono" onClick={() => setOpen(true)}>Détails</button>
        <button className="mono" onClick={() => go(1)}>Suiv. →</button>
      </div>

      {/* RECHERCHE : même menu sobre que « Mes Musiques » */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            onWheel={e => e.stopPropagation()}
            onTouchMove={e => e.stopPropagation()}
            style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(23,23,23,.25)', display: 'grid', placeItems: 'center', padding: 24 }}
          >
            <motion.div
              initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              onWheel={e => e.stopPropagation()}
              onTouchMove={e => e.stopPropagation()}
              style={{ width: '100%', maxWidth: 520, maxHeight: '80dvh', overflow: 'auto', background: 'var(--paper)', color: 'var(--ink)', border: '1px solid var(--ink)', padding: '28px 28px 12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p className="mono" style={{ margin: 0 }}>Rechercher</p>
                <button className="mono" onClick={() => setSearchOpen(false)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>Fermer</button>
              </div>
              <input
                autoFocus
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Titre ou réalisateur…"
                style={{ width: '100%', margin: '20px 0 8px', padding: '10px 0', background: 'none', border: 0, borderBottom: '1px solid var(--ink)', color: 'var(--ink)', font: '300 18px Inter', outline: 0 }}
              />
              {results.length === 0 && <p className="mono" style={{ padding: '16px 0' }}>Aucun résultat.</p>}
              {results.map((v, k) => (
                <button
                  key={v.id}
                  onClick={() => choose(v.id)}
                  style={{ width: '100%', display: 'flex', alignItems: 'baseline', gap: 16, padding: '16px 0', background: 'none', border: 0, borderBottom: '1px solid #d8d7d2', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer' }}
                >
                  <span className="mono" style={{ opacity: 0.5 }}>{String(k + 1).padStart(2, '0')}</span>
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 17 }}>{v.title}</span>
                    <span className="mono" style={{ opacity: 0.6 }}>{v.director} — {v.year}</span>
                  </span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FICHE DÉTAILS */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 80, background: '#171717ee', color: 'var(--paper)', display: 'grid', placeItems: 'center', padding: 24 }}
          >
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} style={{ maxWidth: 560, maxHeight: '90dvh', overflow: 'auto' }}>
              <p className="mono" style={{ margin: '0 0 14px' }}>{cur.director} — {cur.year}</p>
              <h2 style={{ margin: 0 }}>{cur.title}</h2>
              <p style={{ margin: '20px 0' }}>{cur.desc}</p>
              <p className="mono">Genres : {cur.genres.join(' · ')}</p>
              <p className="mono" style={{ marginTop: 16, color: 'var(--pink)' }}>Bande originale : {cur.soundtrack}</p>
              <button className="btn" style={{ marginTop: 16 }} onClick={e => { e.stopPropagation(); toggle() }}>
                {playing ? 'Pause la BO ❚❚' : 'Écouter la BO ▶'}
              </button>
              <p className="mono" style={{ marginTop: 24 }}>Cliquer pour fermer</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}