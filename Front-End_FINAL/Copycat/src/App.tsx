import { createBrowserRouter, RouterProvider } from 'react-router'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import DecksPage from './pages/DecksPage'
import DeckDetailsPage from './pages/DeckDetailsPage'
import JoinGamePage from './pages/JoinGamePage'
import GamePage from './pages/GamePage'
import NotFoundPage from './pages/NotFoundPage'
import LoginPage from './pages/LoginPage'

const router = createBrowserRouter([
  // Pages inside Layout get the bottom nav.
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/decks', element: <DecksPage /> },
      { path: '/decks/:deckId', element: <DeckDetailsPage /> },
      { path: '/game', element: <JoinGamePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  // The live game is outside Layout, so it gets the full screen.
  { path: '/game/:roomCode', element: <GamePage /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
