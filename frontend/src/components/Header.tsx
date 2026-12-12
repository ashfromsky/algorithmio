import { Check, Play, Share2 } from 'lucide-react'

import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import { LogoMark } from './LogoMark'
import { ProfileMenu } from './ProfileMenu'

export function Header() {
  const locale = useAlgorithmStore((s) => s.locale)
  const toggleLocale = useAlgorithmStore((s) => s.toggleLocale)
  const activeView = useAlgorithmStore((s) => s.activeView)
  const setActiveView = useAlgorithmStore((s) => s.setActiveView)
  const triggerRun = useAlgorithmStore((s) => s.triggerRun)
  const isRunning = useAlgorithmStore((s) => s.isRunning)
  const shareComparison = useAlgorithmStore((s) => s.shareComparison)
  const isSharing = useAlgorithmStore((s) => s.isSharing)
  const shareNotice = useAlgorithmStore((s) => s.shareNotice)

  const t = getTranslations(locale).nav

  return (
    <header className="sticky top-0 z-30 border-b border-[#1C1C20] bg-[#050505]">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-[17px] w-[17px] shrink-0 text-white" />
          <span className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white">
            Algorithmio
          </span>
        </div>

        <nav aria-label={t.workspaceView}>
          <div
            role="tablist"
            aria-label={t.workspaceMode}
            className="flex items-center rounded-lg border border-[#1F1F23] bg-[#0C0C0D] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'trace'}
              onClick={() => setActiveView('trace')}
              className={`rounded-md px-4 py-1 text-[13px] font-medium transition-colors ${
                activeView === 'trace'
                  ? 'bg-[#1C1C21] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {t.trace}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'benchmark'}
              onClick={() => setActiveView('benchmark')}
              className={`rounded-md px-4 py-1 text-[13px] font-medium transition-colors ${
                activeView === 'benchmark'
                  ? 'bg-[#1C1C21] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {t.benchmark}
            </button>
          </div>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t.switchLanguage}
            className="flex h-8 items-center rounded-full border border-[#242429] bg-[#0C0C0D] px-3 text-[12px] font-semibold text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-white"
          >
            {locale === 'uk' ? 'UA' : 'EN'}
          </button>

          <button
            type="button"
            onClick={() => void shareComparison()}
            disabled={isSharing || isRunning}
            className="flex h-8 items-center gap-1.5 rounded-full border border-[#242429] bg-[#0C0C0D] px-3.5 text-[12px] font-medium text-[#E4E4E7] transition-colors hover:border-[#3F3F46] hover:bg-[#141417] disabled:opacity-50"
          >
            {shareNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={2} />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
                <span className="hidden sm:inline">{t.share}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void triggerRun()}
            disabled={isRunning}
            className="flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-[#050505] transition-colors hover:bg-[#E4E4E7] disabled:opacity-70"
          >
            <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
            <span>{isRunning ? t.running : t.run}</span>
          </button>

          <span aria-hidden="true" className="h-5 w-px bg-[#27272A]" />

          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}
