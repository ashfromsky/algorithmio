import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import { LogoMark } from './LogoMark'

const BAR_HEIGHTS = [36, 58, 82, 48, 96, 66, 44]

export function StartupLoader() {
  const locale = useAlgorithmStore((s) => s.locale)
  const t = getTranslations(locale).nav

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[62vh] items-center justify-center"
    >
      <div className="w-full max-w-[380px] rounded-2xl border border-[#1F1F23] bg-[#0C0C0D] px-7 py-8 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#242429] bg-[#111113]">
          <LogoMark className="h-5 w-5 text-white" />
        </div>

        <div
          aria-hidden="true"
          className="mx-auto mt-6 flex h-11 w-28 items-end justify-center gap-1.5"
        >
          {BAR_HEIGHTS.map((height, idx) => (
            <span
              key={idx}
              style={{
                height: `${height}%`,
                animationDelay: `${idx * 90}ms`,
              }}
              className="algo-bar-loader w-2 rounded-t-[2px] bg-white"
            />
          ))}
        </div>

        <h1 className="mt-5 text-[16px] font-semibold tracking-[-0.015em] text-white">
          {t.loadingTitle}
        </h1>
        <p className="mt-1.5 text-[12px] leading-relaxed text-[#71717A]">{t.loadingSubtitle}</p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 font-mono text-[10px] text-[#71717A]">
          {['Python', 'JS', 'Go', 'Rust', 'C++', 'Java'].map((lang) => (
            <span
              key={lang}
              className="rounded border border-[#1F1F23] bg-[#070708] px-1.5 py-0.5"
            >
              {lang}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
