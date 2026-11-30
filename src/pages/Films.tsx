import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'

export default function Films() {
  const [films, setFilms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [i, setI] = useState(0)
  const [allOpen, setAllOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('film_proposals').select('*').order('created_at', { ascending: false })
      if (data) setFilms(data)
      setLoading(false)
    }
    load()
  }, [])

  const cur = films[i]
  const last4 = films.slice(0, 4)
  const filtered = films.filter(f => (f.title + ' ' + f.director).toLowerCase().includes(query.toLowerCase()))

  if (loading) return <div className="page"><p className="mono">Chargement des films…</p></div>

  if (!films.length || !cur) {
    return (
      <div className="page">
        <h1 style={{ fontSize: 'clamp(40px,7vw,104px)' }}>VOS<br />FILMS</h1>
        <p className="mono" style={{ margin: '24px 0' }}>Aucun film proposé pour l'instant.</p>
        <p style={{ opacity: .7, marginBottom: 24 }}>Sois la première à proposer un film, il apparaîtra ici pour tout le monde.</p>
        <Link className="btn" to="/ajouter-film">Proposer un film</Link>
      </div>
    )
  }

  return (
    <div className="page" style={{ overflow: 'hidden' }}>
      <div className="split" style={{ alignItems: 'center', gridTemplateColumns: '1.05fr 0.95fr', gap: '24px' }}>
        {/* AFFICHE + BOBINE */}
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={cur.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              style={{ position: 'relative', width: 'min(420px, 80vw)', aspectRatio: '2/3', overflow: 'hidden', background: '#111' }}
            >
              {cur.cover_url ? (
                <img src={cur.cover_url} alt={cur.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--pink)', color: '#fff', font: '800 40px Archivo', textAlign: 'center', padding: 20 }}>{cur.title}</div>
              )}
              <div style={{ position: 'absolute', top: 12, right: 12, background: '#fff', color: '#000', padding: '4px 10px', borderRadius: 99, fontFamily: 'JetBrains Mono', fontSize: 11 }}>🎬 {cur.genre || 'Film'}</div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* INFOS */}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 'clamp(40px,6vw,92px)' }}>VOS<br />FILMS</h1>
          <p className="mono" style={{ color: 'var(--pink)', margin: '28px 0 8px' }}>{String(i + 1).padStart(2, '0')}/{String(films.length).padStart(2, '0')}</p>
          <AnimatePresence mode="wait">
            <motion.div key={cur.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div style={{ font: '700 clamp(24px,3vw,40px)/1.1 Archivo', letterSpacing: '-.02em', margin: '8px 0 4px' }}>{cur.title}</div>
              <p className="mono">{cur.director} {cur.year ? `· ${cur.year}` : ''} {cur.by_name ? `· par ${cur.by_name}` : ''}</p>
              {cur.why && <p style={{ marginTop: 16, opacity: .8, fontSize: 15, lineHeight: 1.6 }}>{cur.why}</p>}
            </motion.div>
          </AnimatePresence>

          <div style={{ display: 'flex', gap: 14, marginTop: 24 }}>
            <button className="btn" onClick={() => setI((i - 1 + films.length) % films.length)}>← Précédent</button>
            <button className="btn" onClick={() => setI((i + 1) % films.length)}>Suivant →</button>
          </div>

          <p className="mono" style={{ color: 'var(--pink)', margin: '36px 0 4px' }}>Les 4 derniers</p>
          {last4.map((f) => {
            const k = films.findIndex(x => x.id === f.id)
            return (
              <button key={f.id} className={'track' + (k === i ? ' on' : '')} onClick={() => setI(k)}>
                <span className="mono">{String(k + 1).padStart(2, '0')}</span>
                <div className="sq" style={{ backgroundImage: f.cover_url ? `url("${f.cover_url}")` : undefined, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: 'var(--pink)' }} />
                <span style={{ minWidth: 0 }}>
                  <b style={{ fontWeight: 500 }}>{f.title}</b><br />
                  <span className="mono">{f.director} {f.year ? `· ${f.year}` : ''}</span>
                </span>
                <span className="mono">{f.genre || ''}</span>
              </button>
            )
          })}

          <button className="btn" style={{ marginTop: 24, width: '100%' }} onClick={() => setAllOpen(true)}>
            Afficher tous les films ({films.length})
          </button>
          <Link className="btn" style={{ marginTop: 12 }} to="/ajouter-film">Proposer un film</Link>
        </div>
      </div>

      {/* POPUP TOUS LES FILMS */}
      <AnimatePresence>
        {allOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAllOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(23,23,23,.25)', display: 'grid', placeItems: 'center', padding: 24 }}>
            <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, maxHeight: '80dvh', overflow: 'auto', background: 'var(--paper)', padding: '28px 28px 12px', border: '1px solid var(--ink)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <p className="mono" style={{ margin: 0 }}>Tous les films</p>
                <button className="mono" onClick={() => setAllOpen(false)}>Fermer</button>
              </div>
              <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Titre ou réalisateur…" style={{ width: '100%', margin: '20px 0 8px', padding: '10px 0', background: 'none', border: 0, borderBottom: '1px solid var(--ink)', outline: 0, font: '300 18px Inter' }} />
              {filtered.map((f, k) => (
                <button key={f.id} onClick={() => { setI(films.findIndex(x => x.id === f.id)); setAllOpen(false); setQuery('') }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '16px 0', background: 'none', border: 0, borderBottom: '1px solid #d8d7d2', textAlign: 'left', cursor: 'pointer' }}>
                  <span className="mono" style={{ opacity: .5 }}>{String(k + 1).padStart(2, '0')}</span>
                  {f.cover_url && <img src={f.cover_url} alt="" style={{ width: 40, height: 60, objectFit: 'cover', flexShrink: 0 }} />}
                  <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: 17 }}>{f.title}</span><span className="mono" style={{ opacity: .6 }}>{f.director} {f.year ? `· ${f.year}` : ''}</span></span>
                  <span className="mono">{f.genre || ''}</span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}