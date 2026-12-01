// Edge-case fixtures from docs/design/02-scoring-engine.md, numbered to match that list.
import { describe, expect, it } from 'vitest'
import { CROSS_PANEL, PRODUCER, computeContest, computeResults, generateTiebreakSteps, type Aggregation, type Category, type Rounds, type ScoringInput, type TiebreakStep } from './index'

type Spec = {
  judges: number
  guests?: number // cross-panel judges G1..Gn; their values follow the panel's in each score array
  reportAs?: 'total' | 'average'
  thresholdSingleOnly?: boolean
  wholePoints?: boolean
  catOptions?: Record<string, Pick<Category, 'scoredBy' | 'guestAverage' | 'deductions'>>
  producer?: Record<string, Record<string, number>> // contestant -> component -> value, for producer-scored categories
  penalties?: [contestant: string, category: string, tier: number][]
  aggregation?: Aggregation
  thresholdPct?: number | null
  // category -> component -> max (min 0, step 0.5)
  categories: Record<string, Record<string, number>>
  // contestant -> component -> one value per judge (null = not entered)
  scores: Record<string, Record<string, (number | null)[]>>
  recusals?: [judge: number | string, contestant: string][] // a number is panel judge Jn; a string is any judge id
  steps?: (string[] | TiebreakStep)[] // plain arrays are ordinary (dropped-judge) steps
  withdrawn?: string[]
  manualWinnerId?: string
}

function build(s: Spec): ScoringInput {
  const judges = [
    ...Array.from({ length: s.judges }, (_, i) => ({ id: `J${i + 1}` })),
    ...Array.from({ length: s.guests ?? 0 }, (_, i) => ({ id: `G${i + 1}`, guest: true })),
  ]
  const judgeAt = (i: number) => judges[i]!.id
  return {
    aggregation: s.aggregation ?? 'sum',
    thresholdPct: s.thresholdPct ?? null,
    thresholdSingleOnly: s.thresholdSingleOnly,
    wholePoints: s.wholePoints,
    reportAs: s.reportAs,
    categories: Object.entries(s.categories).map(([cat, comps]) => ({
      id: cat,
      name: cat,
      components: Object.entries(comps).map(([id, max]) => ({ id, min: 0, max, step: 0.5 })),
      ...s.catOptions?.[cat],
    })),
    tiebreakSteps: (s.steps ?? []).map(x => (Array.isArray(x) ? { categoryIds: x, allJudges: false } : x)),
    judges,
    contestants: Object.keys(s.scores).map(id => ({ id, withdrawn: s.withdrawn?.includes(id) ?? false })),
    recusals: (s.recusals ?? []).map(([n, c]) => ({ judgeId: typeof n === 'number' ? `J${n}` : n, contestantId: c })),
    scores: Object.entries(s.scores).flatMap(([cid, comps]): ScoringInput['scores'] =>
      Object.entries(comps).flatMap(([componentId, vals]) =>
        vals.flatMap((value, i) => (value == null ? [] : [{ judgeId: judgeAt(i), contestantId: cid, componentId, value }])),
      ),
    ).concat(Object.entries(s.producer ?? {}).flatMap(([cid, comps]) =>
      Object.entries(comps).map(([componentId, value]) => ({ judgeId: null, contestantId: cid, componentId, value })))),
    penalties: (s.penalties ?? []).map(([contestantId, categoryId, tier]) => ({ contestantId, categoryId, tier })),
    manualWinnerId: s.manualWinnerId,
  }
}

const rankOf = (r: ReturnType<typeof computeResults>) => Object.fromEntries(r.standings.map(s => [s.contestantId, s.rank]))
const totalOf = (r: ReturnType<typeof computeResults>) => Object.fromEntries(r.standings.map(s => [s.contestantId, s.total]))

// Worked example from the design doc: 5 judges, drop high/low, J5 recused from B, 70% threshold.
const worked: Spec = {
  judges: 5,
  aggregation: 'drop_high_low',
  thresholdPct: 70,
  categories: { Speech: { Content: 10, Delivery: 10 }, Interview: { Overall: 20 }, Fantasy: { Presentation: 10 } },
  scores: {
    A: { Content: [8, 9, 8, 8, 6], Delivery: [8, 9, 7, 9, 6], Overall: [15, 16, 14, 18, 13], Presentation: [8, 8, 9, 6, 8] },
    B: { Content: [8, 9, 8, 7, null], Delivery: [9, 8, 8, 9, null], Overall: [14, 15, 13, 16, null], Presentation: [8, 8, 7, 9, null] },
    C: { Content: [7, 7, 7, 7, 7], Delivery: [7, 6, 6, 6, 7], Overall: [13, 12, 13, 12, 13], Presentation: [7, 8, 7, 8, 7] },
  },
  recusals: [[5, 'B']],
  steps: [['Speech', 'Interview'], ['Speech']],
}

