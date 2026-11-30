import '../styles/index.css'
import './EmptyState.css'

export default function EmptyState({ message, className = '' }) {
  return (
    <p className={`empty-state ${className}`.trim()} role="status">
      {message}
    </p>
  )
}
