import { useState } from 'react'
import '../styles/index.css'
import { SearchIcon } from './icons.jsx'
import './SearchBar.css'

export default function SearchBar({
  placeholder = 'Ada idea tak?',
  value,
  onChange,
  onClick,
  onFocus,
  onBlur,
  variant = 'cream',
  ariaLabel,
  className = '',
  ...props
}) {
  const [focused, setFocused] = useState(false)
  const classes = [
    'search-bar',
    `search-bar--${variant}`,
    focused ? 'search-bar--focused' : '',
    onClick ? 'search-bar--button' : '',
    className,
  ].filter(Boolean).join(' ')

  if (onClick) {
    return (
      <button type="button" className={classes} aria-label={ariaLabel ?? 'Search restaurants'} onClick={onClick}>
        <SearchIcon />
        <span className="search-bar__hint">{placeholder}</span>
      </button>
    )
  }

  return (
    <div className={classes}>
      <SearchIcon />
      <input
        type="search"
        className="search-bar__input"
        placeholder={placeholder}
        aria-label={ariaLabel ?? 'Search restaurants'}
        value={value}
        onChange={onChange}
        onFocus={(event) => {
          setFocused(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          onBlur?.(event)
        }}
        {...props}
      />
    </div>
  )
}
