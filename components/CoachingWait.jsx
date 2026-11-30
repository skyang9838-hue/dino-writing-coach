'use client'

import { useEffect, useState } from 'react'
import { COACHING_STEPS, WRITING_TIPS } from '../lib/coachingWait.js'

const STEP_MS = 2200
const TIP_MS = 3500

// 코칭을 기다리는 동안 피드백 칸에 띄우는 화면 — 디노가 글을 읽는 연출 + 꿀팁 카드.
// 기다리는 맛이 나게(사용자 2026-10-20) 최소 시간은 WritingScreen이 붙잡는다.
export function CoachingWait() {
  const [step, setStep] = useState(0)
  const [tip, setTip] = useState(() => Math.floor(Math.random() * WRITING_TIPS.length))

  useEffect(() => {
    const stepTimer = setInterval(() => setStep((s) => Math.min(s + 1, COACHING_STEPS.length - 1)), STEP_MS)
    const tipTimer = setInterval(() => setTip((t) => (t + 1) % WRITING_TIPS.length), TIP_MS)
    return () => {
      clearInterval(stepTimer)
      clearInterval(tipTimer)
    }
  }, [])

  return (
    <div className="coaching-wait" role="status" aria-live="polite">
      <div className="coaching-wait-dino">
        <img src="/dino/pose-writing.png" alt="" aria-hidden="true" />
        <span className="coaching-wait-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      <p className="coaching-wait-step">{COACHING_STEPS[step]}</p>
      <ol className="coaching-wait-progress" aria-hidden="true">
        {COACHING_STEPS.map((label, i) => (
          <li key={label} className={i <= step ? 'is-done' : ''} />
        ))}
      </ol>

      <div className="coaching-wait-tip" key={tip}>
        <p className="coaching-wait-tip-label">💡 글쓰기 꿀팁</p>
        <p className="coaching-wait-tip-text">{WRITING_TIPS[tip]}</p>
      </div>
    </div>
  )
}
