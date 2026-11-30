import { describe, expect, it } from 'vitest'
import { getEggScene, getEggStage } from './egg.js'

describe('도달도 알', () => {
  it.each([
    [null, 'egg-0'], [40, 'egg-0'], [59, 'egg-0'], [60, 'egg-1'], [79, 'egg-1'],
    [80, 'egg-2'], [99, 'egg-2'], [100, 'hatched'], [130, 'hatched'],
  ])('%s%% → %s', (value, stage) => {
    expect(getEggStage(value)).toBe(stage)
  })

  it.each([
    [null, 40, 'wobble'],   // 첫 코칭: 알이 생김
    [40, 50, 'wobble'],
    [50, 60, 'crack'],
    [70, 80, 'crack'],
    [90, 100, 'hatch'],
    [80, 110, 'hatch'],
    [60, 60, 'rest'],
    [60, 50, 'rest'],
    [100, 110, null],       // 이미 깨어났으면 장면 없음
    [50, null, null],
  ])('%s → %s = %s', (before, after, scene) => {
    expect(getEggScene(before, after)).toBe(scene)
  })
})
