import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../context/auth'
import { useTheme } from '../context/theme'

const tabs = [
  { to: '/', label: 'Home' },
  { to: '/game', label: 'Game' },
  { to: '/decks', label: 'Decks' },
]

export default function Layout() {
  const { admin, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  function handleLogout() {
    logout()
    close()
    navigate('/')
  }

  const menuItem = 'block w-full px-4 py-3 text-left hover:bg-slate-700'

  return (
    <div className="min-h-svh bg-slate-900 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <Link to="/" className="text-xl font-black text-fuchsia-400">Copycat</Link>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
            aria-expanded={menuOpen}
            className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-slate-800"
          >
            ☰
          </button>
          {menuOpen && (
            <nav className="absolute right-0 z-10 mt-2 w-48 overflow-hidden rounded-xl border border-slate-700 bg-slate-800 shadow-lg">
              {admin && <p className="px-4 py-2 text-sm text-slate-400">Signed in as {admin.username}</p>}
              {admin && <Link to="/history" onClick={close} className={menuItem}>Game History</Link>}
              <button onClick={toggle} className={menuItem}>
                {theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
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

      <main className="mx-auto max-w-3xl p-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-slate-700 bg-slate-800 py-3">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              isActive ? 'font-bold text-fuchsia-400' : 'text-slate-400'
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
