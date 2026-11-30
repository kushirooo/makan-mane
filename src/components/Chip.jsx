import '../styles/index.css'
import './Chip.css'

export default function Chip({ selected = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`chip${selected ? ' chip--selected' : ''} ${className}`.trim()}
      aria-pressed={selected}
      {...props}
    >
      {children}
    </button>
  )
}
