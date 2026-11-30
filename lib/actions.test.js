import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  upsert: vi.fn(),
  getGeminiFeedback: vi.fn(),
  getRubricCoachingFeedback: vi.fn(),
  activityFindUnique: vi.fn(),
  activityDelete: vi.fn(),
}))

vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('../auth.js', () => ({ auth: mocks.auth }))
vi.mock('./prisma.js', () => ({
  prisma: {
    submission: {
      findUnique: mocks.findUnique,
      update: mocks.update,
      upsert: mocks.upsert,
    },
    activity: {
      findUnique: mocks.activityFindUnique,
      delete: mocks.activityDelete,
    },
  },
}))
vi.mock('./coaching.js', () => {
  class CoachingApiError extends Error {
    constructor(message, status) {
      super(message)
      this.status = status
    }
  }
  return {
    CoachingApiError,
    getGeminiFeedback: mocks.getGeminiFeedback,
    getRubricCoachingFeedback: mocks.getRubricCoachingFeedback,
    // Stands in for the real spec lookup. actions.js only asks whether it got
    // a spec back, and the interview report is the only unit these tests
    // route through.
    getUnitCoachingSpec: (unitId) => (unitId === 'g6s2-unit2' ? { unitId, rubrics: [] } : null),
  }
})

import { redirect } from 'next/navigation'
import { deleteActivity, joinActivity, requestCoaching, resolveProfanityReview } from './actions.js'
import { INTERVIEW_REPORT_GENRE, INTERVIEW_REPORT_UNIT_ID } from './curriculum.js'

const assessments = [
  { rubricId: 'purpose-and-subject', criterionId: 'purpose', status: 'met' },
  { rubricId: 'purpose-and-subject', criterionId: 'interviewee', status: 'met' },
  { rubricId: 'information', criterionId: 'new-fact', status: 'met' },
  { rubricId: 'information', criterionId: 'fact-detail', status: 'partial' },
  { rubricId: 'structure', criterionId: 'opening', status: 'partial' },
  { rubricId: 'structure', criterionId: 'body', status: 'met' },
  { rubricId: 'structure', criterionId: 'closing', status: 'partial' },
]

const mission = {
  id: 'mission-1',
  rubricIds: ['information'],
  criterionIds: ['fact-detail'],
  title: '새 사실에 까닭 덧붙이기',
  instruction: '새 사실 뒤에 면담에서 들은 까닭을 하나 덧붙여 보세요.',
  criterion: '새 사실에 까닭이 추가되었는가',
}
const missions = [
  mission,
  {
    id: 'mission-2',
    rubricIds: ['structure'],
    criterionIds: ['closing'],
    title: '느낀 점 연결하기',
    instruction: '느낀 점을 본문의 면담 사실 하나와 연결해 보세요.',
    criterion: '느낀 점이 본문의 면담 사실과 연결되었는가',
  },
]

function submission(genre) {
  return {
    id: 'submission-1',
    writing: '',
    feedback: null,
    attainment: 0,
    lastSubmittedWriting: null,
    lastImprovements: [],
    rounds: [],
    activity: {
      genre,
      topic: '우리 동네에서 일하는 사람',
      targetLength: 1,
    },
  }
}