describe('computeResults', () => {
  it('1. sum mode, no ties, above threshold → decided', () => {
    const r = computeResults(build({
      judges: 3, thresholdPct: 50, categories: { Speech: { Speech: 10 } },
      scores: { A: { Speech: [9, 8, 9] }, B: { Speech: [7, 7, 7] } },
    }))
    expect(r.maxPossible).toBe(30)
    expect(totalOf(r)).toEqual({ A: 26, B: 21 })
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
  })

  it('2. worked example: backfill, drop high/low, B wins at tiebreak step 2', () => {
    const r = computeResults(build(worked))
    expect(r.maxPossible).toBe(150)
    expect(r.thresholdPoints).toBe(105)
    const byId = Object.fromEntries(r.standings.map(s => [s.contestantId, s]))
    expect(byId.A!.categoryTotals).toEqual({ Speech: 48, Interview: 45, Fantasy: 24 })
    expect(byId.B!.categoryTotals).toEqual({ Speech: 49.5, Interview: 43.5, Fantasy: 24 })
    expect(byId.C!.total).toBe(100)
    expect(byId.B!.pct).toBeCloseTo(0.78)
    expect(r.standings.map(s => s.contestantId)).toEqual(['B', 'A', 'C'])
    expect(rankOf(r)).toEqual({ B: 1, A: 2, C: 3 })
    expect(byId.B!.tiebreakPath).toEqual([{ step: 1, value: 93 }, { step: 2, value: 49.5 }])
    expect(byId.C!.tiebreakPath).toBeUndefined()
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
    // B's Speech subtotals are J1 17, J2 17, J3 16, J4 16, J5 16.5 (backfilled): one 16 and one 17 are dropped.
    expect(byId.B!.breakdown.Speech).toEqual([
      { judgeId: 'J1', subtotal: 17, dropped: false, backfilled: false },
      { judgeId: 'J2', subtotal: 17, dropped: true, backfilled: false },
      { judgeId: 'J3', subtotal: 16, dropped: true, backfilled: false },
      { judgeId: 'J4', subtotal: 16, dropped: false, backfilled: false },
      { judgeId: 'J5', subtotal: 16.5, dropped: false, backfilled: true },
    ])
  })

  it('3. leader below threshold → no_title', () => {
    const r = computeResults(build({ ...worked, thresholdPct: 80 }))
    expect(r.thresholdPoints).toBe(120)
    expect(r.winner).toEqual({ kind: 'no_title', reason: 'below_threshold' })
    expect(rankOf(r).B).toBe(1)
  })

  it('4. null threshold never yields no_title', () => {
    const r = computeResults(build({
      judges: 1, categories: { S: { S: 10 } }, scores: { A: { S: [1] } },
    }))
    expect(r.thresholdPoints).toBeNull()
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
  })

  it('5. tie surviving every step → tie_unresolved; manual winner decides it', () => {
    const spec: Spec = {
      judges: 1, categories: { X: { X: 10 }, Y: { Y: 10 } }, steps: [['X']],
      scores: { A: { X: [5], Y: [5] }, B: { X: [5], Y: [5] } },
    }
    expect(computeResults(build(spec)).winner).toEqual({ kind: 'tie_unresolved', contestantIds: ['A', 'B'] })
    expect(computeResults(build({ ...spec, manualWinnerId: 'B' })).winner)
      .toEqual({ kind: 'decided', contestantId: 'B', manual: true })
    // A manual pick outside the tied group is ignored.
    const other = computeResults(build({ ...spec, scores: { ...spec.scores, C: { X: [1], Y: [1] } }, manualWinnerId: 'C' }))
    expect(other.winner.kind).toBe('tie_unresolved')
  })

  it('6. tie for 2nd only → shared rank, winner decided', () => {
    const r = computeResults(build({
      judges: 1, categories: { S: { S: 10 } },
      scores: { A: { S: [9] }, B: { S: [7] }, C: { S: [7] }, D: { S: [5] } },
    }))
    expect(rankOf(r)).toEqual({ A: 1, B: 2, C: 2, D: 4 })
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
  })

  it('7. drop mode with 4 judges → warning, falls back to sum', () => {
    const r = computeResults(build({
      judges: 4, aggregation: 'drop_high_low', categories: { S: { S: 10 } },
      scores: { A: { S: [1, 2, 3, 10] } },
    }))
    expect(r.warnings).toHaveLength(1)
    expect(r.maxPossible).toBe(40)
    expect(totalOf(r).A).toBe(16)
  })

  it('8. duplicate high values → only one is dropped', () => {
    const r = computeResults(build({
      judges: 5, aggregation: 'drop_high_low', categories: { S: { S: 10 } },
      scores: { A: { S: [9, 9, 9, 5, 4] } },
    }))
    expect(totalOf(r).A).toBe(23) // drop one 9 and the 4 → 9 + 9 + 5
  })

  it('9. recused judge with no other scores yet → stays missing, incomplete', () => {
    const r = computeResults(build({
      judges: 2, categories: { S: { S: 10 } }, recusals: [[2, 'A']],
      scores: { A: { S: [null, null] } },
    }))
    expect(r.standings[0]!.completeness).toBe(0)
    expect(r.standings[0]!.breakdown.S!.map(b => b.subtotal)).toEqual([null, null])
    expect(r.winner).toEqual({ kind: 'incomplete', projectedId: 'A' })
  })

  it('10. missing unrecused score → incomplete; projection uses % of entered points', () => {
    const r = computeResults(build({
      judges: 3, categories: { S: { S: 10 } },
      scores: { A: { S: [10, 10, null] }, B: { S: [9, 9, 9] } },
    }))
    // A has 20 of 20 possible so far (100%), B has 27 of 30 (90%).
    expect(r.winner).toEqual({ kind: 'incomplete', projectedId: 'A' })
    const a = r.standings.find(s => s.contestantId === 'A')!
    expect(a.completeness).toBeCloseTo(2 / 3)
    expect(a.pct).toBe(1)
  })

  it('10b. while others are incomplete, fully scored contestants still use tiebreaks for the projection', () => {
    const spec = { ...worked, scores: { ...worked.scores, C: { ...worked.scores.C, Overall: [13, 12, null, 12, 13] } } }
    const r = computeResults(build(spec))
    expect(r.winner).toEqual({ kind: 'incomplete', projectedId: 'B' })
    expect(r.standings.slice(0, 2).map(s => [s.contestantId, s.rank])).toEqual([['B', 1], ['A', 2]])
  })

  it('11. repeating backfill mean is rounded half-up to 0.01', () => {
    // Others score 8, 8, 8.5 → 24.5/3 = 8.1666… → 8.17 (rounds up, not truncated)
    const r = computeResults(build({
      judges: 4, categories: { S: { S: 10 } }, recusals: [[4, 'A']],
      scores: { A: { S: [8, 8, 8.5, null] } },
    }))
    expect(totalOf(r).A).toBe(32.67)
    // 0.5 steps averaged over 2 → exactly x.25 / x.75, and x.xx5 rounds up
    const half = computeResults(build({
      judges: 3, categories: { S: { S: 10 } }, recusals: [[3, 'A']],
      scores: { A: { S: [8, 8.5, null] } },
    }))
    expect(totalOf(half).A).toBe(24.75)
  })

  it('12. withdrawn contestant is excluded', () => {
    const r = computeResults(build({
      judges: 1, categories: { S: { S: 10 } }, withdrawn: ['A'],
      scores: { A: { S: [10] }, B: { S: [5] } },
    }))
    expect(r.standings.map(s => s.contestantId)).toEqual(['B'])
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
  })

  it('13. three-way tie split across two steps', () => {
    const r = computeResults(build({
      judges: 1, categories: { X: { X: 10 }, Y: { Y: 10 }, Z: { Z: 10 } },
      steps: [['X', 'Y'], ['X']],
      scores: {
        A: { X: [4], Y: [4], Z: [7] }, // step 1: 8 → last
        B: { X: [6], Y: [3], Z: [6] }, // step 1: 9, step 2: 6 → first
        C: { X: [5], Y: [4], Z: [6] }, // step 1: 9, step 2: 5 → second
      },
    }))
    expect(r.standings.map(s => [s.contestantId, s.rank])).toEqual([['B', 1], ['C', 2], ['A', 3]])
    expect(r.standings.find(s => s.contestantId === 'A')!.tiebreakPath).toEqual([{ step: 1, value: 8 }])
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
  })

  it('14. zero contestants or zero judges → empty/incomplete, no crash', () => {
    const none = computeResults(build({ judges: 3, categories: { S: { S: 10 } }, scores: {} }))
    expect(none.standings).toEqual([])
    expect(none.winner).toEqual({ kind: 'incomplete', projectedId: null })
    const noJudges = computeResults(build({ judges: 0, categories: { S: { S: 10 } }, scores: { A: { S: [] } } }))
    expect(noJudges.maxPossible).toBe(0)
    expect(noJudges.winner.kind).toBe('incomplete')
  })
})

