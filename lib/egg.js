// 도달도 알 (2026-12-01 사용자): 100% 전에는 디노가 알 속에 있다.
// 40~59% 깨끗한 알 → 60~79% 작은 금 → 80~99% 큰 금 → 100%에 깨어남.
// 그림은 public/dino/egg-*.png (Codex로 그림). 100% 넘어 디노가 커지는 건 다음 일.

export const HATCH_AT = 100

export function getEggStage(attainment) {
  const value = attainment ?? 0
  if (value >= HATCH_AT) return 'hatched'
  if (value >= 80) return 'egg-2'
  if (value >= 60) return 'egg-1'
  return 'egg-0'
}

// 코칭 결과가 나온 뒤 전체화면에서 보여 줄 장면. null이면 장면 없이 바로 결과로.
//  hatch  — 이번에 100%를 넘어 깨어남
//  crack  — 새 금이 감
//  wobble — 도달도는 올랐지만 같은 단계 (첫 코칭 포함)
//  rest   — 안 올랐음, 알이 살짝만 흔들림
export function getEggScene(previous, next) {
  if (next == null) return null
  const before = previous ?? 0
  if (before >= HATCH_AT) return null
  if (next >= HATCH_AT) return 'hatch'
  if (next <= before) return 'rest'
  return getEggStage(next) !== getEggStage(before) ? 'crack' : 'wobble'
}

export function getEggSceneMessage(scene, next) {
  switch (scene) {
    case 'hatch':
      return '디노가 태어났어요!'
    case 'crack':
      return `알에 금이 갔어요! 도달도 ${next}%`
    case 'wobble':
      return next === 40 ? `디노 알이 생겼어요! 도달도 ${next}%` : `알이 꿈틀거려요! 도달도 ${next}%`
    case 'rest':
      return '미션을 고치면 알이 깨어나요'
    default:
      return ''
  }
}
