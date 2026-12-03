'use client'

import { useEffect, useState } from 'react'
import { COACHING_STEPS } from '../lib/coachingWait.js'
import { getEggScene, getEggSceneMessage, getEggStage } from '../lib/egg.js'

const STEP_MS = 2200
const SCENE_MS = { hatch: 4200, crack: 3000, wobble: 2600, rest: 2000 }

// 코칭을 누르면 화면 전체를 덮는 게임 로딩 화면 (2026-12-01 사용자: "전체화면 게임 느낌").
// phase 'waiting' = 디노 읽는 연출 + 게이지 + 꿀팁 하나(예시 포함, 안 바뀜), 'result' = 알 장면(금·깨어남) 뒤 스스로 닫힘.
// 소리 없음 (교실에서 20명이 동시에 누름).
export function CoachingOverlay({ phase, tip, previous, next, onClose }) {
  if (phase === 'waiting') return <WaitingScene tip={tip} />
  const scene = getEggScene(previous, next)
  if (!scene) return null
  return <EggScene scene={scene} previous={previous} next={next} onClose={onClose} />
}

function WaitingScene({ tip }) {
  const [step, setStep] = useState(0)
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setFilled(true))
    const stepTimer = setInterval(() => setStep((s) => Math.min(s + 1, COACHING_STEPS.length - 1)), STEP_MS)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(stepTimer)
    }
  }, [])

  return (
    <div className="game-overlay" role="status" aria-live="polite">
      <div className="game-stars" aria-hidden="true" />
      <div className="game-center">
        <img className="game-dino-reading" src="/dino/pose-writing.png" alt="" aria-hidden="true" />
        <p className="game-step">{COACHING_STEPS[step]}</p>
        <div className="game-gauge" aria-hidden="true">
          <div className={`game-gauge-fill ${filled ? 'is-running' : ''}`} />
        </div>
        {tip && (
          <div className="game-tip">
            <div className="game-tip-head">
              <span className="game-tip-label">TIP</span>
              <p className="game-tip-text">{tip.text}</p>
            </div>
            <div className="game-tip-example">
              <TipExample mark="✗" kind="bad" lines={tip.bad} />
              <TipExample mark="✓" kind="good" lines={tip.good} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function TipExample({ mark, kind, lines }) {
  return (
    <div className={`game-tip-row is-${kind}`}>
      <span className="game-tip-mark" aria-label={kind === 'good' ? '좋은 예' : '고칠 예'}>{mark}</span>
      <div className="game-tip-lines">
        {lines.map((line, index) => <p key={index}>{line}</p>)}
      </div>
    </div>
  )
}

function EggScene({ scene, previous, next, onClose }) {
  // 장면은 '전' 알에서 시작해 흔들린 뒤 '후' 알로 바뀐다.
  const [revealed, setRevealed] = useState(false)
  const before = getEggStage(previous)
  const after = getEggStage(next)
  const shownStage = revealed ? after : before === 'hatched' ? 'egg-2' : before
  const src = shownStage === 'hatched' ? '/dino/egg-hatch.png' : `/dino/${shownStage}.png`

  useEffect(() => {
    const revealTimer = setTimeout(() => setRevealed(true), scene === 'hatch' ? 1600 : 1100)
    const closeTimer = setTimeout(onClose, SCENE_MS[scene])
    const onKey = () => onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(revealTimer)
      clearTimeout(closeTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [scene, onClose])

  return (
    <div className={`game-overlay game-overlay-result scene-${scene}`} onClick={onClose} role="status" aria-live="polite">
      <div className="game-stars" aria-hidden="true" />
      <div className="game-center">
        <div className={`game-egg-wrap ${revealed ? 'is-revealed' : 'is-shaking'}`}>
          {scene === 'hatch' && revealed && <div className="game-burst" aria-hidden="true" />}
          <img className="game-egg" src={src} alt="" aria-hidden="true" />
        </div>
        <p className={`game-result-message ${revealed ? 'is-shown' : ''}`}>{getEggSceneMessage(scene, next)}</p>
        <p className="game-skip">아무 데나 누르면 넘어가요</p>
      </div>
      {scene === 'hatch' && revealed && (
        <div className="game-confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ '--i': i }} />
          ))}
        </div>
      )}
    </div>
  )
}
