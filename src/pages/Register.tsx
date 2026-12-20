import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { callUsersFunction } from '../lib/supabase'
import Logo from '../components/Logo'

export default function Register() {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [privacy, setPrivacy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== password2) {
      setError('Die Passwörter stimmen nicht überein.')
      return
    }
    if (!privacy) {
      setError('Bitte bestätige die Datenschutzerklärung.')
      return
    }
    setBusy(true)
    try {
      await callUsersFunction({ action: 'register', name, password, privacy_accepted: true })
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="screen auth">
        <header className="brand">
          <Logo />
          <h1>Fast geschafft</h1>
        </header>
        <div className="card">
          <p>
            Deine Registrierung ist eingegangen. Sobald der Admin sie freigegeben hat, kannst du
            dich mit deinem Namen und Passwort anmelden.
          </p>
          <Link className="btn primary" to="/">
            Zur Anmeldung
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="screen auth">
      <header className="brand">
        <Logo />
        <h1>Registrieren</h1>
        <p className="tagline">Der Admin gibt deinen Account frei.</p>
      </header>
      <form className="card form" onSubmit={submit}>
        <label>
          Vor- und Nachname
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            autoCapitalize="words"
            placeholder="z. B. Max Mustermann"
            required
          />
        </label>
        <label>
          Passwort (mind. 8 Zeichen)
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label>
          Passwort wiederholen
          <input
            type="password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} required />
          <span>
            Ich habe die <Link to="/datenschutz">Datenschutzerklärung</Link> gelesen und bin einverstanden.
          </span>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? 'Wird gesendet …' : 'Registrierung absenden'}
        </button>
      </form>
      <p className="muted small center-text">
        Schon registriert? <Link to="/">Anmelden</Link>
      </p>
    </div>
  )
}
