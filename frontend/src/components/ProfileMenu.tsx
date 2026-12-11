import { useEffect, useId, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'

import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import { GitHubIcon } from './LogoMark'

export function ProfileMenu() {
  const locale = useAlgorithmStore((s) => s.locale)
  const user = useAlgorithmStore((s) => s.user)
  const openAuthModal = useAlgorithmStore((s) => s.openAuthModal)
  const signOut = useAlgorithmStore((s) => s.signOut)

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
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1C1C21] text-[11px] font-semibold text-white"
        >
          {user.initials}
        </span>
        <span className="max-w-[96px] truncate">{user.handle}</span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full right-0 z-40 mt-2 min-w-[200px] rounded-xl border border-[#242429] bg-[#0E0E10] p-1.5"
        >
          <div className="px-2.5 py-2">
            <p className="text-[13px] font-medium text-white">{user.name}</p>
            <p className="mt-0.5 text-[12px] text-[#71717A]">@{user.handle}</p>
          </div>

          <hr aria-hidden="true" className="my-1 border-[#1F1F23]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              signOut()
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
