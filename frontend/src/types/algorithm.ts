export type LanguageId = 'python' | 'javascript' | 'go' | 'rust' | 'cpp' | 'java'
export type AlgorithmCategory = 'sorting' | 'searching'
export type ActiveView = 'trace' | 'benchmark'
export type Locale = 'uk' | 'en'
export type Distribution = 'random' | 'reversed' | 'nearly-sorted' | 'sorted'
export type SearchScenario = 'found' | 'not_found'
export type BenchmarkMode = 'algorithm' | 'language'
export type PlaybackSpeed = 0.5 | 1 | 2 | 4
export type ScaleMode = 'linear' | 'log'

export interface LanguageInfo {
  id: LanguageId
  label: string
  filename: string
}

export interface AlgorithmSourceBundle {
  filename: string
  lines: string[]
  code_refs: Record<string, number>
}

export interface AlgorithmCatalogItem {
  id: string
  name: string
  category: AlgorithmCategory
  complexity: {
    best: string
    average: string
    worst: string
    space: string
    display: string
  }
  description: string
  upstream: {
    source: string
    article_path: string | null
    commit_sha: string | null
    repo_url: string | null
    source_url: string | null
    canonical_url: string | null
    license: string | null
    license_url: string | null
    note: string | null
  }
  implemented_languages: string[]
  tested_languages: string[]
  missing_languages: string[]
  available: boolean
  sources: Record<string, AlgorithmSourceBundle>
}

export interface CatalogResponse {
  schema_version: number
  synced_at: string | null
  categories: string[]
  languages: LanguageInfo[]
  algorithms: AlgorithmCatalogItem[]
}

export interface TraceStep {
  sequence: number
  operation: string
  code_ref: string
  line: number
  indices: number[]
  value?: number | null
}

export interface RunResult {
  algorithm: string
  language: string
  category: string
  duration_ms: number
  result: number[]
  comparisons: number
  swaps: number
  target?: number | null
  filename: string
  code_lines: string[]
  trace: TraceStep[]
}

export interface BenchmarkPoint {
  algorithm: string
  language: string
  input_size: number
  duration_ms: number
  min_ms: number
  avg_ms: number
  max_ms: number
  ops_per_sec: number
  comparisons: number
  swaps: number
}

export interface CompareResponse {
  seed: number
  distribution: Distribution
  input_values: number[]
  target: number | null
  search_scenario: SearchScenario | null
  benchmark_mode: BenchmarkMode
  runs: RunResult[]
  benchmarks: BenchmarkPoint[]
}

export interface ComparisonRecord {
  id: string
  user_id: string | null
  config: Record<string, unknown>
  summary: CompareResponse
  created_at: string
  share_path: string
}

export interface AuthUser {
  id: string
  github_id: number
  username: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface TraceFrame {
  step: TraceStep
  array: number[]
  sortedIndices: number[]
  activeIndices: number[]
  rangeIndices: [number, number] | null
  foundIndex: number | null
  comparisons: number
  swaps: number
  activeLine: number
  codeRef: string
  phase: string
}

export interface AlgorithmRun {
  id: string
  title: string
  filename: string
  language: LanguageId
  category: AlgorithmCategory
  complexity: string
  result: RunResult
  frames: TraceFrame[]
  code: string[]
}
