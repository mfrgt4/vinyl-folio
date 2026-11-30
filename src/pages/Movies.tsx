import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'

/**
 * TES FILMS À TOI
 * audio = ta bande originale en MP3, dans public/audio/
 * soundtrack = le nom de la BO qui s'affiche quand ça joue
 */
const MOVIES = [
  {
    id: 'film-1', title: 'La La Land', director: 'Damien Chazelle', year: 2016,
    desc: 'Une actrice et un pianiste de jazz se rencontrent à Los Angeles. Un film sur les rêves qu’on poursuit et ceux qu’on laisse derrière.',
    genres: ['Romance', 'Musical', 'Drame'], color: '#BF2158',
    cover: '/images/films/la-la-land.jpg',
    soundtrack: 'City of Stars — Justin Hurwitz', audio: '/audio/la-la-land-city-of-stars.mp3',
  },
  {
    id: 'film-2', title: 'Interstellar', director: 'Christopher Nolan', year: 2014,
    desc: 'La Terre se meurt. Un groupe d’explorateurs traverse un trou de ver à la recherche d’une nouvelle planète pour l’humanité.',
    genres: ['Science-fiction', 'Drame'], color: '#171717',
    cover: '/images/films/interstellar.jpg',
    soundtrack: 'No Time For Caution — Hans Zimmer', audio: '/audio/interstellar-no-time-for-caution.mp3',
  },
  {
    id: 'film-3', title: 'Parasite', director: 'Bong Joon-ho', year: 2019,
    desc: 'La famille Ki-taek s’immisce peu à peu dans la vie de la riche famille Park. Jusqu’à ce que tout dérape.',
    genres: ['Thriller', 'Drame'], color: '#2B2B2B',
    cover: '/images/films/parasite.jpg',
    soundtrack: 'The Belt of Faith — Jung Jae-il', audio: '/audio/parasite-belt-of-faith.mp3',
  },
]
type Movie = (typeof MOVIES)[number]

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const PINK = 'var(--pink)'
const GRAIN = `url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

/* Animations CSS (boucles) : désactivées si l'utilisateur réduit les animations */
const CSS = `
@keyframes mv-strip{to{transform:translateX(-50%)}}
@keyframes mv-spin{to{transform:rotate(360deg)}}
@keyframes mv-float{0%{transform:translateY(0);opacity:0}15%{opacity:.55}100%{transform:translateY(-115vh);opacity:0}}
@keyframes mv-grain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}100%{transform:translate(0,0)}}
@keyframes mv-ring{0%{transform:scale(1);opacity:.55}100%{transform:scale(2);opacity:0}}
@keyframes mv-sweep{0%{transform:translateX(-130%) skewX(-18deg)}55%,100%{transform:translateX(230%) skewX(-18deg)}}
@media (prefers-reduced-motion:reduce){.mv-anim{animation:none!important}}`

/* Pellicule : les perforations défilent en continu */
function FilmStrip({ run }: { run: boolean }) {
  return (
    <div style={{ overflow: 'hidden', background: '#111', padding: '8px 0', height: 24 }}>
      <div className="mv-anim" style={{ display: 'flex', gap: 10, width: 'max-content', animation: 'mv-strip 5s linear infinite', animationPlayState: run ? 'running' : 'paused' }}>
        {Array.from({ length: 40 }).map((_, k) => <i key={k} style={{ width: 14, height: 8, background: '#E8E7E2', borderRadius: 2, flexShrink: 0, display: 'block' }} />)}
      </div>
    </div>
  )
}

/* Égaliseur : les barres bougent pendant la lecture */
function Eq({ playing, bars = 28, h = 28, w = 3 }: { playing: boolean; bars?: number; h?: number; w?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: h }} aria-hidden>
      {Array.from({ length: bars }).map((_, k) => (
        <motion.i key={k} style={{ width: w, background: PINK, borderRadius: 2, display: 'block' }}
          animate={playing ? { height: [3, h * (0.35 + ((k * 37) % 60) / 100), 5, h * (0.3 + ((k * 53) % 70) / 100), 3] } : { height: 3 }}
          transition={playing ? { duration: 0.9 + ((k * 13) % 7) / 10, repeat: Infinity, ease: 'easeInOut', delay: k * 0.03 } : { duration: 0.4 }} />
      ))}
    </div>
  )
}

/* Titre : les lettres montent une à une */
function Letters({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span aria-label={text} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '.12em', marginBottom: '-.12em' }}>
      {[...text].map((c, k) => (
        <motion.span key={k} aria-hidden initial={{ y: '115%', rotate: 7 }} animate={{ y: 0, rotate: 0 }}
          transition={{ delay: delay + k * 0.03, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} style={{ display: 'inline-block', whiteSpace: 'pre' }}>{c}</motion.span>
      ))}
    </span>
  )
}

const Reel = ({ playing }: { playing: boolean }) => (
  <svg className="mv-anim" width="18" height="18" viewBox="0 0 24 24" style={{ animation: 'mv-spin 2.4s linear infinite', animationPlayState: playing ? 'running' : 'paused', flexShrink: 0 }} aria-hidden>
    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="12" r="2" fill="currentColor" />
    {[0, 72, 144, 216, 288].map(a => <circle key={a} cx={12 + 5.5 * Math.cos((a * Math.PI) / 180)} cy={12 + 5.5 * Math.sin((a * Math.PI) / 180)} r="1.6" fill="currentColor" />)}
  </svg>
)

/* Bouton avec micro-interactions */
const Btn = ({ children, onClick, color = '#E8E7E2' }: { children: React.ReactNode; onClick: () => void; color?: string }) => (
  <motion.button className="mono" onClick={onClick} whileHover={{ y: -3, scale: 1.07 }} whileTap={{ scale: 0.93 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} style={{ color }}>{children}</motion.button>
)

/* Affiche 3D : place dans le carrousel + inclinaison à la souris + lévitation */
function Poster({ m, o, step, h, playing, intro, reduce, onTap }: { m: Movie; o: number; step: number; h: number; playing: boolean; intro: boolean; reduce: boolean | null; onTap: () => void }) {
  const c = o === 0
  const rxRaw = useMotionValue(0), ryRaw = useMotionValue(0)
  const rx = useSpring(rxRaw, { stiffness: 140, damping: 14 }), ry = useSpring(ryRaw, { stiffness: 140, damping: 14 })
  const move = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!c || reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    ryRaw.set(((e.clientX - r.left) / r.width - 0.5) * 18); rxRaw.set(-((e.clientY - r.top) / r.height - 0.5) * 18)
  }
  const leave = () => { rxRaw.set(0); ryRaw.set(0) }
  const glow = playing && c && !reduce
  return (
    <motion.div role="button" tabIndex={0} aria-label={c ? (playing ? `Pause ${m.title}` : `Écouter la BO de ${m.title}`) : m.title}
      onTap={onTap} onKeyDown={e => e.key === 'Enter' && onTap()} onMouseMove={move} onMouseLeave={leave}
      initial={{ opacity: 0, y: 90, scale: 0.6, x: o * step }}
      animate={{ x: o * step, y: 0, z: c ? 90 : -Math.abs(o) * 70, rotateY: -o * 34, scale: c ? 1 : 0.74, opacity: c ? 1 : Math.max(0.12, 0.55 - (Math.abs(o) - 1) * 0.2), filter: c ? 'grayscale(0%)' : 'grayscale(80%)' }}
      transition={{ type: 'spring', stiffness: 110, damping: 19, delay: intro ? 0.35 + Math.abs(o) * 0.12 : 0 }}
      style={{ gridArea: '1/1', height: h, aspectRatio: '2/3', zIndex: 10 - Math.abs(o), cursor: 'pointer', transformStyle: 'preserve-3d' }}>
      {/* lévitation douce + halo rose pendant la lecture */}
      <motion.div style={{ height: '100%' }}
        animate={{ y: c && !reduce ? [0, -9, 0] : 0, boxShadow: glow ? ['0 30px 60px -20px #000,0 0 0 0 rgba(191,33,88,0)', '0 30px 60px -20px #000,0 0 70px 8px rgba(191,33,88,.45)', '0 30px 60px -20px #000,0 0 0 0 rgba(191,33,88,0)'] : c ? '0 30px 60px -20px #000' : '0 0 0 0 #000' }}
        transition={{ y: { duration: 5, repeat: Infinity, ease: 'easeInOut' }, boxShadow: glow ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.5 } }}>
        <motion.div style={{ height: '100%', background: '#111', rotateX: rx, rotateY: ry, transformPerspective: 900, overflow: 'hidden', position: 'relative' }}>
          <FilmStrip run={c} />
          <div style={{ position: 'relative', height: 'calc(100% - 48px)', overflow: 'hidden', backgroundColor: m.color, backgroundImage: m.cover ? `url("${m.cover}")` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}>
            {!m.cover && <span className="mono" style={{ color: '#fff', padding: 12, display: 'block' }}>{m.title}</span>}
            {c && (<>
              {/* reflet qui traverse l'affiche */}
              <div className="mv-anim" style={{ position: 'absolute', top: 0, bottom: 0, width: '35%', background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.22),transparent)', animation: 'mv-sweep 5.5s ease-in-out infinite', pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.3)' }}>
                <div style={{ position: 'relative', width: 72, height: 72 }}>
                  {playing && [0, 0.6].map(d => <span key={d} className="mv-anim" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `2px solid ${PINK}`, animation: `mv-ring 1.8s ease-out ${d}s infinite` }} />)}
                  <motion.div whileHover={{ scale: 1.12 }} animate={{ scale: playing ? [1, 1.07, 1] : 1 }} transition={{ scale: playing ? { duration: 1.2, repeat: Infinity } : { duration: 0.3 } }}
                    style={{ position: 'relative', width: 72, height: 72, borderRadius: '50%', background: PINK, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 26 }}>
                    {playing ? '❚❚' : '▶'}
                  </motion.div>
                </div>
              </div>
            </>)}
            <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, background: '#E8E7E2', color: '#171717', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono" style={{ margin: 0, color: '#171717' }}>🎬 {m.year}</span>
              {c && playing ? <Eq playing bars={5} h={14} w={3} /> : <span className="mono" style={{ margin: 0, color: PINK }}>BO</span>}
            </div>
          </div>
          <FilmStrip run={c} />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

export default function Movies() {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const [intro, setIntro] = useState(true)
  const [vp, setVp] = useState({ w: typeof window === 'undefined' ? 1200 : innerWidth, h: typeof window === 'undefined' ? 800 : innerHeight })
  const n = MOVIES.length
  const lock = useRef(false)
  const touchX = useRef(0)
  const a = useRef<HTMLAudioElement>(null)
  const go = (d: number) => setI(x => Math.min(n - 1, Math.max(0, x + d)))
  const cur = MOVIES[i]

  // Parallaxe à la souris (fond + scène)
  const mx = useMotionValue(0), my = useMotionValue(0)
  const smx = useSpring(mx, { stiffness: 60, damping: 20 }), smy = useSpring(my, { stiffness: 60, damping: 20 })
  const bx = useTransform(smx, v => v * -40), by = useTransform(smy, v => v * -30)
  const srY = useTransform(smx, v => v * 10), srX = useTransform(smy, v => v * -6)

  const posterH = Math.min(0.58 * vp.h, 450)
  const step = Math.min(posterH * (2 / 3) * 0.8, vp.w * 0.36)
  const particles = useMemo(() => Array.from({ length: 16 }, (_, k) => ({ left: (k * 61) % 100, size: 2 + (k % 3), delay: (k * 1.3) % 9, dur: 9 + (k % 5) * 2 })), [])

  const results = MOVIES.filter(v => (v.title + ' ' + v.director).toLowerCase().includes(query.toLowerCase()))
  const choose = (id: string) => { const k = MOVIES.findIndex(v => v.id === id); if (k >= 0) setI(k); setSearchOpen(false); setQuery('') }
  const togglePlay = () => { if (!cur.audio) { setOpen(true); return } setPlaying(p => !p) }
  const progress = dur ? Math.min(1, t / dur) : 0

  useEffect(() => { const id = setTimeout(() => setIntro(false), 1800); return () => clearTimeout(id) }, [])
  useEffect(() => { const f = () => setVp({ w: innerWidth, h: innerHeight }); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])

  // Bloque le défilement de la page tant qu'on est sur "Mes Films"
  useEffect(() => {
    const b = document.body.style.overflow, h = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'; document.documentElement.style.overflow = 'hidden'
    return () => { document.body.style.overflow = b; document.documentElement.style.overflow = h }
  }, [])

  // Changement de film : la BO s'arrête
  useEffect(() => { a.current?.pause(); setPlaying(false); setT(0); setDur(0) }, [i])
  useEffect(() => { const el = a.current; if (!el) return; if (playing) el.play().catch(() => setPlaying(false)); else el.pause() }, [playing, i])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setSearchOpen(false); setOpen(false); return }
      if (searchOpen || open) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === ' ') { e.preventDefault(); togglePlay() }
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [searchOpen, open, playing, i])

  const onWheel = (e: React.WheelEvent) => {
    if (searchOpen || open) return
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (lock.current || Math.abs(d) < 30) return
    lock.current = true; go(Math.sign(d)); setTimeout(() => (lock.current = false), 450)
  }
  const rise = (d: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.1 + d * 0.08, duration: 0.5 } })

  return (
    <div className="page" onWheel={onWheel}
      onMouseMove={e => { if (reduce) return; mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5) }}
      onTouchStart={e => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={e => { if (searchOpen || open) return; const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1) }}
      style={{ height: '100dvh', minHeight: 0, overflow: 'hidden', padding: '90px 4vw 24px', display: 'flex', flexDirection: 'column', position: 'relative', background: '#171717', color: '#E8E7E2' }}>
      <style>{CSS}</style>
      <audio ref={a} src={cur.audio} onTimeUpdate={e => setT(e.currentTarget.currentTime)} onLoadedMetadata={e => setDur(e.currentTarget.duration)} onEnded={() => setPlaying(false)} />

      {/* Décor : fond flou du film en cours (fondu enchaîné), vignette, particules, grain */}
      <AnimatePresence>
        <motion.div key={cur.id} initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 0.38, scale: 1.1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}
          style={{ position: 'absolute', inset: '-8%', x: bx, y: by, backgroundColor: cur.color, backgroundImage: cur.cover ? `url("${cur.cover}")` : undefined, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(46px) saturate(1.2)', pointerEvents: 'none' }} />
      </AnimatePresence>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center,transparent 35%,#171717 95%)', pointerEvents: 'none' }} />
      {!reduce && particles.map((p, k) => <span key={k} className="mv-anim" style={{ position: 'absolute', bottom: -10, left: `${p.left}%`, width: p.size, height: p.size, borderRadius: '50%', background: '#E8E7E2', opacity: 0, animation: `mv-float ${p.dur}s linear ${p.delay}s infinite`, pointerEvents: 'none' }} />)}
      <div className="mv-anim" style={{ position: 'absolute', inset: '-50%', opacity: 0.07, backgroundImage: GRAIN, animation: 'mv-grain .8s steps(4) infinite', pointerEvents: 'none' }} />

      {/* Intro cinéma : deux bandes noires qui s'ouvrent */}
      {[0, 1].map(k => <motion.div key={k} initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 1.1, delay: 0.15, ease: [0.7, 0, 0.2, 1] }}
        style={{ position: 'absolute', left: 0, right: 0, [k ? 'bottom' : 'top']: 0, height: '50%', background: '#000', transformOrigin: k ? 'bottom' : 'top', zIndex: 60, pointerEvents: 'none' }} />)}

      <motion.button className="mono" onClick={() => setSearchOpen(true)} aria-label="Rechercher un film"
        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 0.7, x: 0 }} whileHover={{ opacity: 1, x: 4 }} transition={{ delay: 1.2 }}
        style={{ position: 'absolute', top: 96, left: '4vw', zIndex: 20, background: 'none', border: 0, cursor: 'pointer', padding: 0, color: '#E8E7E2' }}>
        Rechercher ⌕
      </motion.button>

      {/* Compteur : les chiffres défilent */}
      <div className="mono" style={{ position: 'absolute', top: 96, right: '4vw', zIndex: 20, display: 'flex', gap: 6, overflow: 'hidden', color: '#E8E7E2' }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={i} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ duration: 0.4 }} style={{ color: PINK }}>{String(i + 1).padStart(2, '0')}</motion.span>
        </AnimatePresence>
        <span>/ {String(n).padStart(2, '0')}</span>
      </div>

      {/* PELLICULE / GALERIE CINÉMA 3D */}
      <motion.div style={{ flex: 1, minHeight: 0, display: 'grid', placeItems: 'center', perspective: 1400, transformStyle: 'preserve-3d', rotateY: reduce ? 0 : srY, rotateX: reduce ? 0 : srX, position: 'relative', zIndex: 2 }}>
        {MOVIES.map((v, k) => Math.abs(k - i) > 3 ? null : (
          <Poster key={v.id} m={v} o={k - i} step={step} h={posterH} playing={playing} intro={intro} reduce={reduce} onTap={() => (k === i ? togglePlay() : setI(k))} />
        ))}
      </motion.div>

      {/* INFOS + LECTEUR BO */}
      <AnimatePresence mode="wait">
        <motion.div key={cur.id} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative', zIndex: 3 }}>
          <h2 style={{ fontSize: 'clamp(28px, 5vh, 48px)', margin: 0, color: '#E8E7E2' }}><Letters text={cur.title} /></h2>
          <motion.p className="mono" initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ delay: 0.35, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} style={{ color: PINK, margin: 0 }}>{cur.director} / {cur.year}</motion.p>
          <motion.p className="mono" {...rise(4)} style={{ margin: '8px 0 0', color: '#E8E7E2', opacity: 0.85, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Reel playing={playing} /> {cur.soundtrack}
          </motion.p>
          <div style={{ width: 'min(420px, 80vw)', margin: '8px auto 0' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}><Eq playing={playing} bars={30} h={26} w={3} /></div>
            <div role="slider" tabIndex={0} aria-label="Position dans la bande originale" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}
              onClick={e => { if (a.current && dur) { const r = e.currentTarget.getBoundingClientRect(); a.current.currentTime = ((e.clientX - r.left) / r.width) * dur } }}
              onKeyDown={e => { if (!a.current || !dur) return; if (e.key === 'ArrowRight') a.current.currentTime = Math.min(dur, t + 5); if (e.key === 'ArrowLeft') a.current.currentTime = Math.max(0, t - 5) }}
              style={{ position: 'relative', height: 4, background: '#444', borderRadius: 99, cursor: 'pointer' }}>
              <div style={{ width: `${progress * 100}%`, height: '100%', background: PINK, borderRadius: 99, boxShadow: playing ? '0 0 12px rgba(191,33,88,.8)' : 'none', transition: 'box-shadow .4s' }} />
              <motion.span animate={{ scale: playing ? [1, 1.4, 1] : 1 }} transition={playing ? { duration: 1.2, repeat: Infinity } : {}} style={{ position: 'absolute', top: -4, left: `calc(${progress * 100}% - 6px)`, width: 12, height: 12, borderRadius: '50%', background: PINK }} />
            </div>
            <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: '#E8E7E2' }}><span>{fmt(t)}</span><span>{dur ? fmt(dur) : '—:—'}</span></div>
          </div>
        </motion.div>
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 12, position: 'relative', zIndex: 3 }}>
        <Btn onClick={() => go(-1)}>← Préc.</Btn>
        <Btn onClick={togglePlay} color="var(--pink)">{playing ? 'Pause BO' : 'Écouter la BO'}</Btn>
        <Btn onClick={() => setOpen(true)}>Détails</Btn>
        <Btn onClick={() => go(1)}>Suiv. →</Btn>
      </motion.div>

      {/* RECHERCHE */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearchOpen(false)} onWheel={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()}
            style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(23,23,23,.25)', backdropFilter: 'blur(4px)', display: 'grid', placeItems: 'center', padding: 24 }}>
            <motion.div initial={{ y: 30, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}
              onClick={e => e.stopPropagation()} onWheel={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()}
              style={{ width: '100%', maxWidth: 520, maxHeight: '80dvh', overflow: 'auto', background: 'var(--paper)', color: 'var(--ink)', border: '1px solid var(--ink)', padding: '28px 28px 12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p className="mono" style={{ margin: 0 }}>Rechercher</p>
                <button className="mono" onClick={() => setSearchOpen(false)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>Fermer</button>
              </div>
              <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Titre ou réalisateur…"
                style={{ width: '100%', margin: '20px 0 8px', padding: '10px 0', background: 'none', border: 0, borderBottom: '1px solid var(--ink)', color: 'var(--ink)', font: '300 18px Inter', outline: 0 }} />
              {results.length === 0 && <p className="mono" style={{ padding: '16px 0' }}>Aucun résultat.</p>}
              {results.map((v, k) => (
                <motion.button key={v.id} onClick={() => choose(v.id)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + k * 0.05 }} whileHover={{ x: 8 }}
                  style={{ width: '100%', display: 'flex', alignItems: 'baseline', gap: 16, padding: '16px 0', background: 'none', border: 0, borderBottom: '1px solid #d8d7d2', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer' }}>
                  <span className="mono" style={{ opacity: 0.5 }}>{String(k + 1).padStart(2, '0')}</span>
                  <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: 17 }}>{v.title}</span><span className="mono" style={{ opacity: 0.6 }}>{v.director} — {v.year}</span></span>
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FICHE DÉTAILS + BO */}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 80, background: '#171717ee', color: 'var(--paper)', display: 'grid', placeItems: 'center', padding: 24 }}>
            <motion.div initial={{ y: 50, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} style={{ maxWidth: 560, maxHeight: '90dvh', overflow: 'auto' }}>
              <motion.p className="mono" {...rise(0)} style={{ margin: '0 0 14px' }}>{cur.director} — {cur.year}</motion.p>
              <h2 style={{ margin: 0 }}><Letters text={cur.title} delay={0.1} /></h2>
              <motion.p {...rise(2)} style={{ margin: '20px 0' }}>{cur.desc}</motion.p>
              <motion.p className="mono" {...rise(3)}>Genres : {cur.genres.join(' · ')}</motion.p>
              <motion.p className="mono" {...rise(4)} style={{ marginTop: 16, color: PINK }}>Bande originale : {cur.soundtrack}</motion.p>
              <motion.button className="btn" {...rise(5)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} style={{ marginTop: 16 }} onClick={e => { e.stopPropagation(); togglePlay() }}>
                {playing ? 'Pause la BO ❚❚' : 'Écouter la BO ▶'}
              </motion.button>
              <motion.p className="mono" {...rise(6)} style={{ marginTop: 24 }}>Cliquer pour fermer</motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}