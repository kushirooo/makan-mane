import '../styles/index.css'
import './LogoBubble.css'

export default function LogoBubble({ className = '' }) {
  return (
    <span className={`logo-bubble ${className}`.trim()} role="img" aria-label="MANE?">
      <span className="logo-bubble__word" aria-hidden="true">
        mane<span className="logo-bubble__mark">?</span>
      </span>
    </span>
  )
}
