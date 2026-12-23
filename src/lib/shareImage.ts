import { PAR, formatOverPar, participantName, type MatchData } from './matches'
import { formatLk, isPro, type Profile } from './supabase'
import { P_PATH, SHIELD_PATH, TWO_PATH } from './logoPaths'

/*
 * Ergebnisbild eines Matches, komplett im Browser gezeichnet (Canvas).
 * Es wird nichts hochgeladen oder gespeichert; geteilt wird über das Teilen-Menü des Geräts.
 */

const W = 1080
const C = {
  bg: '#0b1414',
  surface: '#132120',
  border: '#1f3331',
  teal: '#38d3d2',
  lime: '#c8f53c',
  white: '#f4f7f6',
  muted: 'rgba(244,247,246,0.6)',
  red: '#e5675a',
  pro: '#0a5cff',
}
const DISPLAY = "'Barlow Condensed', 'Arial Narrow', sans-serif"
const SANS = "'Inter Variable', system-ui, sans-serif"
const APP_URL = 'chebubier.github.io/Par-Deux-App'

function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 200, size / 200)
  // Wappen um 12° geneigt
  ctx.translate(100, 105)
  ctx.transform(1, 0, Math.tan((-12 * Math.PI) / 180), 1, 0, 0)
  ctx.translate(-100, -105)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = C.lime
  ctx.lineWidth = 8
  ctx.stroke(new Path2D(SHIELD_PATH))
  ctx.save()
  ctx.translate(60, 148)
  ctx.scale(0.118, -0.118)
  ctx.fillStyle = C.white
  ctx.fill(new Path2D(P_PATH))
  ctx.restore()
  ctx.save()
  ctx.translate(105, 113)
  ctx.scale(0.092, -0.092)
  const two = new Path2D(TWO_PATH)
  ctx.strokeStyle = C.bg
  ctx.lineWidth = 54.3
  ctx.stroke(two)
  ctx.fillStyle = C.lime
  ctx.fill(two)
  ctx.restore()
  ctx.restore()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Text auf eine Breite kürzen. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

