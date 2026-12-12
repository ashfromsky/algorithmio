import { create } from 'zustand'

import { buildFramesFromTrace } from '../data/traceRebuilder'
import type {
  ActiveView,
  AlgorithmCategory,
  AlgorithmRun,
  AuthUser,
  BenchmarkMode,
  BenchmarkPoint,
  CatalogResponse,
  CompareResponse,
  ComparisonRecord,
  Distribution,
  LanguageId,
  Locale,
  PlaybackSpeed,
  RunResult,
  ScaleMode,
  SearchScenario,
} from '../types/algorithm'

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2, 4]

const LANGUAGE_LABELS: Record<LanguageId, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  go: 'Go',
  rust: 'Rust',
  cpp: 'C++',
  java: 'Java',
}

function emptyRun(id: string, language: LanguageId, category: AlgorithmCategory): AlgorithmRun {
  const result: RunResult = {
    algorithm: id,
    language,
    category,
    duration_ms: 0,
    result: [],
    comparisons: 0,
    swaps: 0,
    filename: '',
    code_lines: [],
    trace: [],
  }
  return {
    id,
    title: `${id} · ${LANGUAGE_LABELS[language]}`,
    filename: '',
    language,
    category,
    complexity: '',
    result,
    frames: [
      {
        step: { sequence: 0, operation: 'init', code_ref: '', line: 1, indices: [] },
        array: [],
        sortedIndices: [],
        activeIndices: [],
        rangeIndices: null,
        foundIndex: null,
        comparisons: 0,
        swaps: 0,
        activeLine: 1,
        codeRef: '',
        phase: 'Init',
      },
    ],
    code: [],
  }
}

function hydrateAlgorithmRun(
  run: RunResult,
  inputValues: number[],
  catalog: CatalogResponse | null,
): AlgorithmRun {
  const catItem = catalog?.algorithms.find((a) => a.id === run.algorithm)
  const lang = run.language as LanguageId
  const sourceBundle = catItem?.sources?.[lang]
  const code = run.code_lines.length > 0 ? run.code_lines : sourceBundle?.lines ?? []
  const filename = run.filename || sourceBundle?.filename || ''
  const titleName = catItem?.name ?? run.algorithm
  const langLabel = LANGUAGE_LABELS[lang] ?? run.language

  return {
    id: run.algorithm,
    title: `${titleName} · ${langLabel}`,
    filename,
    language: lang,
    category: (run.category as AlgorithmCategory) || catItem?.category || 'sorting',
    complexity: catItem?.complexity.display ?? '',
    result: run,
    frames: buildFramesFromTrace(inputValues, run),
    code,
  }
}

interface AppState {
  locale: Locale
  activeView: ActiveView
  catalog: CatalogResponse | null
  user: AuthUser | null
  history: ComparisonRecord[]
  isAuthModalOpen: boolean

  category: AlgorithmCategory
  leftAlgorithm: string
  leftLanguage: LanguageId
  rightAlgorithm: string
  rightLanguage: LanguageId

  arraySize: number
  distribution: Distribution
  seed: number
  searchScenario: SearchScenario
  resolvedTarget: number | null

  benchmarkMode: BenchmarkMode
  benchmarkLanguage: LanguageId
  benchmarkAlgorithm: string

  leftRun: AlgorithmRun
  rightRun: AlgorithmRun
  benchmarks: BenchmarkPoint[]
  lastCompareResponse: CompareResponse | null

  currentStep: number
  maxStep: number
  isPlaying: boolean
  speed: PlaybackSpeed
  traceSyncMode: 'realtime' | 'lockstep'
  scaleMode: ScaleMode
  isInitializing: boolean
  isRunning: boolean
  traceStale: boolean
  benchmarksStale: boolean
  isSharing: boolean
  shareNotice: string | null
  errorMessage: string | null

  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  setActiveView: (view: ActiveView) => void
  openAuthModal: () => void
  closeAuthModal: () => void
  signInWithGitHub: () => void
  signOut: () => Promise<void>

