/** One place where what was heard differs from the sentence; an empty side is a missing or added part. */
export interface Change<T> {
  expected: T[]
  heard: T[]
}

/** The smallest set of changes turning `expected` into `heard`, neighbouring ones together. */
export function changesBetween<T>(
  expected: T[],
  heard: T[],
  same: (a: T, b: T) => boolean = Object.is,
): Change<T>[] {
  const cost = Array.from({ length: expected.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= heard.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
        cost[i - 1][j - 1] + (same(expected[i - 1], heard[j - 1]) ? 0 : 1),
      )
    }
  }
  const changes: Change<T>[] = []
  let open: Change<T> | null = null
  let [i, j] = [expected.length, heard.length]
  while (i > 0 || j > 0) {
    const equal = i > 0 && j > 0 && same(expected[i - 1], heard[j - 1])
    if (equal && cost[i][j] === cost[i - 1][j - 1]) {
      open = null
      i--
      j--
      continue
    }
    if (!open) changes.unshift((open = { expected: [], heard: [] }))
    if (i > 0 && j > 0 && cost[i][j] === cost[i - 1][j - 1] + 1) {
      open.expected.unshift(expected[--i])
      open.heard.unshift(heard[--j])
    } else if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      open.expected.unshift(expected[--i])
    } else {
      open.heard.unshift(heard[--j])
    }
  }
  return changes
}
