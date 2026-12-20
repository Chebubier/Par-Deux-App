import Logo from './Logo'

/** Kleines P²-Wappen oben rechts in der Titelzeile jeder Seite. */
export default function TopLogo() {
  return (
    <span className="top-logo">
      <Logo size={46} />
    </span>
  )
}