describe('drop high & low by judge total (IML finals)', () => {
  // Judge totals: J1 11, J2 11, J3 10, J4 10, J5 10 → drop J3 (first lowest) and J2 (last highest).
  const spec: Spec = {
    judges: 5, aggregation: 'drop_high_low_total', categories: { X: { X: 10 }, Y: { Y: 10 } },
    scores: { A: { X: [10, 1, 5, 5, 5], Y: [1, 10, 5, 5, 5] } },
  }

  it('drops the same two judges from every category', () => {
    const r = computeResults(build(spec))
    expect(r.maxPossible).toBe(60)
    expect(r.standings[0]!.categoryTotals).toEqual({ X: 20, Y: 11 })
    expect(r.standings[0]!.breakdown.X!.map(b => b.dropped)).toEqual([false, true, true, false, false])
    expect(r.standings[0]!.breakdown.Y!.map(b => b.dropped)).toEqual([false, true, true, false, false])
  })

  it('differs from dropping per category', () => {
    expect(computeResults(build({ ...spec, aggregation: 'drop_high_low' })).standings[0]!.total).toBe(30)
    expect(computeResults(build(spec)).standings[0]!.total).toBe(31)
  })

  it('needs 5 judges like the per-category drop', () => {
    const r = computeResults(build({ ...spec, judges: 4, scores: { A: { X: [1, 2, 3, 4], Y: [1, 2, 3, 4] } } }))
    expect(r.warnings).toHaveLength(1)
    expect(r.standings[0]!.total).toBe(20)
  })
})

