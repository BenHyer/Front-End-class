import { NavLink, Outlet } from 'react-router'

const tabs = [
  { to: '/', label: 'Home' },
  { to: '/game', label: 'Game' },
  { to: '/decks', label: 'Decks' },
]

export default function Layout() {
  return (
    <div className="min-h-svh bg-slate-900 text-slate-100">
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
