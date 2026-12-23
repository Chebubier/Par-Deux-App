import { isStandalone } from './push'

/**
 * iOS-Fehler (WebKit Bug 301108 / 301994 / 313800): Home-Bildschirm-Apps starten um die Höhe der
 * Statusleiste zu kurz, der fehlende Streifen liegt unten und ist für die Seite unerreichbar.
 * Die min-height auf html (styles.css) bringt iOS dazu, den ganzen Bildschirm freizugeben, kurz
 * nach dem Start kommt dann ein "resize". Solange (oder falls) das nicht passiert, endet die Seite
 * schon über dem Home-Balken: Dann setzen wir die Klasse "vp-short" am <html>, und die
 * Navigationsleiste lässt ihren Abstand zum Home-Balken weg.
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
  window.visualViewport?.addEventListener('resize', check)
}
