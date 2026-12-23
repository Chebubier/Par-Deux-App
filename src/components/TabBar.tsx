import { NavLink, useLocation } from 'react-router-dom'

type Props = { inviteCount: number }

const icons = {
  profil: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  ),
  rangliste: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20V13h4v7M10 20V8h4v12M16 20v-5h4v5" />
    </svg>
  ),
  match: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  shop: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 8h14l1 12H4L5 8z" />
      <path d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4" />
    </svg>
  ),
  anleitung: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01" />
    </svg>
  ),
}

/** Schwebende Leiste am unteren Rand: Profil, Rangliste, Match, Shop, So geht's. */
export default function TabBar({ inviteCount }: Props) {
  const { pathname } = useLocation()
  const matchActive = pathname === '/' || pathname.startsWith('/match')
  const active = [
    pathname.startsWith('/profil'),
    pathname.startsWith('/rangliste') || pathname.startsWith('/spieler'),
    matchActive,
    pathname.startsWith('/shop'),
    pathname.startsWith('/anleitung'),
  ].indexOf(true)
  return (
    <nav className="tabbar">
      {active >= 0 && <span className="tab-pill" style={{ transform: `translateX(${active * 100}%)` }} />}
      <NavLink to="/profil" className={({ isActive }) => (isActive ? 'active' : '')}>
        {icons.profil}
        <span>Profil</span>
      </NavLink>
      <NavLink to="/rangliste" className={({ isActive }) => (isActive || pathname.startsWith('/spieler') ? 'active' : '')}>
        {icons.rangliste}
        <span>Rangliste</span>
      </NavLink>
      <NavLink to="/" className={matchActive ? 'active' : ''}>
        <span className="tab-icon">
          {icons.match}
          {inviteCount > 0 && <span className="tab-badge">{inviteCount}</span>}
        </span>
        <span>Match</span>
      </NavLink>
      <NavLink to="/shop" className={({ isActive }) => (isActive ? 'active' : '')}>
        {icons.shop}
        <span>Shop</span>
      </NavLink>
      <NavLink to="/anleitung" className={({ isActive }) => (isActive ? 'active' : '')}>
        {icons.anleitung}
        <span>So geht’s</span>
      </NavLink>
    </nav>
  )
}
