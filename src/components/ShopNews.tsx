import { useState } from 'react'
import { Link } from 'react-router-dom'
import coin from '../assets/shop/coin-gross.webp'

const KEY = 'pd-shop-news'

function seen(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

/** Einmaliger Hinweis auf P2 Coins und Shop, auch darauf, was andere sehen. */
export default function ShopNews() {
  const [hidden, setHidden] = useState(seen)
  if (hidden) return null
  const close = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // privater Modus o. ä.: dann eben ohne Merken
    }
    setHidden(true)
  }
  return (
    <section className="card shop-news">
      <img src={coin} alt="" />
      <div className="grow">
        <h2>Neu: P2 Coins und Shop</h2>
        <p className="small">
          Gewertete Matches bringen dir P2 Coins, auch deine bisherigen. Dafür gibt es Kopfbedeckungen und Rahmen für
          dein Profilbild. Was du trägst, sehen alle Spieler. Mehr dazu im <Link to="/datenschutz">Datenschutz</Link>.
        </p>
        <div className="row actions">
          <Link className="btn primary small" to="/shop" onClick={close}>
            Zum Shop
          </Link>
          <button className="btn ghost small" onClick={close}>
            Verstanden
          </button>
        </div>
      </div>
    </section>
  )
}
