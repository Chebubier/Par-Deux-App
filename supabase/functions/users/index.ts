// Par Deux · Edge Function "users"
// Registrierung (ohne E-Mail) und Admin-Aktionen, die den geheimen Supabase-Schlüssel brauchen.
// Der geheime Schlüssel wird von Supabase automatisch bereitgestellt
// (SUPABASE_SECRET_KEYS, bei älteren Projekten SUPABASE_SERVICE_ROLE_KEY)
// und steht NIE im Code oder im Repository.
import { createClient } from 'npm:@supabase/supabase-js@2'

// Domain der unsichtbaren Platzhalter-Adressen. An diese Adressen wird nie eine Mail geschickt.
const LOGIN_EMAIL_DOMAIN = 'chebubier.github.io'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function secretKey(): string {
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (raw) {
    try {
      const keys = JSON.parse(raw) as Record<string, string>
      const key = keys.default ?? Object.values(keys)[0]
      if (key) return key
    } catch {
      /* weiter mit dem alten Schlüssel */
    }
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!legacy) throw new Error('Kein geheimer Supabase-Schlüssel verfügbar')
  return legacy
}

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  secretKey(),
  { auth: { persistSession: false, autoRefreshToken: false } },
)

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function normalizeName(name: unknown): string {
  return String(name ?? '').trim().replace(/\s+/g, ' ')
}

function checkPassword(pw: unknown): string | null {
  const s = String(pw ?? '')
  if (s.length < 8) return 'Das Passwort muss mindestens 8 Zeichen haben.'
  if (s.length > 72) return 'Das Passwort ist zu lang.'
  return null
}

async function requireAdmin(req: Request): Promise<string | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return null
  const { data: p } = await admin
    .from('profiles').select('role, status').eq('id', data.user.id).single()
  return p?.role === 'admin' && p?.status === 'approved' ? data.user.id : null
}

async function register(body: Record<string, unknown>) {
  const name = normalizeName(body.name)
  if (name.length < 3 || name.length > 60 || !name.includes(' ')) {
    return reply({ error: 'Bitte echten Vor- und Nachnamen angeben.' }, 400)
  }
  const pwError = checkPassword(body.password)
  if (pwError) return reply({ error: pwError }, 400)

  // Gibt es den Namen schon (freigegeben oder wartend)? Dann bekommt der Admin einen Hinweis.
  // Wenige Spieler: einfach alle Namen laden und vergleichen.
  const { data: existing } = await admin
    .from('profiles').select('display_name, requested_name').in('status', ['approved', 'pending'])
  const lower = name.toLowerCase()
  const conflict = (existing ?? []).some(
    (p) => p.display_name.toLowerCase() === lower || p.requested_name.toLowerCase() === lower,
  )

  const email = `${crypto.randomUUID()}@${LOGIN_EMAIL_DOMAIN}`
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password: String(body.password),
    email_confirm: true,
    user_metadata: { name },
  })
  if (error || !created.user) {
    console.error('createUser', error)
    return reply({ error: 'Registrierung fehlgeschlagen. Bitte später erneut versuchen.' }, 500)
  }

  const { error: insertError } = await admin.from('profiles').insert({
    id: created.user.id,
    display_name: name,
    requested_name: name,
    name_conflict: conflict,
    status: 'pending',
  })
  if (insertError) {
    console.error('insert profile', insertError)
    await admin.auth.admin.deleteUser(created.user.id)
    return reply({ error: 'Registrierung fehlgeschlagen. Bitte später erneut versuchen.' }, 500)
  }
  return reply({ ok: true })
}

async function resetPassword(body: Record<string, unknown>) {
  const pwError = checkPassword(body.password)
  if (pwError) return reply({ error: pwError }, 400)
  const { error } = await admin.auth.admin.updateUserById(String(body.user_id), {
    password: String(body.password),
  })
  if (error) return reply({ error: 'Passwort konnte nicht gesetzt werden.' }, 500)
  return reply({ ok: true })
}

async function reject(body: Record<string, unknown>, adminId: string) {
  const id = String(body.user_id)
  if (id === adminId) return reply({ error: 'Du kannst dich nicht selbst löschen.' }, 400)
  const { data: p } = await admin.from('profiles').select('status').eq('id', id).single()
  if (p?.status !== 'pending') {
    return reply({ error: 'Nur wartende Registrierungen können abgelehnt werden.' }, 400)
  }
  const { error } = await admin.auth.admin.deleteUser(id)
  if (error) return reply({ error: 'Ablehnen fehlgeschlagen.' }, 500)
  return reply({ ok: true })
}

async function deletePlayer(body: Record<string, unknown>, adminId: string) {
  const id = String(body.user_id)
  if (id === adminId) return reply({ error: 'Du kannst dich nicht selbst löschen.' }, 400)
  const { error: dbError } = await admin.rpc('delete_player_data', { p_id: id })
  if (dbError) return reply({ error: dbError.message || 'Löschen fehlgeschlagen.' }, 500)
  // Profilbild entfernen (falls vorhanden, Fehler egal)
  await admin.storage.from('avatars').remove([`${id}.jpg`])
  const { error } = await admin.auth.admin.deleteUser(id)
  if (error) return reply({ error: 'Spielerdaten gelöscht, Login-Account aber nicht.' }, 500)
  return reply({ ok: true })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'Nur POST' }, 405)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return reply({ error: 'Ungültige Anfrage' }, 400)
  }

  if (body.action === 'register') return register(body)

  const adminId = await requireAdmin(req)
  if (!adminId) return reply({ error: 'Nur für Admins' }, 403)

  switch (body.action) {
    case 'reset_password': return resetPassword(body)
    case 'reject': return reject(body, adminId)
    case 'delete_player': return deletePlayer(body, adminId)
    default: return reply({ error: 'Unbekannte Aktion' }, 400)
  }
})