  initializeApp: () => Promise<void>
  setCategory: (category: AlgorithmCategory) => void
  setLeftAlgorithm: (algorithm: string) => void
  setLeftLanguage: (language: LanguageId) => void
  setRightAlgorithm: (algorithm: string) => void
  setRightLanguage: (language: LanguageId) => void
  setArraySize: (size: number) => void
  setDistribution: (distribution: Distribution) => void
  setSeed: (seed: number) => void
  setSearchScenario: (scenario: SearchScenario) => void
  setBenchmarkMode: (mode: BenchmarkMode) => void
  setBenchmarkLanguage: (language: LanguageId) => void
  setBenchmarkAlgorithm: (algorithm: string) => void

  togglePlay: () => void
  stepBack: () => void
  stepForward: () => void
  resetTrace: () => void
  setStep: (step: number) => void
  cycleSpeed: () => void
  toggleTraceSyncMode: () => void
  setScaleMode: (mode: ScaleMode) => void
  triggerRun: () => Promise<void>
  shareComparison: () => Promise<void>
  loadSavedComparison: (record: ComparisonRecord) => void
  refreshHistory: () => Promise<void>
}

function formatApiError(err: unknown, status: number): string {
  if (typeof err === 'string' && err.trim()) return err
  if (err && typeof err === 'object' && 'detail' in err) {
    const detail = (err as { detail: unknown }).detail
    if (typeof detail === 'string' && detail.trim()) return detail
    if (Array.isArray(detail)) {
      const msgs = detail
        .map((item) => {
          if (typeof item === 'string') return item
          if (item && typeof item === 'object' && 'msg' in item) {
            const loc = Array.isArray((item as { loc?: unknown[] }).loc)
              ? (item as { loc: unknown[] }).loc.join('.')
              : ''
            const msg = String((item as { msg: unknown }).msg)
            return loc ? `${loc}: ${msg}` : msg
          }
          return JSON.stringify(item)
        })
        .filter(Boolean)
      if (msgs.length > 0) return msgs.join('; ')
    }
    if (detail && typeof detail === 'object') {
      return JSON.stringify(detail)
    }
  }
  return `Request failed (${status})`
}

function isJsonResponse(resp: Response): boolean {
  return (resp.headers.get('content-type') || '').toLowerCase().includes('application/json')
}

