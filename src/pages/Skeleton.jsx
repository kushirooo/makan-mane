export function Placeholder({ title }) {
  return (
    <main className="app">
      <h1 className="app__title">{title}</h1>
      <p className="app__tagline">This screen is not built yet.</p>
    </main>
  )
}

export function NotFound() {
  return (
    <main className="app">
      <h1 className="app__title">Page not found</h1>
      <p className="app__tagline">That page does not exist.</p>
    </main>
  )
}
