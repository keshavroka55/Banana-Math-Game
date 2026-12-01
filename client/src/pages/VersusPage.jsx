import { Wifi, WifiOff } from 'lucide-react'
import VersusBoard from '../components/versus/VersusBoard'
import VersusLobby from '../components/versus/VersusLobby'
import VersusResult from '../components/versus/VersusResult'
import { useMatch } from '../hooks/useMatch'

/**
 * VersusPage - two-player tug of war.
 * The route is wrapped in <ProtectedRoute> (see App.jsx) because a match needs
 * a real account: the result is saved for BOTH players.
 */
export default function VersusPage() {
  const match = useMatch()
  const inMatch = match.me && ['countdown', 'playing', 'finished'].includes(match.phase)

  return (
    <div className="container versus-page stack">
      <div className="page-title">
        <div>
          <h1>Banana Tug of War</h1>
          <p className="muted">Race a friend to the answer and pull the rope to your side.</p>
        </div>
        <span className={`conn-pill conn-${match.connection}`} role="status">
          {match.connection === 'online' ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
          {match.connection === 'online' ? 'Connected' : match.connection === 'connecting' ? 'Connecting...' : 'Offline'}
        </span>
      </div>

      {inMatch ? (
        <>
          <VersusBoard match={match} finished={match.phase === 'finished'} />
          {match.phase === 'finished' && <VersusResult match={match} />}
        </>
      ) : (
        <VersusLobby match={match} />
      )}
    </div>
  )
}