export const useAlgorithmStore = create<AppState>((set, get) => ({
  locale: 'uk',
  activeView: 'trace',
  catalog: null,
  user: null,
  history: [],
  isAuthModalOpen: false,

  category: 'sorting',
  leftAlgorithm: 'quicksort',
  leftLanguage: 'go',
  rightAlgorithm: 'bubble_sort',
  rightLanguage: 'python',

  arraySize: 25,
  distribution: 'reversed',
  seed: 42,
  searchScenario: 'found',
  resolvedTarget: null,

  benchmarkMode: 'algorithm',
  benchmarkLanguage: 'python',
  benchmarkAlgorithm: 'quicksort',

  leftRun: emptyRun('quicksort', 'go', 'sorting'),
  rightRun: emptyRun('bubble_sort', 'python', 'sorting'),
  benchmarks: [],
  lastCompareResponse: null,

  currentStep: 0,
  maxStep: 0,
  isPlaying: false,
  speed: 1,
  traceSyncMode: 'realtime',
  scaleMode: 'linear',
  isInitializing: true,
  isRunning: false,
  traceStale: true,
  benchmarksStale: true,
  isSharing: false,
  shareNotice: null,
  errorMessage: null,

  setLocale: (locale) => set({ locale }),
  toggleLocale: () => set((s) => ({ locale: s.locale === 'uk' ? 'en' : 'uk' })),
  setActiveView: (activeView) => {
    set({ activeView })
    const state = get()
    if (state.isInitializing || state.isRunning) return
    if (activeView === 'benchmark' && (state.benchmarksStale || state.benchmarks.length === 0)) {
      void state.triggerRun()
    } else if (activeView === 'trace' && state.traceStale) {
      void state.triggerRun()
    }
  },
  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),

  signInWithGitHub: () => {
    window.location.assign('/api/auth/github')
  },

  signOut: async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => undefined)
    set({ user: null, history: [] })
  },

  refreshHistory: async () => {
    try {
      const resp = await fetch('/api/me/comparisons', { credentials: 'include' })
      if (!resp.ok || !isJsonResponse(resp)) return
      const data = (await resp.json()) as { items?: ComparisonRecord[] }
      set({ history: data.items ?? [] })
    } catch {
      // ignore transient network errors
    }
  },

  initializeApp: async () => {
    set({ isInitializing: true })
    try {
      const [catResp, meResp] = await Promise.all([
        fetch('/api/algorithms'),
        fetch('/api/auth/me', { credentials: 'include' }),
      ])
      if (catResp.ok && isJsonResponse(catResp)) {
        const catalog = (await catResp.json()) as CatalogResponse
        set({ catalog })
      }
      if (meResp.ok && isJsonResponse(meResp)) {
        const user = (await meResp.json()) as AuthUser
        set({ user })
        await get().refreshHistory()
      }
    } catch {
      // ignore startup fetch error
    }

    const params = new URLSearchParams(window.location.search)
    const sharedId = params.get('c')
    if (sharedId) {
      try {
        const shareResp = await fetch(`/api/comparisons/${encodeURIComponent(sharedId)}`)
        if (shareResp.ok) {
          const record = (await shareResp.json()) as ComparisonRecord
          get().loadSavedComparison(record)
          set({ isInitializing: false })
          return
        }
      } catch {
        // fallback to normal run
      }
    }

    try {
      await get().triggerRun()
    } finally {
      set({ isInitializing: false })
    }
  },

  setCategory: (category) => {
    const catalog = get().catalog
    const available = (catalog?.algorithms ?? []).filter(
      (a) => a.available && a.category === category,
    )
    const leftAlgorithm =
      available[0]?.id ?? (category === 'searching' ? 'binary_search' : 'quicksort')
    const rightAlgorithm =
      available[1]?.id ?? (category === 'searching' ? 'linear_search' : 'bubble_sort')
    set({
      category,
      leftAlgorithm,
      rightAlgorithm,
      benchmarkAlgorithm: leftAlgorithm,
      distribution: category === 'searching' ? 'sorted' : 'reversed',
      isPlaying: false,
      traceStale: true,
      benchmarksStale: true,
    })
    void get().triggerRun()
  },

  setLeftAlgorithm: (leftAlgorithm) => {
    set({
      leftAlgorithm,
      benchmarkAlgorithm: leftAlgorithm,
      isPlaying: false,
      traceStale: true,
      benchmarksStale: true,
    })
    void get().triggerRun()
  },

  setLeftLanguage: (leftLanguage) => {
    set({ leftLanguage, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setRightAlgorithm: (rightAlgorithm) => {
    set({ rightAlgorithm, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setRightLanguage: (rightLanguage) => {
    set({ rightLanguage, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setArraySize: (arraySize) => {
    set({ arraySize, isPlaying: false, traceStale: true })
    void get().triggerRun()
  },

  setDistribution: (distribution) => {
    set({ distribution, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setSeed: (seed) => {
    set({ seed, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setSearchScenario: (searchScenario) => {
    set({ searchScenario, isPlaying: false, traceStale: true, benchmarksStale: true })
    void get().triggerRun()
  },

  setBenchmarkMode: (benchmarkMode) => {
    set({ benchmarkMode, benchmarksStale: true })
    if (get().activeView === 'benchmark') {
      void get().triggerRun()
    }
  },

  setBenchmarkLanguage: (benchmarkLanguage) => {
    set({ benchmarkLanguage, benchmarksStale: true })
    if (get().activeView === 'benchmark') {
      void get().triggerRun()
    }
  },

  setBenchmarkAlgorithm: (benchmarkAlgorithm) => {
    set({ benchmarkAlgorithm, benchmarksStale: true })
    if (get().activeView === 'benchmark') {
      void get().triggerRun()
    }
  },

  togglePlay: () => {
    const { isPlaying, currentStep, maxStep } = get()
    if (!isPlaying && currentStep >= maxStep) {
      set({ currentStep: 0, isPlaying: true })
      return
    }
    set({ isPlaying: !isPlaying })
  },

  stepBack: () =>
    set((s) => ({ isPlaying: false, currentStep: Math.max(0, s.currentStep - 1) })),

  stepForward: () =>
    set((s) =>
      s.currentStep >= s.maxStep
        ? { isPlaying: false }
        : { currentStep: s.currentStep + 1 },
    ),

  resetTrace: () => set({ currentStep: 0, isPlaying: false }),

  setStep: (step) =>
    set((s) => ({
      isPlaying: false,
      currentStep: Math.max(0, Math.min(s.maxStep, Math.round(step))),
    })),

  cycleSpeed: () =>
    set((s) => ({
      speed: SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length],
    })),

  toggleTraceSyncMode: () =>
    set((s) => ({
      traceSyncMode: s.traceSyncMode === 'realtime' ? 'lockstep' : 'realtime',
    })),

  setScaleMode: (scaleMode) => set({ scaleMode }),

  triggerRun: async () => {
    const {
      activeView,
      catalog,
      category,
      leftAlgorithm,
      leftLanguage,
      rightAlgorithm,
      rightLanguage,
      arraySize,
      distribution,
      seed,
      searchScenario,
      benchmarkMode,
      benchmarkLanguage,
      benchmarkAlgorithm,
      lastCompareResponse,
    } = get()

    const includeTrace = activeView === 'trace'
    const includeBenchmark = activeView === 'benchmark'

    set({ isRunning: true, errorMessage: null })
    const benchAlgos = Array.from(new Set([leftAlgorithm, rightAlgorithm]))

    try {
      const resp = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          array_size: arraySize,
          distribution,
          seed,
          runs: [
            { algorithm: leftAlgorithm, language: leftLanguage },
            { algorithm: rightAlgorithm, language: rightLanguage },
          ],
          include_trace: includeTrace,
          include_benchmark: includeBenchmark,
          benchmark_mode: benchmarkMode,
          benchmark_language: benchmarkLanguage,
          benchmark_algorithm: benchmarkAlgorithm || leftAlgorithm,
          benchmark_algorithms: benchAlgos,
          options: {
            search_scenario: category === 'searching' ? searchScenario : 'found',
          },
        }),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        set({ errorMessage: formatApiError(err, resp.status), isRunning: false })
        return
      }
      const data = (await resp.json()) as CompareResponse

      if (includeTrace && data.runs.length > 0) {
        const leftRaw = data.runs[0]
        const rightRaw = data.runs[1] ?? data.runs[0]
        const leftRun = hydrateAlgorithmRun(leftRaw, data.input_values, catalog)
        const rightRun = hydrateAlgorithmRun(rightRaw, data.input_values, catalog)
        const maxStep = Math.max(leftRun.frames.length, rightRun.frames.length) - 1
        set({
          leftRun,
          rightRun,
          lastCompareResponse: {
            ...data,
            benchmarks: lastCompareResponse?.benchmarks ?? data.benchmarks,
          },
          resolvedTarget: data.target,
          maxStep,
          currentStep: 0,
          isPlaying: false,
          isRunning: false,
          traceStale: false,
        })
      } else {
        set({
          benchmarks: data.benchmarks,
          lastCompareResponse: lastCompareResponse
            ? {
                ...lastCompareResponse,
                benchmark_mode: data.benchmark_mode,
                benchmarks: data.benchmarks,
              }
            : data,
          resolvedTarget: data.target,
          isRunning: false,
          benchmarksStale: false,
        })
      }
    } catch (err) {
      set({
        errorMessage: err instanceof Error ? err.message : 'Execution failed',
        isRunning: false,
      })
    }
  },

  shareComparison: async () => {
    const state = get()
    set({ isSharing: true, shareNotice: null })
    const config = {
      category: state.category,
      array_size: state.arraySize,
      distribution: state.distribution,
      seed: state.seed,
      runs: [
        { algorithm: state.leftAlgorithm, language: state.leftLanguage },
        { algorithm: state.rightAlgorithm, language: state.rightLanguage },
      ],
      benchmark_mode: state.benchmarkMode,
      benchmark_language: state.benchmarkLanguage,
      benchmark_algorithm: state.benchmarkAlgorithm,
      options: { search_scenario: state.searchScenario },
    }
    try {
      const resp = await fetch('/api/comparisons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          config,
          summary: state.lastCompareResponse,
        }),
      })
      if (!resp.ok) {
        set({ isSharing: false })
        return
      }
      const record = (await resp.json()) as ComparisonRecord
      const shareUrl = `${window.location.origin}/?c=${record.id}`
      window.history.replaceState(null, '', `/?c=${record.id}`)
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl).catch(() => undefined)
      }
      set({ isSharing: false, shareNotice: record.id })
      if (state.user) {
        await state.refreshHistory()
      }
      window.setTimeout(() => set({ shareNotice: null }), 2500)
    } catch {
      set({ isSharing: false })
    }
  },

  loadSavedComparison: (record) => {
    const cfg = record.config as Record<string, unknown>
    const summary = record.summary
    const catalog = get().catalog
    const runsCfg = Array.isArray(cfg.runs)
      ? (cfg.runs as { algorithm?: string; language?: LanguageId }[])
      : []

    const leftAlgo = runsCfg[0]?.algorithm ?? summary.runs?.[0]?.algorithm ?? 'quicksort'
    const leftLang = (runsCfg[0]?.language ?? summary.runs?.[0]?.language ?? 'go') as LanguageId
    const rightAlgo = runsCfg[1]?.algorithm ?? summary.runs?.[1]?.algorithm ?? leftAlgo
    const rightLang = (runsCfg[1]?.language ?? summary.runs?.[1]?.language ?? 'python') as LanguageId

    const leftRaw = summary.runs?.[0]
    const rightRaw = summary.runs?.[1] ?? summary.runs?.[0]
    if (!leftRaw || !rightRaw) return

    const leftRun = hydrateAlgorithmRun(leftRaw, summary.input_values ?? [], catalog)
    const rightRun = hydrateAlgorithmRun(rightRaw, summary.input_values ?? [], catalog)
    const maxStep = Math.max(leftRun.frames.length, rightRun.frames.length) - 1

    set({
      category: (cfg.category as AlgorithmCategory) ?? leftRun.category ?? 'sorting',
      leftAlgorithm: leftAlgo,
      leftLanguage: leftLang,
      rightAlgorithm: rightAlgo,
      rightLanguage: rightLang,
      arraySize: Number(cfg.array_size ?? summary.input_values?.length ?? 25),
      distribution: (summary.distribution ?? cfg.distribution ?? 'reversed') as Distribution,
      seed: Number(summary.seed ?? cfg.seed ?? 42),
      searchScenario: (summary.search_scenario ?? 'found') as SearchScenario,
      benchmarkMode: (summary.benchmark_mode ?? cfg.benchmark_mode ?? 'algorithm') as BenchmarkMode,
      benchmarkLanguage: (cfg.benchmark_language ?? 'python') as LanguageId,
      benchmarkAlgorithm: String(cfg.benchmark_algorithm ?? leftAlgo),
      resolvedTarget: summary.target ?? null,
      leftRun,
      rightRun,
      benchmarks: summary.benchmarks ?? [],
      lastCompareResponse: summary,
      maxStep,
      currentStep: 0,
      isPlaying: false,
      traceStale: false,
      benchmarksStale: (summary.benchmarks?.length ?? 0) === 0,
    })
  },
}))