describe('tiebreak step counting every judge', () => {
  // Dropped totals tie at 15; with the high and low added back, A has 23 and B 21.
  const spec: Spec = {
    judges: 5, aggregation: 'drop_high_low', categories: { S: { S: 10 } },
    scores: { A: { S: [10, 5, 5, 5, 3] }, B: { S: [6, 5, 5, 5, 0] } },
  }

  it('breaks the tie using all judges', () => {
    const r = computeResults(build({ ...spec, steps: [{ categoryIds: ['S'], allJudges: true }] }))
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
    expect(r.standings[0]!.tiebreakPath).toEqual([{ step: 1, value: 28 }])
  })

  it('an ordinary step on the same category stays tied', () => {
    const r = computeResults(build({ ...spec, steps: [['S']] }))
    expect(r.winner.kind).toBe('tie_unresolved')
  })
})

describe('computeContest: prelims and finals', () => {
  // Prelim P and final F, 5 judges, sum. Prelim totals: A 40, B 35, C 35, D 10. Finals: top 2.
  const spec: Spec = {
    judges: 5, categories: { P: { P: 10 }, F: { F: 10 } },
    scores: {
      A: { P: [8, 8, 8, 8, 8], F: [1, 1, 1, 1, 1] },
      B: { P: [7, 7, 7, 7, 7], F: [9, 9, 9, 9, 9] },
      C: { P: [7, 7, 7, 7, 7], F: [null, null, null, null, null] },
      D: { P: [2, 2, 2, 2, 2], F: [null, null, null, null, null] },
    },
  }
  const rounds = (over: Partial<Rounds>): Rounds => ({
    prelimCategoryIds: ['P'], prelimAggregation: 'sum', finalistCount: 2, carryPrelim: false, finalistIds: null, ...over,
  })

  it('ranks prelims on prelim categories only and flags a tie at the cut line', () => {
    const r = computeContest(build(spec), rounds({}))
    expect(r.prelim!.maxPossible).toBe(50)
    expect(r.prelim!.cut).toEqual({ complete: true, certain: ['A'], tied: ['B', 'C'], slots: 1, proposed: null })
    expect(r.final).toBeNull()
  })

  it("the producer's pick resolves the tie at the line", () => {
    const r = computeContest(build(spec), rounds({ manualFinalistIds: ['B'] }))
    expect(r.prelim!.cut.proposed).toEqual(['A', 'B'])
  })

  it('a tiebreak step settles the cut (prelims drop high/low; step adds them back)', () => {
    // Dropped: B 21, C 21. Every judge: B 35, C 32, so B takes the last finalist spot.
    const tb = { ...spec, scores: { ...spec.scores, C: { ...spec.scores.C, P: [10, 7, 7, 7, 1] } }, steps: [{ categoryIds: ['P', 'F'], allJudges: true }] }
    const cut = computeContest(build(tb), rounds({ prelimAggregation: 'drop_high_low' })).prelim!.cut
    expect(cut).toEqual({ complete: true, certain: ['A', 'B'], tied: [], slots: 0, proposed: ['A', 'B'] })
  })

  it('finals without carry-over (IML) score only final categories, finalists only', () => {
    const r = computeContest(build(spec), rounds({ finalistIds: ['A', 'B'] }))
    expect(r.final!.standings.map(s => [s.contestantId, s.total])).toEqual([['B', 45], ['A', 5]])
    expect(r.final!.maxPossible).toBe(50)
    expect(r.final!.winner).toEqual({ kind: 'decided', contestantId: 'B' })
  })

  it('finals with carry-over (IMBB) add prelim and final categories', () => {
    const r = computeContest(build(spec), rounds({ finalistIds: ['A', 'B'], carryPrelim: true }))
    expect(r.final!.standings.map(s => [s.contestantId, s.total])).toEqual([['B', 80], ['A', 45]])
    expect(r.final!.maxPossible).toBe(100)
  })

  it('cut is not proposed while prelim scores are missing', () => {
    const r = computeContest(build({ ...spec, scores: { ...spec.scores, D: { P: [2, 2, 2, 2, null], F: [null, null, null, null, null] } } }), rounds({}))
    expect(r.prelim!.cut).toMatchObject({ complete: false, proposed: null })
  })

  it('while finals are incomplete, fully scored categories already drop high and low', () => {
    const drop: Spec = {
      judges: 5, aggregation: 'drop_high_low', categories: { P: { P: 10 }, F: { F: 10 } },
      scores: { A: { P: [10, 8, 8, 8, 2], F: [5, null, null, null, null] } },
    }
    const s = computeResults(build(drop)).standings[0]!
    expect(s.categoryTotals).toEqual({ P: 24, F: 5 }) // P drops 10 and 2; F is partial so nothing drops
    expect(s.pct).toBeCloseTo(29 / 40) // P: 3 counted judges × 10, F: one entered cell × 10
  })

  it('without rounds it is a single contest', () => {
    const r = computeContest(build({ judges: 1, categories: { S: { S: 10 } }, scores: { A: { S: [5] } } }), null)
    expect(r.prelim).toBeNull()
    expect(r.final!.winner).toEqual({ kind: 'decided', contestantId: 'A' })
  })
})

