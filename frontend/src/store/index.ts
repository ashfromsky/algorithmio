import { create } from 'zustand'

import { api } from '../api/client'
import { buildCompareData, generateArray, pickStartStep } from '../data/algorithms'
import type {
  ActiveView,
  AlgorithmRun,
  AuthUser,
  BenchmarkPoint,
  Distribution,
  Locale,
  PlaybackSpeed,
  ScaleMode,
} from '../types/algorithm'

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2, 4]

const MOCK_USER: AuthUser = {
  name: 'Alex Kim',
  handle: 'alexk',
  initials: 'AK',
}

interface AppState {
  locale: Locale
  activeView: ActiveView
  user: AuthUser | null
  isAuthModalOpen: boolean

  arraySize: number
  distribution: Distribution
  leftRun: AlgorithmRun
  rightRun: AlgorithmRun
  benchmarks: BenchmarkPoint[]

  currentStep: number
  maxStep: number
  isPlaying: boolean
  speed: PlaybackSpeed
  scaleMode: ScaleMode
  isRunning: boolean

  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  setActiveView: (view: ActiveView) => void
  openAuthModal: () => void
  closeAuthModal: () => void
  signInWithGitHub: () => void
  signOut: () => void

  setArraySize: (size: number) => void
  setDistribution: (distribution: Distribution) => void

  togglePlay: () => void
  stepBack: () => void
  stepForward: () => void
  resetTrace: () => void
  setStep: (step: number) => void
  cycleSpeed: () => void
  setScaleMode: (mode: ScaleMode) => void
  triggerRun: () => void
}

function createSnapshot(size: number, distribution: Distribution) {
  const { leftRun, rightRun, response } = buildCompareData(size, distribution)
  const maxStep = Math.max(leftRun.frames.length, rightRun.frames.length) - 1
  return {
    leftRun,
    rightRun,
    benchmarks: response.benchmarks,
    maxStep,
    currentStep: pickStartStep(leftRun, rightRun),
  }
}

const initial = createSnapshot(25, 'reversed')

export const useAlgorithmStore = create<AppState>((set, get) => ({
  locale: 'uk',
  activeView: 'trace',
  user: null,
  isAuthModalOpen: false,

  arraySize: 25,
  distribution: 'reversed',
  ...initial,

  isPlaying: false,
  speed: 1,
  scaleMode: 'linear',
  isRunning: false,

  setLocale: (locale) => set({ locale }),
  toggleLocale: () => set((s) => ({ locale: s.locale === 'uk' ? 'en' : 'uk' })),
  setActiveView: (activeView) => set({ activeView }),
  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  signInWithGitHub: () => set({ user: MOCK_USER, isAuthModalOpen: false }),
  signOut: () => set({ user: null }),

  setArraySize: (arraySize) => {
    const { distribution } = get()
    set({ arraySize, isPlaying: false, ...createSnapshot(arraySize, distribution) })
  },

  setDistribution: (distribution) => {
    const { arraySize } = get()
    set({ distribution, isPlaying: false, ...createSnapshot(arraySize, distribution) })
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

  setScaleMode: (scaleMode) => set({ scaleMode }),

  triggerRun: () => {
    const { activeView, arraySize, distribution } = get()
    const next = createSnapshot(arraySize, distribution)
    set({
      ...next,
      isRunning: true,
      currentStep: activeView === 'trace' ? 0 : next.currentStep,
      isPlaying: activeView === 'trace',
    })

    const values = generateArray(arraySize, distribution)
    void api
      .POST('/api/compare', {
        body: {
          values,
          algorithms: ['quicksort', 'bubble_sort'],
        },
      })
      .then(({ data }) => {
        if (!data) return
        set((state) => {
          const quickRemote = data.runs.find((r) => r.algorithm === 'quicksort')
          const bubbleRemote = data.runs.find((r) => r.algorithm === 'bubble_sort')
          return {
            benchmarks: data.benchmarks.length > 0 ? data.benchmarks : state.benchmarks,
            leftRun: quickRemote
              ? {
                  ...state.leftRun,
                  result: { ...state.leftRun.result, duration_ms: quickRemote.duration_ms },
                }
              : state.leftRun,
            rightRun: bubbleRemote
              ? {
                  ...state.rightRun,
                  result: { ...state.rightRun.result, duration_ms: bubbleRemote.duration_ms },
                }
              : state.rightRun,
          }
        })
      })
      .catch(() => undefined)
      .finally(() => {
        window.setTimeout(() => set({ isRunning: false }), 220)
      })
  },
}))
