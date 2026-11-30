import { describe, expect, it, vi } from 'vitest'
import { MIN_COACHING_WAIT_MS, WRITING_TIPS, withMinimumWait } from './coachingWait.js'

describe('코칭 대기 화면', () => {
  it('Gemini가 빨리 답해도 최소 시간을 채운다', async () => {
    vi.useFakeTimers()
    let done = false
    const waiting = withMinimumWait(Promise.resolve('결과')).then((r) => {
      done = true
      return r
    })
    await vi.advanceTimersByTimeAsync(MIN_COACHING_WAIT_MS - 1)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(await waiting).toBe('결과')
    vi.useRealTimers()
  })

  it('최소 시간은 6초', () => {
    expect(MIN_COACHING_WAIT_MS).toBe(6000)
  })

  it('꿀팁은 비어 있지 않고 겹치지 않는다', () => {
    expect(WRITING_TIPS.length).toBeGreaterThan(5)
    expect(new Set(WRITING_TIPS).size).toBe(WRITING_TIPS.length)
  })
})
