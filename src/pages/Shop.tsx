import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import coin from '../assets/shop/coin-gross.webp'
import Avatar from '../components/Avatar'
import CoinAmount from '../components/CoinAmount'
import TopLogo from '../components/TopLogo'
import { useAuth } from '../lib/auth'
import { rpc } from '../lib/matches'
import { COIN_MATCHES_PER_DAY, ITEMS, loadPrices, loadWallet, type Item, type Wallet } from '../lib/shop'
import type { Profile } from '../lib/supabase'

const GROUPS = [
  { kind: 'hat', title: 'Kopfbedeckungen' },
  { kind: 'frame', title: 'Rahmen' },
] as const

/** Shop: Kopfbedeckungen und Rahmen für das Profilbild, bezahlt mit P2 Coins. */
export default function Shop() {
  const { profile: me, refreshProfile } = useAuth()
  // undefined = lädt noch, null = nicht verfügbar
  const [wallet, setWallet] = useState<Wallet | null | undefined>(undefined)
  const [prices, setPrices] = useState<Map<string, number>>(new Map())
  const [selected, setSelected] = useState<Item | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [w, p] = await Promise.all([loadWallet(), loadPrices()])
    setWallet(w)
    setPrices(p)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (!me) return null

  const isWorn = (item: Item) => (item.kind === 'hat' ? me.worn_hat : me.worn_frame) === item.id

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      await Promise.all([load(), refreshProfile()])
      setSelected(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const buy = (item: Item) => run(() => rpc('buy_item', { p_item: item.id }))
  const wear = (item: Item, on: boolean) =>
    run(() => rpc('wear_item', { p_kind: item.kind, p_item: on ? item.id : null }))
  const open = (item: Item) => {
    setError(null)
    setSelected(item)
  }

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Shop</h1>
        <TopLogo />
      </header>

      {wallet === undefined && <div className="spinner" aria-label="Lädt" />}
      {wallet === null && <p className="card muted">Der Shop ist gerade nicht erreichbar. Versuch es später noch einmal.</p>}

      {wallet && (
        <>
          <section className="card wallet">
            <img src={coin} alt="" />
            <div className="grow">
              <div className="wallet-balance">
                {wallet.balance < 0 ? `−${-wallet.balance}` : wallet.balance} <span>P2 Coins</span>
              </div>
              <div className="muted small">
                {wallet.balance < 0
                  ? 'Im Minus, weil ein Match gelöscht wurde. Deine Artikel behältst du.'
                  : `Heute zählen noch ${Math.max(0, COIN_MATCHES_PER_DAY - wallet.matches_today)} von ${COIN_MATCHES_PER_DAY} gewerteten Matches.`}
              </div>
            </div>
          </section>

          {GROUPS.map((group) => (
            <section key={group.kind} className="card">
              <h2>{group.title}</h2>
              <div className="shop-grid">
                {ITEMS.filter((i) => i.kind === group.kind && (prices.has(i.id) || wallet.owned.includes(i.id))).map((item) => {
                  const owned = wallet.owned.includes(item.id)
                  const worn = isWorn(item)
                  return (
                    <button key={item.id} className={`shop-tile ${worn ? 'worn-now' : ''}`} onClick={() => open(item)}>
                      <span className={`shop-tile-preview ${item.kind}`}>
                        <Avatar name={me.display_name} url={me.avatar_url} size={52} look={lookWith(item)} santa={false} />
                      </span>
                      <span className="shop-tile-name">{item.name}</span>
                      <span className="shop-tile-state">
                        {worn ? 'Getragen' : owned ? 'Gekauft' : <CoinAmount value={prices.get(item.id)!} />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ))}

          <p className="muted small center-text">
            P2 Coins gibt es nur für gewertete Matches, nie für echtes Geld.{' '}
            <Link to="/anleitung">So bekommst du sie</Link>
          </p>
        </>
      )}

      {wallet && selected && (
        <ItemSheet
          item={selected}
          me={me}
          price={prices.get(selected.id) ?? 0}
          balance={wallet.balance}
          owned={wallet.owned.includes(selected.id)}
          worn={isWorn(selected)}
          busy={busy}
          error={error}
          onBuy={() => buy(selected)}
          onWear={(on) => wear(selected, on)}
          onClose={() => !busy && setSelected(null)}
        />
      )}
    </div>
  )
}

/** Aussehen mit genau diesem Artikel, in der großen Vorschau zusammen mit dem, was man sonst trägt. */
function lookWith(item: Item, me?: Profile) {
  return item.kind === 'hat'
    ? { worn_hat: item.id, worn_frame: me?.worn_frame }
    : { worn_hat: me?.worn_hat, worn_frame: item.id }
}

/** Anprobe von unten: große Vorschau am eigenen Profilbild, kaufen, tragen oder ablegen. */
function ItemSheet({
  item,
  me,
  price,
  balance,
  owned,
  worn,
  busy,
  error,
  onBuy,
  onWear,
  onClose,
}: {
  item: Item
  me: Profile
  price: number
  balance: number
  owned: boolean
  worn: boolean
  busy: boolean
  error: string | null
  onBuy: () => void
  onWear: (on: boolean) => void
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const missing = price - balance
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={item.name} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-preview">
          <Avatar name={me.display_name} url={me.avatar_url} size={120} look={lookWith(item, me)} santa={false} />
        </div>
        <div className="sheet-title">{item.name}</div>
        {!owned && (
          <>
            <CoinAmount value={price} />
            <p className="muted small">
              {missing > 0 ? `Dir fehlen noch ${missing} P2 Coins.` : `Danach hast du noch ${balance - price} P2 Coins.`}
            </p>
          </>
        )}
        {error && <p className="error small">{error}</p>}
        <div className="sheet-actions">
          {!owned && missing <= 0 && (
            <button className="btn primary" disabled={busy} onClick={onBuy}>
              {busy ? 'Moment …' : 'Kaufen'}
            </button>
          )}
          {owned && (
            <button className="btn primary" disabled={busy} onClick={() => onWear(!worn)}>
              {busy ? 'Moment …' : worn ? 'Ablegen' : 'Tragen'}
            </button>
          )}
          <button className="btn ghost" disabled={busy} onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
