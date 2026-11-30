import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

const GENRES = ['Drame', 'Comédie', 'Romance', 'Thriller', 'Horreur', 'Science-fiction', 'Animation', 'Documentaire', 'Action', 'Autre']

export default function SubmitFilm() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [director, setDirector] = useState('')
  const [year, setYear] = useState('')
  const [genre, setGenre] = useState('')
  const [why, setWhy] = useState('')
  const [by, setBy] = useState('')
  const [cover, setCover] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      setError('Ton affiche doit faire moins de 4 Mo.')
      return
    }
    setCover(file)
    setCoverPreview(URL.createObjectURL(file))
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!title.trim() || !director.trim()) {
      setError('Il faut au moins le titre et le réalisateur.')
      return
    }
    if (!why.trim()) {
      setError('Dis-nous pourquoi tu proposes ce film.')
      return
    }

    setLoading(true)
    try {
      let coverUrl = null

      // 1. Upload de l'affiche
      if (cover) {
        const fileName = `${Date.now()}-${cover.name.replace(/[^a-zA-Z0-9.-]/g, '')}`
        const { error: uploadError } = await supabase.storage
          .from('covers')
          .upload(fileName, cover)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage
          .from('covers')
          .getPublicUrl(fileName)

        coverUrl = urlData.publicUrl
      }

      // 2. Insertion dans Supabase
      const { error: insertError } = await supabase
        .from('film_proposals')
        .insert({
          title: title.trim(),
          director: director.trim(),
          year: year ? parseInt(year) : null,
          genre: genre || null,
          cover_url: coverUrl,
          why: why.trim(),
          by_name: by.trim() || 'Anonyme',
        })

      if (insertError) throw insertError

      setSuccess(true)
      setTimeout(() => navigate('/films'), 1500)
    } catch (err: any) {
      console.error(err)
      setError('Oups, ça n’a pas marché. Réessaie.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: '160px' }}>
        <p className="mono" style={{ color: 'var(--pink)' }}>Merci !</p>
        <h1 style={{ fontSize: 'clamp(36px,6vw,72px)', marginTop: 16 }}>FILM<br />PROPOSÉ 🎬</h1>
        <p style={{ marginTop: 16, opacity: .7 }}>On te renvoie vers la page Films…</p>
      </div>
    )
  }

  return (
    <div className="page">
      <h1 style={{ fontSize: 'clamp(40px,6vw,92px)' }}>PROPOSER<br />UN FILM</h1>
      <p className="mono" style={{ margin: '16px 0 32px' }}>Partage le film qui t’obsède en ce moment</p>

      <form onSubmit={handleSubmit} style={{ maxWidth: 640 }}>
        {/* TITRE */}
        <label className="field">
          <span className="mono">Titre du film *</span>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex : 【entity-La La Land¦canonical_name=La La Land】" required />
        </label>

        {/* RÉALISATEUR */}
        <label className="field">
          <span className="mono">Réalisateur *</span>
          <input value={director} onChange={e => setDirector(e.target.value)} placeholder="Ex : Damien Chazelle" required />
        </label>

        {/* ANNÉE + GENRE */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <label className="field">
            <span className="mono">Année</span>
            <input type="number" value={year} onChange={e => setYear(e.target.value)} placeholder="2016" min={1900} max={2030} />
          </label>

          <label className="field">
            <span className="mono">Genre</span>
            <select
              value={genre}
              onChange={e => setGenre(e.target.value)}
              style={{ width: '100%', background: 'none', border: 0, outline: 0, font: '300 20px Inter', padding: '6px 0', color: 'var(--ink)', cursor: 'pointer' }}
            >
              <option value="">Choisir…</option>
              {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
        </div>

        {/* AFFICHE */}
        <div style={{ margin: '28px 0' }}>
          <p className="mono" style={{ marginBottom: 12 }}>Affiche du film</p>
          <label style={{ display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer', border: '1px dashed var(--ink)', padding: 16 }}>
            {coverPreview ? (
              <img src={coverPreview} alt="Aperçu" style={{ width: 60, height: 90, objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 60, height: 90, background: 'var(--pink)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 24 }}>🎬</div>
            )}
            <span style={{ fontSize: 14, opacity: .7 }}>
              {cover ? cover.name : 'Clique pour choisir une affiche (max 4 Mo)'}
            </span>
            <input type="file" accept="image/*" onChange={handleCover} style={{ display: 'none' }} />
          </label>
        </div>

        {/* POURQUOI */}
        <label className="field">
          <span className="mono">Pourquoi ce film ? *</span>
          <textarea value={why} onChange={e => setWhy(e.target.value)} placeholder="Parce que la fin m'a retournée, parce que la BO est incroyable…" rows={3} required style={{ resize: 'vertical' }} />
        </label>

        {/* PSEUDO */}
        <label className="field">
          <span className="mono">Ton pseudo</span>
          <input value={by} onChange={e => setBy(e.target.value)} placeholder="Ex : Manon" />
        </label>

        {error && <p className="err mono" style={{ marginTop: 16 }}>{error}</p>}

        <button type="submit" className="btn" disabled={loading} style={{ marginTop: 32, width: '100%', opacity: loading ? 0.6 : 1 }}>
          {loading ? 'Envoi en cours…' : 'Proposer ce film →'}
        </button>
      </form>
    </div>
  )
}