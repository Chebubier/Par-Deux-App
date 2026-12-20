import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Logo from '../components/Logo'

/** Einmaliger Hinweis für Spieler, die sich vor der Datenschutzerklärung registriert haben. */
export default function PrivacyConsent() {
  const { refreshProfile, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const accept = async () => {
    setBusy(true)
    setError(null)
    const { error } = await supabase.rpc('accept_privacy')
    if (error) {
      setError('Das hat nicht geklappt. Bitte später erneut versuchen.')
      setBusy(false)
      return
    }
    await refreshProfile()
  }

  return (
    <div className="screen auth">
      <header className="brand">
        <Logo />
        <h1>Datenschutz</h1>
        <p className="tagline">Einmal kurz bestätigen</p>
      </header>
      <div className="card form">
        <p>
          Par Deux hat jetzt eine Datenschutzerklärung. Sie beschreibt, welche Daten die App speichert und wofür. Bitte
          lies sie einmal und bestätige sie, um weiterzuspielen.
        </p>
        <Link className="btn" to="/datenschutz">
          Datenschutzerklärung lesen
        </Link>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" onClick={accept} disabled={busy}>
          {busy ? 'Wird gespeichert …' : 'Gelesen und einverstanden'}
        </button>
      </div>
      <p className="muted small center-text">
        Nicht einverstanden? <button className="linklike" onClick={() => void signOut()}>Abmelden</button> und beim
        Admin die Löschung deines Accounts verlangen.
      </p>
    </div>
  )
}
