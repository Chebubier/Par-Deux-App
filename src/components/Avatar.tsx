import SantaHat, { hatsActive } from './SantaHat'

type Props = { name: string; url?: string | null; size?: number }

/** Profilbild oder, falls keins vorhanden, Initialen in Limette auf Dunkelgrün. */
export default function Avatar({ name, url, size = 44 }: Props) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const style = { width: size, height: size, fontSize: size * 0.38 }
  return (
    <span className="avatar-wrap">
      {url ? (
        <img className="avatar" src={url} alt={name} style={style} />
      ) : (
        <div className="avatar avatar-fallback" style={style} aria-label={name}>
          {initials}
        </div>
      )}
      {hatsActive() && <SantaHat />}
    </span>
  )
}
