import { useAuth } from '../lib/auth'
import { formatLk } from '../lib/supabase'
import Avatar from '../components/Avatar'

export default function Home() {
  const { profile, signOut } = useAuth()
  if (!profile) return null
  return (
    <div className="screen">
      <header className="topbar">
        <div className="who">
          <Avatar name={profile.display_name} url={profile.avatar_url} />
          <div>
            <div className="muted small">Willkommen zurück</div>
            <div className="name">{profile.display_name}</div>
          </div>
        </div>
        <button className="btn ghost small" onClick={signOut}>
          Abmelden
        </button>
      </header>

      <section className="card lk-card">
        <div className="muted small">Deine Leistungsklasse</div>
        <div className="lk-value">LK {formatLk(profile.lk)}</div>
        <div className="stats">
          <div>
            <span>{profile.matches_played}</span>Matches
          </div>
          <div>
            <span>{profile.wins}</span>Siege
          </div>
          <div>
            <span>{formatLk(profile.best_lk)}</span>Beste LK
          </div>
        </div>
      </section>

      <section className="card soon">
        <h2>Matches</h2>
        <p className="muted">Kommt mit Meilenstein 2: Match starten, Mitspieler einladen, Scorekarte führen.</p>
      </section>
      <section className="card soon">
        <h2>Rangliste</h2>
        <p className="muted">Kommt mit Meilenstein 4.</p>
      </section>
    </div>
  )
}
