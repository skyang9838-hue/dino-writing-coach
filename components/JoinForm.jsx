'use client'

import { useActionState, useRef, useState } from 'react'
import { joinActivity } from '../lib/actions.js'

export function JoinForm({ joinCode }) {
  const [state, formAction, isPending] = useActionState(joinActivity, null)
  const [number, setNumber] = useState('')
  const inputRef = useRef(null)

  // 서버가 "이미 글이 있는 번호"라고 답했고, 아이가 그 뒤로 번호를 안 바꿨을 때만 확인 칸을 띄운다.
  const askConfirm = state?.confirmNumber != null && String(state.confirmNumber) === number

  return (
    <form action={formAction}>
      <input type="hidden" name="joinCode" value={joinCode} />
      <div className="field">
        <label htmlFor="studentNumber">번호</label>
        <input
          ref={inputRef}
          id="studentNumber"
          name="studentNumber"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          placeholder="내 번호 (예: 7)"
          autoComplete="off"
          required
          autoFocus
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))}
        />
        <p className="field-hint">이름은 쓰지 않아요. 우리 반 번호만 넣어요.</p>
      </div>
      {state?.error && <p className="error-message">{state.error}</p>}

      {askConfirm ? (
        <div className="join-confirm" role="alert">
          <p className="join-confirm-title">{number}번으로 들어갈까요?</p>
          <p className="join-confirm-body">{number}번은 이미 쓴 글이 있어요. 내 번호가 맞는지 확인해 주세요.</p>
          <input type="hidden" name="confirm" value={number} />
          <div className="join-confirm-actions">
            <button type="submit" className="button-primary" disabled={isPending}>
              {isPending ? '들어가는 중...' : `네, ${number}번이 맞아요`}
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setNumber('')
                inputRef.current?.focus()
              }}
            >
              번호 다시 고르기
            </button>
          </div>
        </div>
      ) : (
        <button type="submit" className="button-primary" disabled={isPending}>
          {isPending ? '입장하는 중...' : '글쓰기 시작하기'}
        </button>
      )}
    </form>
  )
}
