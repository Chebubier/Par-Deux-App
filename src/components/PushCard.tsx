import { useEffect, useState } from 'react'
import { disablePush, enablePush, isIos, isStandalone, pushActive, pushSupported } from '../lib/push'

/** Profil: Push-Mitteilungen für Einladungen auf diesem Gerät ein- oder ausschalten. */
export default function PushCard() {
  const [active, setActive] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supported = pushSupported()
  const needsHomeScreen = isIos() && !isStandalone()

  useEffect(() => {
    if (supported) pushActive().then(setActive, () => setActive(false))
  }, [supported])

  async function toggle(on: boolean) {
    setBusy(true)
    setError(null)
    try {
      if (on) await enablePush()
      else await disablePush()
      setActive(on)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <section className="card">
      <h2>Mitteilungen</h2>
      {needsHomeScreen || !supported ? (
        <p className="muted small">
          {needsHomeScreen
            ? 'Damit du bei Einladungen eine Mitteilung bekommst, öffne Par Deux über das Symbol auf deinem Home-Bildschirm und schalte sie dort ein.'
            : 'Dieses Gerät oder dieser Browser unterstützt keine Mitteilungen.'}
        </p>
      ) : (
        <>
          <p className="muted small">
            {active
              ? 'Aktiv: Du bekommst auf diesem Gerät eine Mitteilung, wenn dich jemand zu einem Match einlädt.'
              : 'Bekomme eine Mitteilung, wenn dich jemand zu einem Match einlädt.'}
          </p>
          {Notification.permission === 'denied' ? (
            <p className="warning small">
              Mitteilungen sind für Par Deux blockiert. Du kannst sie in den iPhone-Einstellungen unter Mitteilungen
              wieder erlauben.
            </p>
          ) : (
            <div className="row actions">
              {active ? (
                <button className="btn ghost small" disabled={busy} onClick={() => toggle(false)}>
                  Ausschalten
                </button>
              ) : (
                <button className="btn primary small" disabled={busy || active === null} onClick={() => toggle(true)}>
                  Mitteilungen aktivieren
                </button>
              )}
            </div>
          )}
          {error && <p className="error small">{error}</p>}
        </>
      )}
    </section>
  )
}
