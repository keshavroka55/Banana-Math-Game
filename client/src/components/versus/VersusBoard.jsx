import { useState } from 'react'
import { CheckCircle2, Clock, LogOut, Send, ShieldAlert, XCircle } from 'lucide-react'
import AnswerOptions from '../AnswerOptions'
import Button from '../Button'
import Card from '../Card'
import ConfirmDialog from '../ConfirmDialog'
import ErrorMessage from '../ErrorMessage'
import QuestionImage from '../QuestionImage'
import PlayerPanel from './PlayerPanel'
import RopeMeter from './RopeMeter'
import TugStage from './TugStage'

// What to tell the player under the puzzle. Pure function: easy to read, easy to test.
function describeRound({ roundResult, myAnswer, me, opponent }) {
  if (roundResult) {
    const { winnerSide, reason, correctAnswer } = roundResult
    if (winnerSide === me.side) return { tone: 'good', icon: CheckCircle2, text: 'Correct! You pulled the rope one step your way.' }
    if (winnerSide === opponent.side) return { tone: 'bad', icon: XCircle, text: `${opponent.name} was faster. The answer was ${correctAnswer}.` }
    if (reason === 'timeout') return { tone: 'neutral', icon: Clock, text: `Time is up! The answer was ${correctAnswer}.` }
    return { tone: 'neutral', icon: XCircle, text: `Nobody got it. The answer was ${correctAnswer}.` }
  }
  if (myAnswer?.correct === false) return { tone: 'warn', icon: ShieldAlert, text: 'Wrong answer. You are locked out until the next puzzle.' }
  if (myAnswer) return { tone: 'neutral', icon: Send, text: 'Answer sent. Waiting for the server...' }
  return null
}

// Small status chip under a player's name.
function statusFor({ side, me, roundResult, myAnswer }) {
  if (roundResult?.winnerSide === side) return { tone: 'good', text: 'Pulled the rope!' }
  if (side === me.side && !roundResult && myAnswer?.correct === false) return { tone: 'bad', text: 'Locked out' }
  return null
}

/**
 * VersusBoard - the screen while a match is running (countdown, rounds and the final pose).
 * It only DISPLAYS state. Everything comes from useMatch (and the server behind it).
 */
export default function VersusBoard({ match, finished = false }) {
  const { me, opponent, opponentOnline, winSteps, ropePosition, scores, question, myAnswer, roundResult, pull, winnerSide, phase, countdown, error } = match
  const [confirmLeave, setConfirmLeave] = useState(false)

  const playerA = me.side === 'A' ? me : opponent
  const playerB = me.side === 'B' ? me : opponent
  const stepsA = Math.max(ropePosition, 0)
  const stepsB = Math.max(-ropePosition, 0)

  const banner = describeRound({ roundResult, myAnswer, me, opponent })
  const BannerIcon = banner?.icon

  // Buttons are locked once I answered, after the round ended, or while there is no puzzle.
  const locked = !question || Boolean(myAnswer) || Boolean(roundResult) || finished
  // After my wrong answer: mark my choice red, but keep the real answer secret until the round ends.
  const feedback = roundResult ? { correctAnswer: roundResult.correctAnswer } : myAnswer?.correct === false ? { correctAnswer: null } : null

  return (
    <div className="versus stack">
      {/* names + scores above their characters */}
      <div className="versus-header">
        <PlayerPanel player={playerA} side="A" score={scores.A} steps={stepsA} winSteps={winSteps} isYou={me.side === 'A'} status={statusFor({ side: 'A', me, roundResult, myAnswer })} online={me.side === 'A' || opponentOnline} />
        <div className="versus-center">
          <span className="round-chip">{question ? `Round ${question.round}` : 'Get ready'}</span>
          <span className="vs-mark">VS</span>
        </div>
        <PlayerPanel player={playerB} side="B" score={scores.B} steps={stepsB} winSteps={winSteps} isYou={me.side === 'B'} status={statusFor({ side: 'B', me, roundResult, myAnswer })} online={me.side === 'B' || opponentOnline} />
      </div>

      {/* animated tug of war */}
      <div className="stage-wrap">
        <TugStage ropePosition={ropePosition} winSteps={winSteps} pull={pull} winnerSide={winnerSide} />
        {phase === 'countdown' && (
          <div className="countdown-overlay" role="status" aria-live="assertive">
            <span key={countdown} className="countdown-number">{countdown > 0 ? countdown : 'PULL!'}</span>
          </div>
        )}
      </div>

      <RopeMeter ropePosition={ropePosition} winSteps={winSteps} meSide={me.side} />

      {!opponentOnline && !finished && (
        <p className="notice notice-warn" role="status">Your opponent lost the connection. Waiting a few seconds for them to come back...</p>
      )}

      {/* the puzzle: both players see the same one */}
      {!finished && (
        <Card className="versus-question">
          {question ? (
            <>
              {/* key restarts the shrinking timer bar for every new puzzle */}
              <div className="timer" aria-hidden="true">
                <div key={question.questionId} className="timer-bar" style={{ animationDuration: `${question.durationMs}ms` }} />
              </div>
              <QuestionImage key={question.questionId} src={question.imageUrl} />
              <AnswerOptions options={question.options} selected={myAnswer?.option ?? null} feedback={feedback} disabled={locked} onSelect={match.handleAnswer} />
            </>
          ) : (
            <p className="center-text muted">The first puzzle is coming...</p>
          )}

          {banner && (
            <p className={`round-banner tone-${banner.tone}`} role="status">
              <BannerIcon size={20} aria-hidden="true" /> {banner.text}
            </p>
          )}
          <ErrorMessage message={error} />
        </Card>
      )}

      {!finished && (
        <div className="center-text">
          <Button variant="ghost" onClick={() => setConfirmLeave(true)}>
            <LogOut size={16} aria-hidden="true" /> Leave match
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmLeave}
        title="Leave the match?"
        message="Leaving counts as a loss and your opponent wins."
        confirmLabel="Leave match"
        danger
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false)
          match.handleLeaveMatch()
        }}
      />
    </div>
  )
}
