import coin from '../assets/shop/coin.webp'

/** Münze mit Betrag, z. B. für Kontostand und Preise. */
export default function CoinAmount({ value, plus = false }: { value: number; plus?: boolean }) {
  return (
    <span className="coin-amount" aria-label={`${value} P2 Coins`}>
      <img src={coin} alt="" />
      {plus && value > 0 ? '+' : ''}
      {value < 0 ? `−${-value}` : value}
    </span>
  )
}