describe('reporting as the per-judge average', () => {
  it('divides each category by its counted judges; ranking and winner are unchanged', () => {
    const r = computeResults(build({ ...worked, reportAs: 'average' }))
    expect(r.maxPossible).toBe(50)
    expect(r.thresholdPoints).toBe(35)
    const b = r.standings.find(s => s.contestantId === 'B')!
    expect(b.total).toBe(39)
    expect(b.categoryTotals).toEqual({ Speech: 16.5, Interview: 14.5, Fantasy: 8 })
    expect(b.tiebreakPath).toEqual([{ step: 1, value: 31 }, { step: 2, value: 16.5 }])
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
  })
})

describe('cross-panel judges', () => {
  // I: panel 8,8,8,8,8 plus the guests' average (6 and 9 → 7.5) as a 6th value; S: panel only (guest scores ignored).
  const spec: Spec = {
    judges: 5, guests: 2, aggregation: 'drop_high_low', categories: { I: { I: 10 }, S: { S: 10 } },
    catOptions: { I: { guestAverage: true } },
    scores: { A: { I: [8, 8, 8, 8, 8, 6, 9], S: [5, 6, 7, 8, 9, 1, 1] } },
  }

  it('their average joins the category as one more judge before dropping high and low', () => {
    const r = computeResults(build(spec))
    const a = r.standings[0]!
    expect(a.categoryTotals).toEqual({ I: 32, S: 21 }) // I drops 7.5 and one 8; S drops 5 and 9
    expect(r.maxPossible).toBe(70) // I: 4 counted x 10, S: 3 counted x 10
    expect(a.breakdown.I!.at(-1)).toEqual({ judgeId: CROSS_PANEL, subtotal: 7.5, dropped: true, backfilled: false })
    expect(a.breakdown.S).toHaveLength(5)
  })

  it('averages use each category\'s own judge count', () => {
    const r = computeResults(build({ ...spec, reportAs: 'average' }))
    expect(r.standings[0]!.categoryTotals).toEqual({ I: 8, S: 7 })
    expect(r.maxPossible).toBe(20)
  })

  it('the contestant is incomplete until every cross-panel judge has scored', () => {
    const r = computeResults(build({ ...spec, scores: { A: { I: [8, 8, 8, 8, 8, 6, null], S: [5, 6, 7, 8, 9] } } }))
    expect(r.winner.kind).toBe('incomplete')
    expect(r.standings[0]!.breakdown.I!.at(-1)!.subtotal).toBeNull()
  })
})

describe('cross-panel categories (scored only by the cross-panel judges)', () => {
  // IMsBB 2024: the five IMsL judges score a separate interview; their high and low drop and the other three count.
  const _ = null
  const spec: Spec = {
    judges: 5, guests: 5, aggregation: 'drop_high_low', categories: { S: { S: 10 }, X: { X: 100 } },
    catOptions: { X: { scoredBy: 'cross_panel' } },
    scores: { A: { S: [5, 6, 7, 8, 9], X: [_, _, _, _, _, 45, 30, 59, 75, 50] } },
  }

  it('drop their own high and low, apart from the panel', () => {
    const r = computeResults(build(spec))
    const a = r.standings[0]!
    expect(a.categoryTotals).toEqual({ S: 21, X: 154 })
    expect(r.maxPossible).toBe(330) // S: 3 x 10, X: 3 x 100
    expect(a.breakdown.X!.map(b => [b.judgeId, b.dropped])).toEqual([['G1', false], ['G2', true], ['G3', false], ['G4', true], ['G5', false]])
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
  })

  it('report as the average of the counted cross-panel judges', () => {
    const r = computeResults(build({ ...spec, scores: { A: { S: [5, 6, 7, 8, 9], X: [_, _, _, _, _, 40, 30, 50, 75, 60] } }, reportAs: 'average' }))
    expect(r.standings[0]!.categoryTotals).toEqual({ S: 7, X: 50 })
    expect(r.maxPossible).toBe(110)
  })

  it('a recused cross-panel judge is backfilled from the other cross-panel judges', () => {
    const r = computeResults(build({ ...spec, recusals: [['G5', 'A']], scores: { A: { S: [5, 6, 7, 8, 9], X: [_, _, _, _, _, 40, 30, 60, 70] } } }))
    const x = r.standings[0]!.breakdown.X!
    expect(x.at(-1)).toEqual({ judgeId: 'G5', subtotal: 50, dropped: false, backfilled: true })
    expect(r.standings[0]!.categoryTotals.X).toBe(150) // drops 30 and 70
  })

  it('with fewer than 5 cross-panel judges every score counts', () => {
    const r = computeResults(build({ ...spec, guests: 3, scores: { A: { S: [5, 6, 7, 8, 9], X: [_, _, _, _, _, 40, 30, 50] } } }))
    expect(r.standings[0]!.categoryTotals.X).toBe(120)
    expect(r.maxPossible).toBe(330)
    expect(r.warnings[0]).toMatch(/at least 5 cross-panel judges/)
  })

  it('the contestant is incomplete until every cross-panel judge has scored', () => {
    const r = computeResults(build({ ...spec, scores: { A: { S: [5, 6, 7, 8, 9], X: [_, _, _, _, _, 40, 30, 50, 75] } } }))
    expect(r.winner.kind).toBe('incomplete')
    expect(r.standings[0]!.completeness).toBeCloseTo(9 / 10)
  })
})

