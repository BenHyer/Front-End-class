import { useParams } from 'react-router'

export default function GamePage() {
  const { roomCode } = useParams()
  return (
    <div className="min-h-svh bg-slate-900 p-4 text-slate-100">
      <h1 className="text-3xl font-bold">Room {roomCode}</h1>
    </div>
  )
}
