import type { RunResult, TraceFrame, TraceStep } from '../types/algorithm'

function phaseFromOperation(operation: string): string {
  switch (operation) {
    case 'init':
      return 'Init'
    case 'pivot':
      return 'Pivot'
    case 'range':
      return 'Range'
    case 'compare':
      return 'Compare'
    case 'swap':
      return 'Swap'
    case 'write':
      return 'Write'
    case 'found':
      return 'Found'
    case 'not_found':
      return 'NotFound'
    case 'done':
      return 'Sorted'
    case 'lock':
    default:
      return 'Partition'
  }
}

export function buildFramesFromTrace(
  inputValues: number[],
  run: RunResult,
): TraceFrame[] {
  const arr = [...inputValues]
  const sorted = new Set<number>()
  let activeRange: [number, number] | null = null
  let foundIndex: number | null = null
  let comparisons = 0
  let swaps = 0

  const steps: TraceStep[] =
    run.trace.length > 0
      ? run.trace
      : [{ sequence: 0, operation: 'done', code_ref: '', line: 1, indices: [] }]

  const frames: TraceFrame[] = []

  for (const step of steps) {
    const indices = step.indices ?? []
    if (step.operation === 'compare') {
      comparisons++
    } else if (step.operation === 'swap' && indices.length >= 2) {
      const [i, j] = indices
      if (i >= 0 && i < arr.length && j >= 0 && j < arr.length) {
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
      }
      swaps++
    } else if (step.operation === 'write' && indices.length >= 1 && step.value !== null && step.value !== undefined) {
      const idx = indices[0]
      if (idx >= 0 && idx < arr.length) {
        arr[idx] = step.value
      }
      swaps++
    } else if (step.operation === 'lock') {
      for (const idx of indices) sorted.add(idx)
    } else if (step.operation === 'range' && indices.length >= 2) {
      activeRange = [indices[0], indices[1]]
    } else if (step.operation === 'found' && indices.length >= 1) {
      foundIndex = indices[0]
      sorted.add(indices[0])
    } else if (step.operation === 'done') {
      if (run.category === 'sorting') {
        for (let i = 0; i < arr.length; i++) sorted.add(i)
      }
      activeRange = null
    }

    frames.push({
      step,
      array: [...arr],
      sortedIndices: Array.from(sorted),
      activeIndices: step.operation === 'range' ? [] : [...indices],
      rangeIndices: activeRange,
      foundIndex,
      comparisons,
      swaps,
      activeLine: step.line || 1,
      codeRef: step.code_ref || '',
      phase: phaseFromOperation(step.operation),
    })
  }

  return frames
}
