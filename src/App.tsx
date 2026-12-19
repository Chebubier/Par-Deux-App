import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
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
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/match/neu" element={<NewMatch />} />
      <Route path="/match/:id" element={<MatchPage />} />
      <Route path="/rangliste" element={<Ranking />} />
      <Route path="/spieler/:id" element={<Player />} />
      <Route path="/anleitung" element={<HowTo />} />
      {/* Versteckter Admin-Bereich: nicht verlinkt, Rechte prüft der Server */}
      <Route path="/admin" element={profile.role === 'admin' ? <Admin /> : <Navigate to="/" />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <Routed />
      </AuthProvider>
    </HashRouter>
  )
}
