import { NavLink } from 'react-router'
import '../styles/index.css'
import { DiceIcon, HeartIcon, HomeIcon } from './icons.jsx'
import './NavBar.css'

function tabClass({ isActive }) {
  return `nav-bar__tab${isActive ? ' nav-bar__tab--active' : ''}`
}

export default function NavBar({ onFortune, className = '' }) {
  return (
    <nav className={`nav-bar ${className}`.trim()} aria-label="Main">
      <NavLink to="/" end className={tabClass}>
        <HomeIcon />
        <span className="nav-bar__label">Home</span>
      </NavLink>

      <button
        type="button"
        className="nav-bar__fortune"
        aria-label="Roll for a place"
        onClick={onFortune}
      >
        <DiceIcon />
      </button>

      <NavLink to="/saved" className={tabClass}>
        <HeartIcon />
        <span className="nav-bar__label">Saved</span>
      </NavLink>
    </nav>
  )
}
