import { iniciales } from '../lib/auth'

export default function Avatar({ name, color, size = 40 }: { name: string; color?: string; size?: number }) {
  return (
    <div className={`avatar av-${color ?? 'pink'}`} style={{ width: size, height: size, fontSize: size * 0.33 }} aria-hidden>
      {iniciales(name)}
    </div>
  )
}
