import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/**
 * TES FILMS À TOI
 * audio = ta bande originale en MP3, dans public/audio/
 * soundtrack = le nom de la BO qui s'affiche quand ça joue
 */
const MOVIES = [
  {
    id: 'film-1',
    title: 'La La Land',
    director: 'Damien Chazelle',
    year: 2016,
    desc: 'Une actrice et un pianiste de jazz se rencontrent à Los Angeles. Un film sur les rêves qu’on poursuit et ceux qu’on laisse derrière.',
    genres: ['Romance', 'Musical', 'Drame'],
    color: '#BF2158',
    cover: '/images/films/la-la-land.jpg',
    soundtrack: 'City of Stars — Justin Hurwitz',
    audio: '/audio/la-la-land-city-of-stars.mp3',
  },
  {
    id: 'film-2',
    title: 'Interstellar',
    director: 'Christopher Nolan',
    year: 2014,
    desc: 'La Terre se meurt. Un groupe d’explorateurs traverse un trou de ver à la recherche d’une nouvelle planète pour l’humanité.',
    genres: ['Science-fiction', 'Drame'],
    color: '#171717',
    cover: '/images/films/interstellar.jpg',
    soundtrack: 'No Time For Caution — 【entity-Hans Zimmer¦canonical_name=Hans Zimmer】',
    audio: '/audio/interstellar-no-time-for-caution.mp3',
  },
  {
    id: 'film-3',
    title: 'Parasite',
    director: 'Bong Joon-ho',
    year: 2019,
    desc: 'La famille Ki-taek s’immisce peu à peu dans la vie de la riche famille Park. Jusqu’à ce que tout dérape.',
    genres: ['Thriller', 'Drame'],
    color: '#2B2B2B',
    cover: '/images/films/parasite.jpg',
    soundtrack: 'The Belt of Faith — Jung Jae-il',
    audio: '/audio/parasite-belt-of-faith.mp3',
  },
]

/* Petite pellicule en haut et en bas de l'affiche */
function FilmStrip() {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#111' }}>
      {Array.from({ length: 12 }).map((_, k) => (
        <div key={k} style={{ width: 14, height: 8, background: '#E8E7E2', borderRadius: 2 }} />
      ))}
    </div>
  )
}