describe('requestCoaching unit orchestration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.update.mockResolvedValue({})
  })

  it('uses the interview-report pipeline and persists dynamic missions and assessments', async () => {
    mocks.findUnique.mockResolvedValue(submission('면담 보고서'))
    mocks.getRubricCoachingFeedback.mockResolvedValue({
      meaningless: false,
      assessments,
      priorMissions: [],
      strength: { text: '면담 대상을 분명히 밝혔어요.' },
      missions,
    })

    const result = await requestCoaching('submission-1', '면담 보고서 본문')

    expect(mocks.getRubricCoachingFeedback).toHaveBeenCalledOnce()
    expect(mocks.getGeminiFeedback).not.toHaveBeenCalled()
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        lastImprovements: missions,
        feedback: expect.objectContaining({
          missions,
          assessments,
        }),
      }),
    }))
    expect(result.feedback.missions).toEqual(missions)
  })

  // Routing is by unit now, not genre. The rubric pipeline used to be reachable
  // only by writing '면담 보고서' into activity.genre; any unit carrying AI
  // criteria reaches it, and the genre is only consulted when unitId is null.
  it('routes by the activity unit, whatever the genre says', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('기사문'),
      activity: { ...submission('기사문').activity, unitId: INTERVIEW_REPORT_UNIT_ID },
    })
    mocks.getRubricCoachingFeedback.mockResolvedValue({
      meaningless: false,
      assessments,
      priorMissions: [],
      strength: { text: '사실을 잘 전했어요.' },
      missions,
    })

    await requestCoaching('submission-1', '기사문 본문')

    expect(mocks.getRubricCoachingFeedback).toHaveBeenCalledOnce()
    expect(mocks.getGeminiFeedback).not.toHaveBeenCalled()
  })

  // Real activities in the database still point at 1학기 unit ids that were
  // dropped when the list moved to 2학기. An interview report among them was
  // routed by genre when it was made, and has to keep working.
  it('keeps coaching an interview report whose unit id no longer exists', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission(INTERVIEW_REPORT_GENRE),
      activity: { ...submission(INTERVIEW_REPORT_GENRE).activity, unitId: 'g6s1-unit7' },
    })
    mocks.getRubricCoachingFeedback.mockResolvedValue({
      meaningless: false,
      assessments,
      priorMissions: [],
      strength: { text: '목적이 분명해요.' },
      missions,
    })

    await requestCoaching('submission-1', '면담 보고서 본문')

    expect(mocks.getRubricCoachingFeedback).toHaveBeenCalledOnce()
    expect(mocks.getGeminiFeedback).not.toHaveBeenCalled()
  })

  it('falls back to the generic coach for a unit with no criteria', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('줄거리 요약'),
      activity: { ...submission('줄거리 요약').activity, unitId: 'g6s2-unit1' },
    })
    mocks.getGeminiFeedback.mockResolvedValue({
      meaningless: false,
      strength: '사건을 잘 골랐어요.',
      improvements: ['첫 번째', '두 번째'],
    })

    await requestCoaching('submission-1', '줄거리 본문')

    expect(mocks.getGeminiFeedback).toHaveBeenCalledOnce()
    expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
  })

  it("passes the teacher's activity instructions to both coaching paths", async () => {
    const instructions = '투닝 앱에서 만든 AI 인물과 면담했어요.'
    const withInstructions = (genre, unitId) => ({
      ...submission(genre),
      activity: { ...submission(genre).activity, unitId, instructions },
    })

    mocks.findUnique.mockResolvedValue(withInstructions('면담 보고서', 'g6s2-unit2'))
    mocks.getRubricCoachingFeedback.mockResolvedValue({
      meaningless: false, assessments, priorMissions: [], strength: { text: '좋아요.' }, missions,
    })
    await requestCoaching('submission-1', '면담 보고서 본문')
    expect(mocks.getRubricCoachingFeedback.mock.calls[0][0].instructions).toBe(instructions)

    mocks.findUnique.mockResolvedValue(withInstructions('줄거리 요약', 'g6s2-unit1'))
    mocks.getGeminiFeedback.mockResolvedValue({
      meaningless: false, strength: '좋아요.', improvements: ['첫 번째', '두 번째'],
    })
    await requestCoaching('submission-1', '줄거리 본문')
    expect(mocks.getGeminiFeedback.mock.calls[0][0].instructions).toBe(instructions)
  })

  it('preserves the last meaningful attainment through a meaningless interview round', async () => {
    const firstMissions = missions.map((mission, index) => ({ ...mission, id: `first-${index + 1}` }))
    const secondMissions = missions.map((mission, index) => ({ ...mission, id: `second-${index + 1}` }))
    const initial = {
      ...submission(INTERVIEW_REPORT_GENRE),
      feedback: { missions },
      attainment: 80,
      lastSubmittedWriting: 'previous meaningful writing',
      lastImprovements: missions,
    }
    mocks.findUnique.mockResolvedValueOnce(initial)
    mocks.getRubricCoachingFeedback
      .mockResolvedValueOnce({
        meaningless: false,
        assessments,
        priorMissions: [
          { missionId: 'mission-1', status: 'done' },
          { missionId: 'mission-2', status: 'partial' },
        ],
        strength: { text: 'A meaningful strength.' },
        missions: firstMissions,
      })
      .mockResolvedValueOnce({ meaningless: true })
      .mockResolvedValueOnce({
        meaningless: false,
        assessments,
        priorMissions: [
          { missionId: 'first-1', status: 'partial' },
          { missionId: 'first-2', status: 'not-done' },
        ],
        strength: { text: 'Another meaningful strength.' },
        missions: secondMissions,
      })

    const first = await requestCoaching('submission-1', 'first meaningful revision', ['mission-1', 'mission-2'])
    mocks.findUnique.mockResolvedValueOnce({
      ...initial,
      attainment: first.attainment,
      lastSubmittedWriting: 'first meaningful revision',
      lastImprovements: firstMissions,
      rounds: first.rounds,
    })

    const meaningless = await requestCoaching('submission-1', 'meaningless revision', ['first-1', 'first-2'])
    mocks.findUnique.mockResolvedValueOnce({
      ...initial,
      feedback: meaningless.feedback,
      attainment: meaningless.attainment,
      lastSubmittedWriting: 'first meaningful revision',
      lastImprovements: firstMissions,
      rounds: meaningless.rounds,
    })

    const resumed = await requestCoaching('submission-1', 'next meaningful revision', ['first-1', 'first-2'])

    expect(first.attainment).toBe(90)
    expect(meaningless.feedback).toEqual({ flagged: true, reason: 'nonsense' })
    expect(meaningless.attainment).toBe(90)
    expect(resumed.attainment).toBe(90)
    // 가운데 무의미한 회차는 아무것도 쓰지 않는다 — 쓰기는 앞뒤의 의미 있는
    // 두 회차뿐이다.
    expect(mocks.update.mock.calls.map(([call]) => call.data.attainment)).toEqual([90, 90])
    expect(meaningless.rounds).toEqual(first.rounds)
  })

  it('preserves attainment and skips Gemini when the rule guard flags a request', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('일기'),
      attainment: 90,
      feedback: { strength: 'previous meaningful feedback' },
      rounds: [{ writing: 'previous round' }],
    })

    const result = await requestCoaching('submission-1', 'ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ')

    expect(result).toMatchObject({
      feedback: { flagged: true, reason: 'nonsense' },
      attainment: 90,
    })
    expect(mocks.getGeminiFeedback).not.toHaveBeenCalled()
    expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
  })

  // 장난 글은 흔적을 남기지 않는다. 회차를 먹지도, 저장되지도 않는다.
  it('writes nothing at all when the rule guard flags a request', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('일기'),
      attainment: 90,
      feedback: { strength: 'previous meaningful feedback' },
      rounds: [{ writing: 'previous round' }],
    })

    const result = await requestCoaching('submission-1', 'ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ')

    expect(mocks.update).not.toHaveBeenCalled()
    expect(result.rounds).toEqual([{ writing: 'previous round' }])
  })

  // flagged 회차를 저장하면 feedback이 null이 아니게 되어 다음 요청부터
  // isFirstRound가 false가 됐다 — 한 번 장난치면 목표 글자 수 게이트가
  // 영영 풀렸다는 뜻이다. 저장하지 않으므로 게이트가 유지된다.
  it('keeps the first-round length gate armed after a flagged attempt', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('일기'),
      activity: { ...submission('일기').activity, targetLength: 400 },
    })

    const flagged = await requestCoaching('submission-1', ' '.repeat(400))
    const tooShort = await requestCoaching('submission-1', '아직 짧은 글이다.')

    expect(flagged.feedback).toEqual({ flagged: true, reason: 'nonsense' })
    expect(tooShort).toEqual({ error: '아직 목표 글자 수에 도달하지 않았어요.' })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('preserves attainment when a teacher rejects a profanity review', async () => {
    mocks.auth.mockResolvedValue({ user: { id: 'teacher-1' } })
    mocks.findUnique.mockResolvedValue({
      ...submission('일기'),
      writing: 'reviewed writing',
      attainment: 90,
      feedback: { pending: true, reason: 'profanity' },
      activity: {
        ...submission('일기').activity,
        teacherId: 'teacher-1',
      },
    })

    const result = await resolveProfanityReview('submission-1', 'reject')

    expect(result).toMatchObject({
      feedback: { flagged: true, reason: 'profanity' },
      attainment: 90,
    })
    expect(mocks.getGeminiFeedback).not.toHaveBeenCalled()
    expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ attainment: 90 }),
    }))
  })

  it('preserves attainment when a non-interview Gemini round is meaningless', async () => {
    mocks.findUnique.mockResolvedValue({
      ...submission('일기'),
      attainment: 90,
      feedback: { strength: 'previous meaningful feedback' },
    })
    mocks.getGeminiFeedback.mockResolvedValue({ meaningless: true })

    const result = await requestCoaching('submission-1', 'meaningless diary revision')

    expect(result).toMatchObject({
      feedback: { flagged: true, reason: 'nonsense' },
      attainment: 90,
    })
    expect(mocks.getGeminiFeedback).toHaveBeenCalledOnce()
    expect(mocks.update).not.toHaveBeenCalled()
    expect(result.rounds).toEqual([])
  })

  it('keeps the legacy Gemini pipeline for other genres', async () => {
    mocks.findUnique.mockResolvedValue(submission('일기'))
    mocks.getGeminiFeedback.mockResolvedValue({
      meaningless: false,
      strength: '하루의 일을 밝혔어요.',
      improvements: ['느낌을 덧붙여 보세요.', '마무리를 써 보세요.'],
      addressed: null,
    })

    await requestCoaching('submission-1', '일기 본문')

    expect(mocks.getGeminiFeedback).toHaveBeenCalledOnce()
    expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        lastImprovements: ['느낌을 덧붙여 보세요.', '마무리를 써 보세요.'],
      }),
    }))
  })

  describe("choosing last round's missions", () => {
    const revising = () => ({
      ...submission(INTERVIEW_REPORT_GENRE),
      feedback: { missions },
      attainment: 60,
      lastSubmittedWriting: '예전 글',
      lastImprovements: missions,
      rounds: [{ writing: '예전 글', missions, assessments }],
    })

    it('refuses a revision with no mission chosen, or one that was not handed out', async () => {
      mocks.findUnique.mockResolvedValue(revising())

      expect(await requestCoaching('submission-1', '고친 글', [])).toEqual({ error: '해 볼 미션을 하나 이상 골라 주세요.' })
      expect(await requestCoaching('submission-1', '고친 글', ['made-up'])).toEqual({ error: '고른 미션을 다시 확인해 주세요.' })
      expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
    })

    it('judges only the chosen missions and records the choice on the round', async () => {
      mocks.findUnique.mockResolvedValue(revising())
      mocks.getRubricCoachingFeedback.mockResolvedValue({
        meaningless: false,
        assessments,
        priorMissions: [{ missionId: 'mission-2', status: 'done' }],
        strength: { text: '좋아요.' },
        missions,
      })

      const result = await requestCoaching('submission-1', '고친 글', ['mission-2'])

      expect(mocks.getRubricCoachingFeedback.mock.calls[0][0].previousMissions).toEqual([missions[1]])
      expect(result.attainment).toBe(70)
      expect(result.rounds.at(-1).selectedMissionIds).toEqual(['mission-2'])
    })

    it('keeps the choice through a profanity review and uses it on approval', async () => {
      mocks.findUnique.mockResolvedValue(revising())
      const pending = await requestCoaching('submission-1', '나쁜말 시발 글', ['mission-1'])
      expect(pending.feedback).toEqual({ pending: true, reason: 'profanity', selectedMissionIds: ['mission-1'] })

      mocks.auth.mockResolvedValue({ user: { id: 'teacher-1' } })
      mocks.findUnique.mockResolvedValue({
        ...revising(),
        writing: '나쁜말 시발 글',
        feedback: pending.feedback,
        activity: { ...revising().activity, teacherId: 'teacher-1' },
      })
      mocks.getRubricCoachingFeedback.mockResolvedValue({
        meaningless: false, assessments, priorMissions: [], strength: { text: '좋아요.' }, missions,
      })
      await resolveProfanityReview('submission-1', 'approve')

      expect(mocks.getRubricCoachingFeedback.mock.calls[0][0].previousMissions).toEqual([missions[0]])
    })

    it('refuses more than two missions at once', async () => {
      const three = [...missions, { ...mission, id: 'mission-3' }]
      mocks.findUnique.mockResolvedValue({ ...revising(), lastImprovements: three })

      expect(await requestCoaching('submission-1', '고친 글', ['mission-1', 'mission-2', 'mission-3']))
        .toEqual({ error: '미션은 2개까지 고를 수 있어요.' })
      expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
    })

    it('refuses to re-coach writing that was not changed since the last coaching', async () => {
      mocks.findUnique.mockResolvedValue(revising())
      const unchanged = { error: '고친 곳이 없어요. 미션을 보고 글을 고친 다음 다시 코칭 받아요.' }

      expect(await requestCoaching('submission-1', '예전 글', ['mission-1'])).toEqual(unchanged)
      expect(await requestCoaching('submission-1', '  예전   글\n\n', ['mission-1'])).toEqual(unchanged)
      expect(mocks.getRubricCoachingFeedback).not.toHaveBeenCalled()
      expect(mocks.update).not.toHaveBeenCalled()
    })

    it('compares against the last real round, not a rejected one', async () => {
      // 반려된 글은 lastSubmittedWriting을 바꾸지 않는다. 반려된 글을 그대로 다시
      // 내는 것은 막지 않고(다시 선생님 확인으로 간다), 마지막 정상 글로 되돌린 것은 막는다.
      mocks.findUnique.mockResolvedValue({
        ...revising(),
        feedback: { flagged: true, reason: 'profanity' },
        writing: '나쁜말 시발 글',
        rounds: [...revising().rounds, { writing: '나쁜말 시발 글', flagged: true, flagReason: 'profanity' }],
      })

      expect((await requestCoaching('submission-1', '나쁜말 시발 글', ['mission-1'])).feedback?.pending).toBe(true)
      expect(await requestCoaching('submission-1', '예전 글', ['mission-1'])).toEqual({
        error: '고친 곳이 없어요. 미션을 보고 글을 고친 다음 다시 코칭 받아요.',
      })
    })

    it('needs no choice when last round handed out no missions', async () => {
      mocks.findUnique.mockResolvedValue({ ...revising(), lastImprovements: [] })
      mocks.getRubricCoachingFeedback.mockResolvedValue({
        meaningless: false, assessments, priorMissions: [], strength: { text: '좋아요.' }, missions: [],
      })

      const result = await requestCoaching('submission-1', '고친 글')

      expect(result.error).toBeUndefined()
      // 미션이 0개였던 회차 뒤에도 도달도는 40으로 돌아가지 않는다.
      expect(result.attainment).toBe(60)
    })
  })

  it('does not persist anything when interview mission generation fails', async () => {
    mocks.findUnique.mockResolvedValue(submission('면담 보고서'))
    mocks.getRubricCoachingFeedback.mockRejectedValue(new Error('mission stage failed'))

    await expect(requestCoaching('submission-1', '면담 보고서 본문'))
      .rejects.toThrow('mission stage failed')
    expect(mocks.update).not.toHaveBeenCalled()
  })
})

