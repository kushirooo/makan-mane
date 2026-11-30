import { Outlet } from 'react-router'
import NavBar from './NavBar.jsx'
import '../styles/index.css'

// Home and Saved share the floating tab bar; every other screen hides it.
// `onFortune` opens the fortune popup once that feature exists.
export default function TabLayout({ onFortune }) {
  return (
    <>
      <Outlet />
      <NavBar onFortune={onFortune} />
    </>
  )
}
