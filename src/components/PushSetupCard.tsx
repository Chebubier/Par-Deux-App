import { useState } from 'react'

function b64u(buf: ArrayBuffer): string {
  let bin = ''
  new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Admin: Schlüsselpaar (VAPID) für Push-Mitteilungen erzeugen.
 * Wird nur im Browser erzeugt und nirgends gespeichert. Max trägt beide Werte als Secrets in Supabase ein.
 */
export default function PushSetupCard() {
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  async function generate() {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
    const raw = await crypto.subtle.exportKey('raw', pair.publicKey)
    setKeys({ publicKey: b64u(raw), privateKey: jwk.d ?? '' })
  }

  async function copy(label: string, value: string) {
    await navigator.clipboard.writeText(value)
    setCopied(label)
  }

  return (
    <section className="card">
      <h2>Push einrichten</h2>
      <p className="muted small">
        Einmalig: Schlüssel erzeugen und beide Werte in Supabase unter Edge Functions → Secrets eintragen. Danach
        niemals neu erzeugen, sonst müssen alle ihre Mitteilungen neu aktivieren.
      </p>
      {!keys ? (
        <div className="row actions">
          <button className="btn ghost small" onClick={generate}>
            Schlüssel erzeugen
          </button>
        </div>
      ) : (
        <div className="push-keys">
          <label>VAPID_PUBLIC_KEY</label>
          <code>{keys.publicKey}</code>
          <button className="btn ghost small" onClick={() => copy('public', keys.publicKey)}>
            {copied === 'public' ? 'Kopiert' : 'Kopieren'}
          </button>
          <label>VAPID_PRIVATE_KEY (geheim, nur in Supabase eintragen)</label>
          <code>{keys.privateKey}</code>
          <button className="btn ghost small" onClick={() => copy('private', keys.privateKey)}>
            {copied === 'private' ? 'Kopiert' : 'Kopieren'}
          </button>
        </div>
      )}
    </section>
  )
}
