import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/auth'
import { useTheme } from '../context/theme'
import { useFocusHeading } from '../lib/useFocusHeading'

const tabs = [
  { to: '/', label: 'Home' },
  { to: '/game', label: 'Game' },
  { to: '/decks', label: 'Decks' },
]

export default function Layout() {
  const { admin, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // The menu remembers the page it was opened on, so going to another
  // page (a link, or the browser's Back button) closes it.
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const menuOpen = menuPath === pathname
  const menuButton = useRef<HTMLButtonElement>(null)
  const close = () => setMenuPath(null)

  // A new page: move focus to its heading.
  useFocusHeading(pathname)

  // Escape closes the menu and puts focus back on the ☰ button.
  useEffect(() => {
    if (!menuOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuPath(null)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  function handleLogout() {
    logout()
    close()
    navigate('/')
  }

  const menuItem = 'block w-full px-4 py-3 text-left hover:bg-slate-700'

  return (
    <div className="min-h-svh bg-slate-900 text-slate-100">
      {/* Hidden until focused: lets keyboard users jump past the header. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-30 focus:rounded-lg focus:bg-slate-800 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <Link to="/" className="text-xl font-black text-fuchsia-400">Copycat</Link>
        <div className="relative">
          <button
            ref={menuButton}
            onClick={() => setMenuPath(menuOpen ? null : pathname)}
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="account-menu"
            className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-slate-800"
          >
            ☰
          </button>
          {menuOpen && (
            <nav
              id="account-menu"
              aria-label="Account menu"
              className="absolute right-0 z-10 mt-2 w-48 overflow-hidden rounded-xl border border-slate-700 bg-slate-800 shadow-lg"
            >
              {admin && <p className="px-4 py-2 text-sm text-slate-400">Signed in as {admin.username}</p>}
              {admin && <Link to="/history" onClick={close} className={menuItem}>Game History</Link>}
              <button onClick={toggle} className={menuItem}>
                <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span> {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              {admin ? (
                <button onClick={handleLogout} className={menuItem}>Log out</button>
              ) : (
                <Link to="/login" onClick={close} className={menuItem}>Log in</Link>
              )}
            </nav>
          )}
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl p-4 pb-24">
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 flex justify-around border-t border-slate-700 bg-slate-800 py-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `px-4 py-2 ${isActive ? 'font-bold text-fuchsia-400' : 'text-slate-400'}`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
