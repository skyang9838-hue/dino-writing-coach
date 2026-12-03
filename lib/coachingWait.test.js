import { describe, expect, it, vi } from 'vitest'
import { MIN_COACHING_WAIT_MS, WRITING_TIPS, detectWritingIssue, pickWritingTip, withMinimumWait } from './coachingWait.js'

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

  it('꿀팁은 비어 있지 않고 겹치지 않으며 모두 ✗/✓ 예시가 있다', () => {
    expect(WRITING_TIPS.length).toBeGreaterThan(5)
    expect(new Set(WRITING_TIPS.map((tip) => tip.id)).size).toBe(WRITING_TIPS.length)
    expect(new Set(WRITING_TIPS.map((tip) => tip.text)).size).toBe(WRITING_TIPS.length)
    for (const tip of WRITING_TIPS) {
      expect(tip.bad.length).toBeGreaterThan(0)
      expect(tip.good.length).toBeGreaterThan(0)
    }
  })
})

describe('글을 보고 꿀팁 고르기', () => {
  it('"뭐뭐: " 개요식 줄이 둘 이상이면 개요 꿀팁', () => {
    const writing = `면담한 사람: 영양사 선생님
면담한 이유: 급식이 궁금해서
알게 된 점: 일곱 시에 출근하신다`
    expect(detectWritingIssue(writing)).toBe('outline')
  })

  it('한 줄마다 Enter를 치면 모으기 꿀팁', () => {
    const writing = `영양사 선생님을 면담했다.
선생님은 일곱 시에 오신다.
재료를 확인하신다.
반찬을 남기면 속상하시다.`
    expect(detectWritingIssue(writing)).toBe('merge-lines')
  })

  it('길게 썼는데 문단이 하나뿐이면 나누기 꿀팁', () => {
    expect(detectWritingIssue('가나다라마바사. '.repeat(40))).toBe('split-paragraph')
  })

  it('문단을 잘 나눈 글이나 짧은 글은 문제 없음', () => {
    const good = `영양사 선생님을 면담했다. 급식이 궁금했기 때문이다.

  선생님은 일곱 시에 오셔서 재료를 확인하신다. 반찬을 남기면 속상하시다고 했다.

  앞으로 급식을 남기지 않겠다.`
    expect(detectWritingIssue(good)).toBeNull()
    expect(detectWritingIssue('짧은 글이다.')).toBeNull()
    expect(detectWritingIssue('')).toBeNull()
  })

  it('개요식이 한 아이에게 모으기보다 먼저 잡힌다', () => {
    const writing = `이유: 궁금해서
시간: 점심
장소: 급식실
느낌: 좋았다`
    expect(detectWritingIssue(writing)).toBe('outline')
  })

  it('문제가 없으면 모으기·나누기·개요 꿀팁은 나오지 않는다', () => {
    const issueIds = ['outline', 'merge-lines', 'split-paragraph']
    for (let i = 0; i < 20; i += 1) {
      const tip = pickWritingTip('짧은 글이다.', () => i / 20)
      expect(issueIds).not.toContain(tip.id)
    }
  })

  it('문제가 잡히면 그 꿀팁을 고른다', () => {
    expect(pickWritingTip('가나다라마바사. '.repeat(40)).id).toBe('split-paragraph')
  })
})