describe('producer-entered scores (community vote)', () => {
  const spec: Spec = {
    judges: 5, aggregation: 'drop_high_low', categories: { S: { S: 10 }, V: { Vote: 5 } },
    catOptions: { V: { scoredBy: 'producer' } },
    scores: { A: { S: [5, 6, 7, 8, 9] } }, producer: { A: { Vote: 3 } },
  }

  it('count once on the sum scale', () => {
    const r = computeResults(build(spec))
    expect(r.standings[0]!.categoryTotals).toEqual({ S: 21, V: 3 })
    expect(r.maxPossible).toBe(35)
    expect(r.standings[0]!.breakdown.V).toEqual([{ judgeId: PRODUCER, subtotal: 3, dropped: false, backfilled: false }])
  })

  it('count once on the average scale', () => {
    const r = computeResults(build({ ...spec, reportAs: 'average' }))
    expect(r.standings[0]!.categoryTotals).toEqual({ S: 7, V: 3 })
    expect(r.maxPossible).toBe(15)
  })

  it('a missing vote leaves the contestant incomplete', () => {
    expect(computeResults(build({ ...spec, producer: {} })).winner.kind).toBe('incomplete')
  })
})

describe('deductions', () => {
  const spec: Spec = {
    judges: 5, aggregation: 'drop_high_low', reportAs: 'average', categories: { Speech: { Speech: 100 } },
    catOptions: { Speech: { deductions: [{ label: '16–60 s over', points: 5 }, { label: '61 s+ over', points: 10 }, { label: 'Over time', percent: 10 }] } },
    scores: { A: { Speech: [70, 80, 80, 80, 90] }, B: { Speech: [78, 78, 78, 78, 78] } },
  }

  it('points come off the reported (average) composite, per occurrence', () => {
    const r = computeResults(build({ ...spec, penalties: [['A', 'Speech', 0], ['A', 'Speech', 1]] }))
    const a = r.standings.find(s => s.contestantId === 'A')!
    expect(a.categoryTotals.Speech).toBe(65) // 80 - 5 - 10
    expect(a.deductions).toEqual([{ categoryId: 'Speech', label: '16–60 s over', amount: 5 }, { categoryId: 'Speech', label: '61 s+ over', amount: 10 }])
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
  })

  it('points on the sum scale come off the sum', () => {
    const r = computeResults(build({ ...spec, reportAs: 'total', penalties: [['A', 'Speech', 0]] }))
    expect(r.standings.find(s => s.contestantId === 'A')!.categoryTotals.Speech).toBe(235) // 240 - 5
  })

  it('percent comes off the aggregated category', () => {
    const r = computeResults(build({ ...spec, penalties: [['A', 'Speech', 2]] }))
    expect(r.standings.find(s => s.contestantId === 'A')!.categoryTotals.Speech).toBe(72)
  })
})

describe('minimum only for a single contestant', () => {
  const spec: Spec = {
    judges: 1, thresholdPct: 80, thresholdSingleOnly: true, categories: { S: { S: 10 } },
    scores: { A: { S: [5] }, B: { S: [4] } },
  }
  it('is ignored when several compete', () => {
    const r = computeResults(build(spec))
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'A' })
    expect(r.thresholdPoints).toBeNull()
  })
  it('applies to a lone contestant', () => {
    expect(computeResults(build({ ...spec, scores: { A: { S: [5] } } })).winner).toEqual({ kind: 'no_title', reason: 'below_threshold' })
  })
})

