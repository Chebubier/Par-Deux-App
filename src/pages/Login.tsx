import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Logo from '../components/Logo'

export default function Login() {
  const { signIn } = useAuth()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(name, password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen auth">
      <header className="brand">
        <Logo />
        <h1>Par Deux</h1>
        <p className="tagline">Jedes Loch ein Par 2.</p>
      </header>
      <form className="card form" onSubmit={submit}>
        <label>
          Vor- und Nachname
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="username"
            autoCapitalize="words"
            required
          />
        </label>
        <label>
          Passwort
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? 'Anmelden …' : 'Anmelden'}
        </button>
      </form>
      <p className="muted small center-text">
        Neu dabei? <Link to="/registrieren">Registrieren</Link>
      </p>
      <p className="muted small center-text">Passwort vergessen? Wende dich an den Admin.</p>
      <p className="muted small center-text">
        <Link to="/datenschutz">Datenschutz</Link>
      </p>
    </div>
  )
}
