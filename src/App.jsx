import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import TabLayout from './components/TabLayout.jsx'
import Home from './pages/Home.jsx'
import RestaurantDetail from './pages/RestaurantDetail.jsx'
import Results from './pages/Results.jsx'
import ReviewForm from './pages/ReviewForm.jsx'
import Reviews from './pages/Reviews.jsx'
import Saved from './pages/Saved.jsx'
import Search from './pages/Search.jsx'
import { NotFound } from './pages/Skeleton.jsx'

// The component gallery exists only in development; the production build drops it.
const DevComponents = import.meta.env.DEV
  ? lazy(() => import('./pages/DevComponents.jsx'))
  : null

function App() {
  return (
    <Routes>
      <Route element={<TabLayout />}>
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
  )
}

export default App