export default function Movies() {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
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

  const results = MOVIES.filter(v =>
    (v.title + ' ' + v.director).toLowerCase().includes(query.toLowerCase())
  )
  const choose = (id: string) => {
    const k = MOVIES.findIndex(v => v.id === id)
    if (k >= 0) setI(k)
    setSearchOpen(false)
    setQuery('')
  }

  // Bloque le défilement de la page tant qu'on est sur "Mes Films"
  useEffect(() => {
    const b = document.body.style.overflow, h = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    return () => { document.body.style.overflow = b; document.documentElement.style.overflow = h }
  }, [])

  // Changement de film : la BO s'arrête
  useEffect(() => { a.current?.pause(); setPlaying(false); setT(0); setDur(0) }, [i])

  useEffect(() => {
    const el = a.current
    if (!el) return
    if (playing) el.play().catch(() => setPlaying(false))
    else el.pause()
  }, [playing, i])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setSearchOpen(false); setOpen(false); return }
      if (searchOpen || open) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === ' ') { e.preventDefault(); togglePlay() }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [searchOpen, open, playing])

  const onWheel = (e: React.WheelEvent) => {
    if (searchOpen || open) return
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (lock.current || Math.abs(d) < 30) return
    lock.current = true
    go(Math.sign(d))
    setTimeout(() => (lock.current = false), 450)
  }

  const togglePlay = () => {
    if (!cur.audio) { setOpen(true); return }
    setPlaying(!playing)
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const progress = dur ? Math.min(1, t / dur) : 0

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
      style={{ height: '100dvh', minHeight: 0, overflow: 'hidden', padding: '90px 4vw 24px', display: 'flex', flexDirection: 'column', position: 'relative', background: '#171717', color: '#E8E7E2' }}
    >
      <audio ref={a} src={cur.audio} onTimeUpdate={e => setT(e.currentTarget.currentTime)} onLoadedMetadata={e => setDur(e.currentTarget.duration)} onEnded={() => setPlaying(false)} />

      <button
        className="mono"
        onClick={() => setSearchOpen(true)}
        aria-label="Rechercher un film"
        style={{ position: 'absolute', top: 96, left: '4vw', zIndex: 20, background: 'none', border: 0, cursor: 'pointer', opacity: .7, padding: 0, color: '#E8E7E2' }}
      >
        Rechercher ⌕
      </button>

      {/* PELLICULE / GALERIE CINÉMA */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        {MOVIES.map((v, k) => {
          const o = k - i
          if (Math.abs(o) > 2) return null
          const isCenter = o === 0
          return (
            <motion.div
              key={v.id}
              role="button"
              tabIndex={0}
              aria-label={isCenter ? (playing ? `Pause ${v.title}` : `Écouter la BO de ${v.title}`) : v.title}
              onClick={() => (isCenter ? togglePlay() : setI(k))}
              onKeyDown={e => e.key === 'Enter' && (isCenter ? togglePlay() : setI(k))}
              animate={{
                scale: isCenter ? 1 : 0.75,
                opacity: isCenter ? 1 : 0.45,
                x: o * 40,
                zIndex: 10 - Math.abs(o),
                filter: isCenter ? 'grayscale(0%)' : 'grayscale(70%)',
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              style={{
                width: isCenter ? 'min(320px, 62vw)' : 'min(220px, 40vw)',
                aspectRatio: '2/3',
                flexShrink: 0,
                cursor: 'pointer',
                position: 'relative',
                background: '#111',
                boxShadow: isCenter ? '0 30px 60px -20px #000' : 'none',
              }}
            >
              <FilmStrip />
              <div style={{ position: 'relative', height: 'calc(100% - 52px)', overflow: 'hidden', backgroundColor: v.color, backgroundImage: v.cover ? `url("${v.cover}")` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                {!v.cover && <span className="mono" style={{ color: '#fff', padding: 12, display: 'block' }}>{v.title}</span>}
                {/* BOUTON PLAY AU CENTRE */}
                {isCenter && (
                  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: playing ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.35)' }}>
                    <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--pink)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 26 }}>
                      {playing ? '❚❚' : '▶'}
                    </div>
                  </div>
                )}
                {/* TICKET EN BAS */}
                <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, background: '#E8E7E2', color: '#171717', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ margin: 0, color: '#171717' }}>🎬 {v.year}</span>
                  <span className="mono" style={{ margin: 0, color: 'var(--pink)' }}>{isCenter && playing ? 'BO EN LECTURE' : 'BO'}</span>
                </div>
              </div>
              <FilmStrip />
            </motion.div>
          )
        })}
      </div>

      {/* INFOS + LECTEUR BO */}
      <AnimatePresence mode="wait">
        <motion.div key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2 style={{ fontSize: 'clamp(28px, 5vh, 48px)', margin: 0, color: '#E8E7E2' }}>{cur.title}</h2>
          <p className="mono" style={{ color: 'var(--pink)', margin: 0 }}>{cur.director} / {cur.year}</p>
          <p className="mono" style={{ margin: '8px 0 0', color: '#E8E7E2', opacity: .8 }}>{playing ? '♪ ' + cur.soundtrack : '♫ ' + cur.soundtrack}</p>
          {/* BARRE DE PROGRESSION BO */}
          <div style={{ width: 'min(420px, 80vw)', margin: '10px auto 0' }}>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Position dans la bande originale"
              onClick={e => { if (a.current && dur) { const r = e.currentTarget.getBoundingClientRect(); a.current.currentTime = ((e.clientX - r.left) / r.width) * dur } }}
              style={{ height: 4, background: '#444', borderRadius: 99, cursor: 'pointer', overflow: 'hidden' }}
            >
              <div style={{ width: `${progress * 100}%`, height: '100%', background: 'var(--pink)' }} />
            </div>
            <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, color: '#E8E7E2' }}>
              <span>{fmt(t)}</span><span>{dur ? fmt(dur) : '—:—'}</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
        <button className="mono" onClick={() => go(-1)} style={{ color: '#E8E7E2' }}>← Préc.</button>
        <button className="mono" onClick={togglePlay} style={{ color: 'var(--pink)' }}>{playing ? 'Pause BO' : 'Écouter la BO'}</button>
        <button className="mono" onClick={() => setOpen(true)} style={{ color: '#E8E7E2' }}>Détails</button>
        <button className="mono" onClick={() => go(1)} style={{ color: '#E8E7E2' }}>Suiv. →</button>
      </div>

      {/* RECHERCHE */}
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
                  <span className="mono" style={{ opacity: .5 }}>{String(k + 1).padStart(2, '0')}</span>
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 17 }}>{v.title}</span>
                    <span className="mono" style={{ opacity: .6 }}>{v.director} — {v.year}</span>
                  </span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FICHE DÉTAILS + BO */}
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
              <button className="btn" style={{ marginTop: 16 }} onClick={e => { e.stopPropagation(); togglePlay() }}>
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