describe('generateTiebreakSteps', () => {
  it('drops categories in rank order down to one', () => {
    expect(generateTiebreakSteps([
      { id: 'Speech', dropRank: 3 }, { id: 'Interview', dropRank: 2 }, { id: 'Fantasy', dropRank: 1 },
    ])).toEqual([['Speech', 'Interview'], ['Speech']])
  })

  it('never drops unranked categories', () => {
    expect(generateTiebreakSteps([
      { id: 'A', dropRank: null }, { id: 'B', dropRank: 1 }, { id: 'C', dropRank: 2 },
    ])).toEqual([['A', 'C'], ['A']])
    expect(generateTiebreakSteps([{ id: 'A', dropRank: 1 }])).toEqual([])
  })
})

// A real contest: IMsBB 2024's judge responses (names replaced by letters). Each IMsBB component is its own category, so
// the olympic drop is per component as on the original sheet; the five IMsL judges score a cross-panel interview; the
// community vote is producer-entered; going over 90 seconds takes 10% off the olympic Speech score.
// Expected values were computed independently from the raw responses. B and D match the original spreadsheet exactly.
// A and C don't, because the spreadsheet had three errors:
//  - A and C: an IMsL judge's interview score was submitted twice and the pivot summed it (A 59 -> 118, C 43 -> 86),
//    worth +16 (A) and +12 (C). Here a judge has one score per component.
//  - A: the recused judge's slot was typed in by hand, with 67 for Public Image (mean 68.5) and 40 for Stand Time (40.5).
//    Here it is the exact mean of the other judges.
//  - C: the overage formula read Pop Question's olympic score (67) instead of Speech (187), deducting 7 instead of 18.7.
// The title and placings don't change: D wins with 87.73%, the only contestant over 80%.
describe('IMsBB 2024 (real responses)', () => {
  const _ = null
  const imsbb2024: Spec = {
    judges: 5, guests: 5, aggregation: 'drop_high_low', thresholdPct: 80,
    categories: {
      Interview: { P: 100 }, Pop: { Q: 25 }, Image: { I: 100 }, Speech: { S: 100 }, Teaching: { T: 75 },
      StandTime: { ST: 50 }, TechBoot: { TB: 50 }, CrossInterview: { X: 100 }, Vote: { V: 50 },
    },
    catOptions: {
      Speech: { deductions: [{ label: 'Over 90 seconds', percent: 10 }] },
      CrossInterview: { scoredBy: 'cross_panel' },
      Vote: { scoredBy: 'producer' },
    },
    recusals: [[2, 'A']],
    scores: {
      A: {
        P: [60, _, 48, 65, 70], Q: [15, _, 22, 23, 20], I: [72, _, 57, 70, 75], S: [77, _, 60, 80, 75],
        T: [71, _, 55, 65, 60], ST: [35, _, 42, 45, 40], TB: [12, _, 25, 30, 25], X: [_, _, _, _, _, 45, 30, 59, 75, 50],
      },
      B: {
        P: [88, 75, 65, 80, 87], Q: [21, 15, 18, 18, 24], I: [90, 80, 76, 85, 92], S: [74, 50, 65, 80, 82],
        T: [60, 60, 50, 70, 75], ST: [41, 35, 43, 42, 48], TB: [35, 37, 33, 35, 40], X: [_, _, _, _, _, 70, 75, 86, 94, 80],
      },
      C: {
        P: [53, 45, 18, 50, 79], Q: [23, 15, 20, 24, 25], I: [27, 32, 12, 60, 85], S: [67, 32, 50, 70, 80],
        T: [67, 60, 65, 70, 65], ST: [40, 35, 43, 44, 42], TB: [22, 30, 35, 35, 30], X: [_, _, _, _, _, 55, 50, 43, 20, 45],
      },
      D: {
        P: [96, 90, 90, 95, 90], Q: [21, 20, 18, 24, 25], I: [93, 80, 70, 90, 97], S: [83, 95, 85, 90, 95],
        T: [73, 68, 55, 75, 74], ST: [41, 35, 41, 45, 48], TB: [42, 42, 46, 45, 45], X: [_, _, _, _, _, 85, 95, 87, 95, 95],
      },
    },
    producer: { A: { V: 6 }, B: { V: 0 }, C: { V: 18 }, D: { V: 26 } },
    penalties: [['C', 'Speech', 0], ['D', 'Speech', 0]],
  }

  it('reproduces the results, corrected', () => {
    const r = computeResults(build(imsbb2024))
    expect(r.maxPossible).toBe(1850) // 3 IMsBB judges x 500 + 3 IMsL judges x 100 + 50 vote
    expect(totalOf(r)).toEqual({ A: 1226.5, B: 1437, C: 1075.3, D: 1623 })
    expect(rankOf(r)).toEqual({ D: 1, B: 2, A: 3, C: 4 })
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'D' })
    expect(r.warnings).toEqual([])
  })

  it('per-category totals for the contestants the spreadsheet got wrong', () => {
    const r = computeResults(build(imsbb2024))
    const cats = (id: string) => r.standings.find(s => s.contestantId === id)!.categoryTotals
    expect(cats('A')).toEqual({ Interview: 185.75, Pop: 62, Image: 210.5, Speech: 225, Teaching: 187.75, StandTime: 122.5, TechBoot: 73, CrossInterview: 154, Vote: 6 })
    expect(cats('C').CrossInterview).toBe(138)
    expect(cats('C').Speech).toBe(168.3) // 187 - 10%
  })

  it('whole-point rounding: the recused slot and the deduction round half up, as the spreadsheet intended', () => {
    const r = computeResults(build({ ...imsbb2024, wholePoints: true }))
    const a = r.standings.find(s => s.contestantId === 'A')!
    // J2's slot: 60.75 -> 61, 68.5 -> 69, 62.75 -> 63, 40.5 -> 41 (the spreadsheet typed 67 and 40)
    expect(a.breakdown.Image!.find(b => b.judgeId === 'J2')).toEqual({ judgeId: 'J2', subtotal: 69, dropped: false, backfilled: true })
    expect(a.categoryTotals).toMatchObject({ Interview: 186, Image: 211, Teaching: 188, StandTime: 123 })
    expect(r.standings.find(s => s.contestantId === 'C')!.deductions).toEqual([{ categoryId: 'Speech', label: 'Over 90 seconds', amount: 19 }]) // 18.7
    expect(totalOf(r)).toEqual({ A: 1228, B: 1437, C: 1075, D: 1623 })
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'D' })
  })
})

