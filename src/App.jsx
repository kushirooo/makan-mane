import { lazy, Suspense, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import ChunkErrorBoundary from './components/ChunkErrorBoundary.jsx'
import TabLayout from './components/TabLayout.jsx'
import Home from './pages/Home.jsx'
import RestaurantDetail from './pages/RestaurantDetail.jsx'
import Results from './pages/Results.jsx'
import ReviewForm from './pages/ReviewForm.jsx'
import Reviews from './pages/Reviews.jsx'
import Saved from './pages/Saved.jsx'
import Search from './pages/Search.jsx'
import { NotFound } from './pages/Skeleton.jsx'

// The fortune popup carries the animation player, so it loads only when first opened.
const loadFortuneModal = () => lazy(() => import('./components/FortuneModal.jsx'))

// The component gallery exists only in development; the production build drops it.
const DevComponents = import.meta.env.DEV
  ? lazy(() => import('./pages/DevComponents.jsx'))
  : null

function App() {
  const [fortuneOpen, setFortuneOpen] = useState(false)
  // A lazy component remembers a failed load, so a failure swaps in a fresh one for next time.
  const [FortuneModal, setFortuneModal] = useState(loadFortuneModal)
  const { pathname } = useLocation()
  const [fortunePath, setFortunePath] = useState(pathname)

  // The popup belongs to the screen it was opened on; any route change closes it.
  if (fortunePath !== pathname) {
    setFortunePath(pathname)
    setFortuneOpen(false)
  }

  return (
    <>
      <Routes>
        <Route element={<TabLayout onFortune={() => setFortuneOpen(true)} />}>
          <Route path="/" element={<Home />} />
          <Route path="/saved" element={<Saved />} />
        </Route>
        <Route path="/search" element={<Search />} />
        <Route path="/results" element={<Results />} />
        <Route path="/restaurant/:id" element={<RestaurantDetail />} />
        <Route path="/restaurant/:id/reviews" element={<Reviews />} />
        <Route path="/restaurant/:id/reviews/new" element={<ReviewForm />} />
        {DevComponents && (
          <Route
            path="/dev/components"
            element={(
              <Suspense fallback={null}>
                <DevComponents />
              </Suspense>
            )}
          />
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ChunkErrorBoundary
        active={fortuneOpen}
        message="Can't roll right now."
        onError={() => {
          setFortuneOpen(false)
          setFortuneModal(loadFortuneModal)
        }}
      >
        {fortuneOpen && (
          <Suspense fallback={null}>
            <FortuneModal open onClose={() => setFortuneOpen(false)} />
          </Suspense>
        )}
      </ChunkErrorBoundary>
    </>
  )
}

export default App
