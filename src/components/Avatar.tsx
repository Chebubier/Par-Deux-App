import { itemImage } from '../lib/shop'
import SantaHat, { hatsActive } from './SantaHat'

/** Getragene Artikel aus dem Shop, passt direkt zu einem Profil. */
export type Look = { worn_hat?: string | null; worn_frame?: string | null }

type Props = {
  name: string
  url?: string | null
  size?: number
  look?: Look | null
  /** false: ohne Weihnachtsmütze (Vorschau im Shop) */
  santa?: boolean
}

/** Profilbild oder, falls keins vorhanden, Initialen in Limette auf Dunkelgrün. */
export default function Avatar({ name, url, size = 44, look, santa = true }: Props) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const hat = itemImage(look?.worn_hat)
  const frame = itemImage(look?.worn_frame)
  const style = { width: size, height: size, fontSize: size * 0.38 }
  // Unter einer Kopfbedeckung rücken die Initialen nach unten, damit sie lesbar bleiben
  const fallbackStyle = hat ? { ...style, fontSize: size * 0.35, paddingTop: size * 0.28 } : style
  return (
    <span className={`avatar-wrap ${frame && size <= 44 ? 'framed-small' : ''}`}>
      {url ? (
        <img className="avatar" src={url} alt={name} style={style} />
      ) : (
        <div className="avatar avatar-fallback" style={fallbackStyle} aria-label={name}>
          {initials}
        </div>
      )}
      {frame && <img className="worn worn-frame" src={frame} alt="" />}
      {/* Eine eigene Kopfbedeckung ersetzt die Weihnachtsmütze */}
      {hat && <img className={`worn worn-hat ${frame ? 'with-frame' : ''}`} src={hat} alt="" />}
      {!hat && santa && hatsActive() && <SantaHat />}
    </span>
  )
}
