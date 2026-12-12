import { useEffect, useId, useRef, useState } from 'react'
import { History, LogOut } from 'lucide-react'

import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import { GitHubIcon } from './LogoMark'

function getInitials(name: string | null, username: string): string {
  const source = (name || username).trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function ProfileMenu() {
  const locale = useAlgorithmStore((s) => s.locale)
  const user = useAlgorithmStore((s) => s.user)
  const history = useAlgorithmStore((s) => s.history)
  const openAuthModal = useAlgorithmStore((s) => s.openAuthModal)
  const signOut = useAlgorithmStore((s) => s.signOut)
  const loadSavedComparison = useAlgorithmStore((s) => s.loadSavedComparison)

  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const t = getTranslations(locale).auth

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) {
    return (
      <button
        type="button"
        onClick={openAuthModal}
        className="flex h-8 items-center gap-2 rounded-full border border-[#242429] bg-[#0C0C0D] px-3.5 text-[13px] font-medium text-white transition-colors hover:border-[#3F3F46] hover:bg-[#141417]"
      >
        <GitHubIcon className="h-3.5 w-3.5 text-white" />
        <span>{t.signIn}</span>
      </button>
    )
  }

  const displayName = user.display_name || user.username
  const initials = getInitials(user.display_name, user.username)

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-9 items-center gap-2 rounded-full border pl-0.5 pr-3 text-[13px] font-medium text-white transition-colors ${
          open
            ? 'border-[#3F3F46] bg-[#141417]'
            : 'border-[#242429] bg-[#0C0C0D] hover:border-[#3F3F46]'
        }`}
      >
        {user.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user.username}
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1C1C21] text-[11px] font-semibold text-white"
          >
            {initials}
          </span>
        )}
        <span className="max-w-[96px] truncate">{user.username}</span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full right-0 z-40 mt-2 w-[280px] rounded-xl border border-[#242429] bg-[#0E0E10] p-1.5 shadow-2xl"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-[13px] font-medium text-white">{displayName}</p>
            <p className="mt-0.5 text-[12px] text-[#71717A]">@{user.username}</p>
          </div>

          <hr aria-hidden="true" className="my-1 border-[#1F1F23]" />

          <div className="px-2.5 py-1.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
              <History className="h-3 w-3" strokeWidth={1.75} />
              <span>{t.recentComparisons}</span>
            </div>
            {history.length === 0 ? (
              <p className="py-1 text-[12px] text-[#52525B]">{t.noHistory}</p>
            ) : (
              <div className="max-h-[220px] space-y-1 overflow-y-auto">
                {history.slice(0, 10).map((item) => {
                  const cfg = item.config as { runs?: { algorithm?: string; language?: string }[] }
                  const label =
                    cfg.runs?.map((r) => `${r.algorithm ?? ''} (${r.language ?? ''})`).join(' vs ') ||
                    item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false)
                        loadSavedComparison(item)
                        window.history.replaceState(null, '', `/?c=${item.id}`)
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-[#E4E4E7] transition-colors hover:bg-[#18181B]"
                    >
                      <span className="truncate">{label}</span>
                      <span className="shrink-0 font-mono text-[10px] text-[#71717A]">
                        {item.id}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <hr aria-hidden="true" className="my-1 border-[#1F1F23]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void signOut()
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[#A1A1AA] transition-colors hover:bg-[#18181B] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t.signOut}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