/** Pro-Badge wie in der App: blaues, um 12° geneigtes Schild. x = linke Kante, y = Mitte. */
function drawPro(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.transform(1, 0, Math.tan((-12 * Math.PI) / 180), 1, 0, 0)
  roundRect(ctx, 0, -h / 2, h * PRO_RATIO, h, h * 0.2)
  ctx.fillStyle = C.pro
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 ${Math.round(h * 0.82)}px ${DISPLAY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('PRO', (h * PRO_RATIO) / 2, h * 0.05)
  ctx.restore()
}
/** Breite des Pro-Badges im Verhältnis zur Höhe */
const PRO_RATIO = 1.75

export async function renderResultImage(data: MatchData, players: Map<string, Profile>): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`italic 800 100px ${DISPLAY}`),
    document.fonts.load(`800 100px ${DISPLAY}`),
    document.fonts.load(`700 40px ${DISPLAY}`),
    document.fonts.load(`500 40px ${SANS}`),
  ]).catch(() => {})

  const ranked = data.participants
    .filter((p) => p.invite_status === 'accepted')
    .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
  // Höhe passt sich der Spielerzahl an: quadratisch bis Hochformat 4:5
  const H = Math.min(1350, Math.max(1080, 340 + ranked.length * 168 + 172))

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Bild konnte nicht erstellt werden.')

  // Hintergrund mit Teal-Schimmer oben
  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, -120, 0, W / 2, -120, 900)
  glow.addColorStop(0, 'rgba(29,185,184,0.28)')
  glow.addColorStop(1, 'rgba(29,185,184,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Kopf
  const pad = 72
  drawLogo(ctx, pad - 18, 56, 150)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = C.lime
  ctx.font = `700 34px ${DISPLAY}`
  ctx.letterSpacing = '6px'
  ctx.fillText('PAR DEUX', pad + 150, 112)
  ctx.fillStyle = C.white
  ctx.font = `italic 800 92px ${DISPLAY}`
  ctx.letterSpacing = '0px'
  ctx.fillText('ERGEBNIS', pad + 146, 192)

  const holes = data.holes.length
  const date = new Date(data.match.finished_at ?? data.match.created_at).toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  ctx.fillStyle = C.muted
  ctx.font = `500 32px ${SANS}`
  ctx.fillText(`${date} · ${holes} Löcher · ${data.match.rated ? 'gewertet' : 'freies Match'}`, pad, 290)

  // Ergebnisliste
  const showRating = data.match.rated && data.match.rating_applied
  const aces = new Map<string, number>()
  for (const s of data.scores) if (s.strokes === 1) aces.set(s.participant_id, (aces.get(s.participant_id) ?? 0) + 1)

  const top = 340
  const avail = H - top - 150
  const rowH = Math.min(170, Math.floor((avail - (ranked.length - 1) * 18) / ranked.length))
  ranked.forEach((p, i) => {
    const y = top + i * (rowH + 18)
    const winner = p.place === 1
    roundRect(ctx, pad, y, W - 2 * pad, rowH, 28)
    ctx.fillStyle = winner ? 'rgba(200,245,60,0.08)' : C.surface
    ctx.fill()
    ctx.lineWidth = winner ? 3 : 2
    ctx.strokeStyle = winner ? C.lime : C.border
    ctx.stroke()

    const mid = y + rowH / 2
    // Platz
    ctx.fillStyle = winner ? C.lime : C.white
    ctx.font = `italic 800 ${Math.round(rowH * 0.5)}px ${DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${p.place ?? '–'}.`, pad + 78, mid + 4)
    ctx.textAlign = 'left'

    // Name und Zusatz
    const nameX = pad + 150
    const right = W - pad - 36
    const sub: string[] = []
    sub.push(`${p.total_strokes ?? 0} Schläge`)
    const a = aces.get(p.id) ?? 0
    if (a > 0) sub.push(a === 1 ? '1 Ass' : `${a} Asse`)
    const hasRating = showRating && p.lk_before != null && p.lk_after != null
    const nameSize = Math.min(52, rowH * 0.32)
    ctx.fillStyle = C.white
    ctx.font = `700 ${Math.round(nameSize)}px ${DISPLAY}`
    ctx.textBaseline = 'alphabetic'
    const proH = isPro(players.get(p.player_id ?? '')?.best_lk) ? nameSize * 0.62 : 0
    const proSpace = proH ? proH * PRO_RATIO + 18 : 0
    const name = fit(ctx, participantName(p, players).toUpperCase(), right - nameX - 200 - proSpace)
    ctx.fillText(name, nameX, mid - 4)
    if (proH) drawPro(ctx, nameX + ctx.measureText(name).width + 16, mid - 4 - nameSize * 0.35, proH)
    ctx.fillStyle = C.muted
    ctx.font = `500 ${Math.round(Math.min(30, rowH * 0.19))}px ${SANS}`
    ctx.fillText(sub.join(' · '), nameX, mid + Math.min(40, rowH * 0.26))

    // Rechts: über Par und Rating
    const over = (p.total_strokes ?? 0) - PAR * holes
    ctx.textAlign = 'right'
    ctx.fillStyle = winner ? C.lime : C.white
    ctx.font = `italic 800 ${Math.round(Math.min(64, rowH * 0.4))}px ${DISPLAY}`
    ctx.fillText(formatOverPar(over), right, hasRating ? mid - 4 : mid + 18)
    if (hasRating) {
      const diff = Number(p.lk_after) - Number(p.lk_before)
      const same = Math.abs(diff) < 0.05
      ctx.font = `700 ${Math.round(Math.min(30, rowH * 0.19))}px ${DISPLAY}`
      ctx.fillStyle = same ? C.muted : diff < 0 ? C.lime : C.red
      const delta = same ? '±0,0' : `${diff < 0 ? '▲' : '▼'} ${formatLk(Math.abs(diff))}`
      ctx.fillText(`RATING ${formatLk(Number(p.lk_after))}  ${delta}`, right, mid + Math.min(40, rowH * 0.26))
    }
    ctx.textAlign = 'left'
  })

  // Fußzeile
  ctx.fillStyle = C.muted
  ctx.font = `500 28px ${SANS}`
  ctx.textAlign = 'center'
  ctx.fillText('Jedes Loch ein Par 2.', W / 2, H - 92)
  ctx.fillStyle = C.teal
  ctx.font = `700 30px ${DISPLAY}`
  ctx.letterSpacing = '2px'
  ctx.fillText(APP_URL.toUpperCase(), W / 2, H - 52)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Bild konnte nicht erstellt werden.'))), 'image/png'),
  )
}

export async function resultImageFile(data: MatchData, players: Map<string, Profile>): Promise<File> {
  const blob = await renderResultImage(data, players)
  return new File([blob], 'par-deux-ergebnis.png', { type: 'image/png' })
}

/**
 * Bild über das Teilen-Menü verschicken, sonst herunterladen.
 * Die Datei wird vorher erzeugt, damit das Teilen direkt beim Antippen startet (iOS verlangt das).
 */
export async function shareFile(file: File) {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] })
    } catch (err) {
      if ((err as Error).name !== 'AbortError') throw err
    }
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
