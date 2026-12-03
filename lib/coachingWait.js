// 코칭 대기 화면(components/CoachingOverlay.jsx)의 문구와 최소 대기 시간.
// 꿀팁은 모든 단원 공통 (2026-12-01 사용자: "공통 팁만").

// Gemini가 이보다 빨리 답해도 이만큼은 연출을 보여 준다 (사용자 결정 2026-12-01).
export const MIN_COACHING_WAIT_MS = 6000

export const COACHING_STEPS = [
  '디노가 글을 꼼꼼히 읽고 있어요',
  '잘 쓴 부분을 찾고 있어요',
  '더 좋아질 곳을 고르고 있어요',
  '미션을 준비하고 있어요',
]

// 대기 한 번에 꿀팁 하나만, ✗/✓ 예시와 함께 끝까지 보여 준다 (2026-12-03 사용자:
// 3.5초마다 바뀌니 너무 빠름). 예시 줄 앞의 공백은 들여쓰기 그대로 보인다.
export const WRITING_TIPS = [
  {
    id: 'outline',
    text: '개요에 쓴 낱말을 그대로 옮기지 말고, 이어지는 문장으로 풀어 써요.',
    bad: ['면담한 이유: 급식이 궁금해서'],
    good: ['매일 먹는 급식이 어떻게 만들어지는지 궁금해서 영양사 선생님을 면담했다.'],
  },
  {
    id: 'merge-lines',
    text: '한 문장마다 줄을 바꾸지 말고, 이어지는 문장은 한 문단에 모아 써요.',
    bad: ['선생님은 일곱 시에 출근하신다.', '재료가 신선한지 확인하신다.'],
    good: ['선생님은 일곱 시에 출근하신다. 가장 먼저 재료가 신선한지 확인하신다.'],
  },
  {
    id: 'split-paragraph',
    text: '생각이 바뀌면 줄을 바꿔 새 문단을 시작해요. 한 문단에는 하나의 생각만 담아요.',
    bad: ['… 재료를 하나하나 확인하신다. 면담을 하고 나서 나는 급식을 남기지 않겠다고 다짐했다.'],
    good: ['… 재료를 하나하나 확인하신다.', '  면담을 하고 나서 나는 급식을 남기지 않겠다고 다짐했다.'],
  },
  {
    id: 'indent',
    text: '새 문단을 시작할 때는 첫 칸을 한 칸 들여 써요.',
    bad: ['면담을 하고 나서 급식을 남기지 않겠다고 다짐했다.'],
    good: ['  면담을 하고 나서 급식을 남기지 않겠다고 다짐했다.'],
  },
  {
    id: 'read-aloud',
    text: '다 쓴 글을 작은 소리로 읽어 보면 어색한 곳이 잘 보여요.',
    bad: ['급식이 맛있었고 좋았고 맛있었다.'],
    good: ['급식이 맛있어서 기분이 좋았다.'],
  },
  {
    id: 'long-sentence',
    text: '문장이 너무 길면 두 문장으로 나눠 보세요.',
    bad: ['선생님은 아침 일찍 오셔서 재료를 보시고 메뉴를 정하시고 조리사님과 회의를 하신다.'],
    good: ['선생님은 아침 일찍 오셔서 재료를 보신다. 그다음 조리사님과 메뉴를 의논하신다.'],
  },
  {
    id: 'connectives',
    text: '"그리고"가 자꾸 나오면 "그래서", "하지만", "또" 같은 말로 바꿔 보세요.',
    bad: ['반찬을 많이 남겼다. 그리고 선생님이 속상해하셨다.'],
    good: ['반찬을 많이 남겼다. 그래서 선생님이 속상해하셨다.'],
  },
  {
    id: 'reader',
    text: '읽을 사람이 누구인지 떠올리며 쓰면 글이 더 잘 전해져요.',
    bad: ['그 선생님이 그거 하신다고 했다.'],
    good: ['영양사 선생님은 날마다 식단을 짜신다고 말씀하셨다.'],
  },
  {
    id: 'open-close',
    text: '처음에는 무엇을 쓸지 밝히고, 끝에는 생각이나 느낌을 정리해요.',
    bad: ['선생님은 일곱 시에 오신다. … 반찬은 여섯 가지다.'],
    good: ['우리 학교 영양사 선생님을 면담했다. …', '… 앞으로 급식을 남기지 않겠다고 다짐했다.'],
  },
  {
    id: 'spacing',
    text: '띄어쓰기가 헷갈리면 낱말과 낱말 사이를 한 번 더 살펴봐요.',
    bad: ['선생님께서급식을만드신다.'],
    good: ['선생님께서 급식을 만드신다.'],
  },
  {
    id: 'details',
    text: '"재미있었다", "좋았다" 대신 무엇이 어떻게 좋았는지 자세히 써 보세요.',
    bad: ['급식이 좋았다.'],
    good: ['바삭한 돈가스가 따뜻해서 맛있었다.'],
  },
]

// 글에서 잡히는 문제가 있으면 그 꿀팁을 먼저 보여 준다 (2026-12-03 사용자: 아이들이
// 자주 하는 실수는 "뭐뭐: " 개요식, 한 줄마다 Enter, 문단을 아예 안 나누기).
// 위에서부터 먼저 걸리는 하나. 모으라/나누라 꿀팁이 한 아이에게 같이 가지 않는다.
// 줄 맨 앞 12자 안에 쌍점: "면담한 이유: ~", "질문: ~". 문장 부호가 먼저 나오면 아님.
const OUTLINE_LINE = /^[^:：.!?]{1,12}[:：]/
const SENTENCE_END = /[.!?。]["'”’)]*(\s|$)/g
const ISSUE_TIP_IDS = ['outline', 'merge-lines', 'split-paragraph']
const NO_PARAGRAPH_MIN_LENGTH = 250

export function detectWritingIssue(writing) {
  const lines = (writing ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  if (!lines.length) return null

  if (lines.filter((line) => OUTLINE_LINE.test(line)).length >= 2) return 'outline'

  if (lines.length >= 4) {
    const oneSentenceLines = lines.filter((line) => (line.match(SENTENCE_END) ?? []).length <= 1).length
    if (oneSentenceLines / lines.length >= 0.7) return 'merge-lines'
  }

  if (lines.length === 1 && lines[0].length >= NO_PARAGRAPH_MIN_LENGTH) return 'split-paragraph'

  return null
}

// 대기 화면에 보여 줄 꿀팁 하나. 문제가 안 잡히면 문단 모으기·나누기·개요를 뺀 나머지에서 무작위.
export function pickWritingTip(writing, random = Math.random) {
  const issue = detectWritingIssue(writing)
  if (issue) return WRITING_TIPS.find((tip) => tip.id === issue)
  const pool = WRITING_TIPS.filter((tip) => !ISSUE_TIP_IDS.includes(tip.id))
  return pool[Math.floor(random() * pool.length)]
}

// 최소 대기 시간을 채운 뒤 결과를 돌려준다. 실패해도 같은 시간만큼은 기다린다.
export async function withMinimumWait(promise, ms = MIN_COACHING_WAIT_MS) {
  const [result] = await Promise.all([promise, new Promise((resolve) => setTimeout(resolve, ms))])
  return result
}
