import { Component, useEffect, useState } from 'react'
import '../styles/index.css'
import './ChunkErrorBoundary.css'

const NOTICE_MS = 4000

function Notice({ message }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [])

  return visible ? <p className="chunk-notice" role="status">{message}</p> : null
}

/**
 * Keeps a failed lazy load (or a crash inside the popup) from blanking the app. On an error
 * it calls `onError`, shows a short non-blocking notice, and goes back to its children the
 * next time `active` turns on.
 */
export default class ChunkErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    this.props.onError?.(error)
  }

  componentDidUpdate(previous) {
    if (this.state.failed && this.props.active && !previous.active) this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? <Notice message={this.props.message} /> : this.props.children
  }
}
