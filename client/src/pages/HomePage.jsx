import { Banana, Swords, Timer, Trophy, UserCheck } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../hooks/useAuth'

export default function HomePage() {
  const { user } = useAuth()

  return (
    <div className="container stack-lg">
      <section className="hero">
        <span className="hero-badge"><Banana size={16} aria-hidden="true" /> Picture puzzles, real-time duels</span>
        <h1>Solve the banana puzzle.<br />Win the tug of war.</h1>
        <p className="lead">Work out the missing number in every picture, train alone or race a friend and pull the rope to your side.</p>
        <div className="button-row">
          <Button to="/versus"><Swords size={18} aria-hidden="true" /> Play versus</Button>
          <Button to="/play" variant="secondary">Solo practice</Button>
        </div>
        {!user && <p className="muted">Solo needs no account. Versus and the leaderboard need a free one.</p>}
      </section>

      <section className="grid-2">
        <Card className="mode-card mode-versus">
          <span className="mode-icon"><Swords aria-hidden="true" /></span>
          <h2>Versus: tug of war</h2>
          <p>Two players, the same puzzle. The first right answer pulls the rope one step your way. Get it to 3 steps to win.</p>
          <Button to="/versus">Find an opponent</Button>
        </Card>
        <Card className="mode-card">
          <span className="mode-icon"><Timer aria-hidden="true" /></span>
          <h2>Solo: 10 puzzles</h2>
          <p>Pick one of four answers for every picture and get instant feedback. Registered players have each game saved.</p>
          <Button to="/play" variant="secondary">Start solo</Button>
        </Card>
      </section>

      <section className="grid-3">
        <Card>
          <span className="mode-icon"><UserCheck aria-hidden="true" /></span>
          <h2>Guest or player</h2>
          <p>Guests play solo for fun. Registered players get saved games and match history.</p>
        </Card>
        <Card>
          <span className="mode-icon"><Trophy aria-hidden="true" /></span>
          <h2>Leaderboard</h2>
          <p>The best score of every registered player is ranked on the server.</p>
        </Card>
        <Card>
          <span className="mode-icon"><Swords aria-hidden="true" /></span>
          <h2>Fair by design</h2>
          <p>The server checks every answer and decides the rope position, so nobody can cheat from the browser.</p>
        </Card>
      </section>
    </div>
  )
}