// IMsL 2024, the same weekend with the roles swapped: the IMsL panel scores seven components and the five IMsBB judges
// score a cross-panel interview. A matches the original spreadsheet exactly. B is 1627, not 1628, because:
//  - the cross-panel high was =MAX(B36:B38), three of the five judges, so 92 was dropped instead of 93 (+1);
//  - the recused judge's slot was typed in rounded to whole points (94.75 -> 95, ...), here it's the exact mean (-0.5);
//  - the overage deduction was rounded, 25.5 -> 26 (+0.5 the other way).
// The winner doesn't change: B with 87.95%.
describe('IMsL 2024 (real responses)', () => {
  const _ = null
  const imsl2024: Spec = {
    judges: 5, guests: 5, aggregation: 'drop_high_low', thresholdPct: 80,
    categories: {
      Interview: { P: 100 }, Pop: { Q: 25 }, Image: { I: 100 }, Speech: { S: 100 }, Teaching: { T: 75 },
      Demo: { D: 50 }, Fantasy: { F: 50 }, CrossInterview: { X: 100 }, Vote: { V: 50 },
    },
    catOptions: {
      Speech: { deductions: [{ label: 'Over 90 seconds', percent: 10 }] },
      CrossInterview: { scoredBy: 'cross_panel' },
      Vote: { scoredBy: 'producer' },
    },
    recusals: [[1, 'B']],
    scores: {
      A: {
        P: [20, 40, 60, 70, 70], Q: [20, 25, 20, 22, 23], I: [50, 30, 30, 75, 65], S: [35, 50, 60, 45, 55],
        T: [60, 25, 45, 30, 65], D: [24, 20, 26, 30, 25], F: [30, 35, 30, 40, 37], X: [_, _, _, _, _, 55, 60, 35, 70, 80],
      },
      B: {
        P: [_, 100, 89, 95, 95], Q: [_, 25, 22, 25, 24], I: [_, 90, 95, 90, 80], S: [_, 80, 85, 90, 85],
        T: [_, 65, 45, 70, 67], D: [_, 50, 45, 49, 45], F: [_, 45, 45, 48, 46], X: [_, _, _, _, _, 93, 85, 80, 90, 92],
      },
    },
    producer: { A: { V: 18 }, B: { V: 32 } },
    penalties: [['B', 'Speech', 0]],
  }

  it('reproduces the results, corrected', () => {
    const r = computeResults(build(imsl2024))
    expect(r.maxPossible).toBe(1850)
    expect(totalOf(r)).toEqual({ A: 1045, B: 1627 })
    expect(r.standings.find(s => s.contestantId === 'B')!.categoryTotals.CrossInterview).toBe(267)
    expect(r.winner).toEqual({ kind: 'decided', contestantId: 'B' })
    expect(r.warnings).toEqual([])
  })

  it('whole-point rounding matches the spreadsheet apart from its MAX range error', () => {
    const r = computeResults(build({ ...imsl2024, wholePoints: true }))
    const b = r.standings.find(s => s.contestantId === 'B')!
    const panel = ['Interview', 'Pop', 'Image', 'Speech', 'Teaching', 'Demo', 'Fantasy'].map(c => b.categoryTotals[c]!)
    expect(panel.reduce((x, y) => x + y) + 26).toBe(1354) // the spreadsheet's IMsL score, before the deduction
    expect(b.deductions).toEqual([{ categoryId: 'Speech', label: 'Over 90 seconds', amount: 26 }]) // 25.5
    expect(b.total).toBe(1627) // the spreadsheet's 1628 less the +1 from its MAX range
  })
})
