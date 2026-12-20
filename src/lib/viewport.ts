import { isStandalone } from './push'

/**
 * iOS-Fehler (WebKit Bug 313800 / 301994): In Home-Bildschirm-Apps ist der sichtbare
 * Bereich auf manchen iOS-Versionen um die Höhe der Statusleiste kürzer als der
 * Bildschirm. Der fehlende Streifen liegt unten und ist für die Seite unerreichbar.
 * Dann liegt das Seitenende ohnehin schon über dem Home-Balken, und der zusätzliche
 * Abstand env(safe-area-inset-bottom) unter der Navigationsleiste wäre doppelt.
 * Wir messen die Lücke und setzen dann die Klasse "vp-short" am <html>.
 */
export function watchViewport() {
  const check = () => {
    const portrait = window.innerHeight > window.innerWidth
    const screenH = Math.max(screen.width, screen.height)
    const gap = screenH - window.innerHeight
    const short = isStandalone() && portrait && gap >= 20
    document.documentElement.classList.toggle('vp-short', short)
  }
  check()
  window.addEventListener('resize', check)
  window.addEventListener('orientationchange', check)
}
