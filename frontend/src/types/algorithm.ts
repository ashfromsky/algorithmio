import type { components } from '../api/schema'

export type TraceStep = components['schemas']['TraceStep']
export type RunResult = components['schemas']['RunResult']
export type BenchmarkPoint = components['schemas']['BenchmarkPoint']
export type CompareResponse = components['schemas']['CompareResponse']

export type ActiveView = 'trace' | 'benchmark'
export type Locale = 'uk' | 'en'
export type Distribution = 'random' | 'reversed' | 'nearly-sorted'
export type PlaybackSpeed = 0.5 | 1 | 2 | 4
export type ScaleMode = 'linear' | 'log'

export interface AuthUser {
  name: string
  handle: string
  initials: string
}

export interface TraceFrame {
  step: TraceStep
  array: number[]
  sortedIndices: number[]
  activeIndices: number[]
  comparisons: number
  swaps: number
  activeLine: number
  phase: string
}

export interface AlgorithmRun {
  id: 'quicksort' | 'bubble_sort'
  title: string
  filename: string
  language: 'go' | 'python'
  complexity: string
  result: RunResult
  frames: TraceFrame[]
  code: string[]
}