describe('activity delete permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.ADMIN_EMAILS = 'admin@x.com'
    mocks.activityFindUnique.mockResolvedValue({ id: 'act-1', teacherId: 'owner' })
  })

  it('lets the owner and an admin delete, nobody else', async () => {
    mocks.auth.mockResolvedValue({ user: { id: 'owner', email: 'o@x.com' } })
    await deleteActivity('act-1')
    mocks.auth.mockResolvedValue({ user: { id: 'other', email: 'admin@x.com' } })
    await deleteActivity('act-1')
    expect(mocks.activityDelete).toHaveBeenCalledTimes(2)

    mocks.auth.mockResolvedValue({ user: { id: 'other', email: 'o2@x.com' } })
    await expect(deleteActivity('act-1')).rejects.toThrow()
    expect(mocks.activityDelete).toHaveBeenCalledTimes(2)
  })
})

describe('requestCoaching after the activity was deleted', () => {
  it('tells the student the activity is closed instead of throwing', async () => {
    mocks.findUnique.mockResolvedValue(null)
    expect(await requestCoaching('gone', '글')).toEqual({ error: '선생님이 활동을 닫았어요.' })
  })
})

describe('joinActivity — 학생은 번호로 들어온다', () => {
  const form = (fields) => {
    const data = new FormData()
    for (const [key, value] of Object.entries(fields)) data.set(key, value)
    return data
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.activityFindUnique.mockResolvedValue({ id: 'activity-1' })
    mocks.upsert.mockResolvedValue({ id: 'submission-1' })
  })

  it.each(['', '0', '100', '3a', '-1', '김철수'])('번호가 아니면(%s) 막는다', async (value) => {
    const result = await joinActivity(null, form({ joinCode: 'abc123', studentNumber: value }))
    expect(result.error).toMatch(/번호/)
    expect(mocks.upsert).not.toHaveBeenCalled()
  })

  it('새 번호는 "N번"으로 바로 들어간다', async () => {
    mocks.findUnique.mockResolvedValue(null)
    await joinActivity(null, form({ joinCode: 'abc123', studentNumber: '07' }))
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { activityId: 'activity-1', studentName: '7번' } }),
    )
    expect(redirect).toHaveBeenCalledWith('/write/submission-1')
  })

  it('이미 글이 있는 번호는 한 번 더 묻는다', async () => {
    mocks.findUnique.mockResolvedValue({ id: 'submission-1' })
    const result = await joinActivity(null, form({ joinCode: 'abc123', studentNumber: '3' }))
    expect(result).toEqual({ confirmNumber: 3 })
    expect(mocks.upsert).not.toHaveBeenCalled()
  })

  it('확인하면 그 번호의 글로 들어간다', async () => {
    mocks.findUnique.mockResolvedValue({ id: 'submission-1' })
    await joinActivity(null, form({ joinCode: 'abc123', studentNumber: '3', confirm: '3' }))
    expect(mocks.upsert).toHaveBeenCalled()
    expect(redirect).toHaveBeenCalledWith('/write/submission-1')
  })

  it('다른 번호를 확인한 값으로는 넘어가지 못한다', async () => {
    mocks.findUnique.mockResolvedValue({ id: 'submission-2' })
    const result = await joinActivity(null, form({ joinCode: 'abc123', studentNumber: '4', confirm: '3' }))
    expect(result).toEqual({ confirmNumber: 4 })
  })
})
