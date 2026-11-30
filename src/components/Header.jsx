import '../styles/index.css'
import LogoBubble from './LogoBubble.jsx'
import './Header.css'

export default function Header({ className = '' }) {
  return (
    <header className={`app-header ${className}`.trim()}>
      <LogoBubble />
    </header>
  )
}
