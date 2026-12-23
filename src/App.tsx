import { useEffect, useRef, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase'
import ReflectiveBackground from './components/ReflectiveBackground'
import TabBar from './components/TabBar'
import { AuthProvider, useAuth } from './lib/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Admin from './pages/Admin'
import NewMatch from './pages/NewMatch'
import MatchPage from './pages/Match'
import Ranking from './pages/Ranking'
import Player from './pages/Player'
import HowTo from './pages/HowTo'
import Shop from './pages/Shop'
import Privacy from './pages/Privacy'
import PrivacyConsent from './pages/PrivacyConsent'

function Routed() {
  const { loading, profile } = useAuth()
  if (loading) {
    return (
      <div className="screen center">
        <div className="spinner" aria-label="Lädt" />
      </div>
    )
  }
  if (!profile) {
    return (
      <Routes>
        <Route path="/registrieren" element={<Register />} />
        <Route path="/datenschutz" element={<Privacy />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }
  // Bestehende Spieler ohne Zustimmung: einmalig bestätigen lassen
  if (profile.privacy_accepted_at === null) {
    return (
      <Routes>
        <Route path="/datenschutz" element={<Privacy />} />
        <Route path="*" element={<PrivacyConsent />} />
      </Routes>
    )
  }
  return (
    <>
      <LoggedIn profileId={profile.id} isAdmin={profile.role === 'admin'} />
    </>
  )
}

/** Offene Einladungen für das Abzeichen in der Leiste, alle 20 Sekunden aktualisiert. */
function useInviteCount(profileId: string): number {
  const [count, setCount] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('match_participants')
        .select('match:matches(status)')
        .eq('player_id', profileId)
        .eq('invite_status', 'invited')
      const rows = (data ?? []) as unknown as { match: { status: string } | null }[]
      setCount(rows.filter((r) => r.match?.status === 'inviting').length)
    }
    void load()
    const timer = setInterval(() => void load(), 20000)
    return () => clearInterval(timer)
  }, [profileId, pathname])
  return count
}

function LoggedIn({ profileId, isAdmin }: { profileId: string; isAdmin: boolean }) {
  const inviteCount = useInviteCount(profileId)
  const { pathname } = useLocation()
  const scroller = useRef<HTMLElement>(null)
  // Neue Seite beginnt oben
  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="with-tabbar">
      <main className="app-scroll" ref={scroller}>
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/profil" element={<Player />} />
      <Route path="/match/neu" element={<NewMatch />} />
      <Route path="/match/:id" element={<MatchPage />} />
      <Route path="/rangliste" element={<Ranking />} />
      <Route path="/spieler/:id" element={<Player />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/anleitung" element={<HowTo />} />
      <Route path="/datenschutz" element={<Privacy loggedIn />} />
      {/* Versteckter Admin-Bereich: nicht verlinkt, Rechte prüft der Server */}
      <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" />} />
      <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      </main>
      <TabBar inviteCount={inviteCount} />
    </div>
  )
}

export default function App() {
  return (
    <>
      <ReflectiveBackground />
      <HashRouter>
        <AuthProvider>
          <Routed />
        </AuthProvider>
      </HashRouter>
    </>
  )
}
