import '../styles/index.css'
import Button from './Button.jsx'
import './ErrorState.css'

export default function ErrorState({ message, onRetry, className = '' }) {
  return (
    <div className={`error-state ${className}`.trim()} role="alert">
      <p className="error-state__message">{message}</p>
      <Button onClick={onRetry}>Retry</Button>
    </div>
  )
}
