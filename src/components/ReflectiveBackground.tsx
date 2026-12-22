import { useEffect, useRef } from 'react'
import { startReflection } from '../lib/reflection'

/** Leicht spiegelnder Teal-Hintergrund hinter der ganzen App. */
export default function ReflectiveBackground() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => startReflection(canvas.current!), [])
  return <canvas className="reflection" ref={canvas} aria-hidden="true" />
}
