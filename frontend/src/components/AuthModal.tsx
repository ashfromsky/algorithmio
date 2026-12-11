import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import { GitHubIcon, LogoMark } from './LogoMark'

export function AuthModal() {
  const locale = useAlgorithmStore((s) => s.locale)
  const isOpen = useAlgorithmStore((s) => s.isAuthModalOpen)
  const closeAuthModal = useAlgorithmStore((s) => s.closeAuthModal)
  const signInWithGitHub = useAlgorithmStore((s) => s.signInWithGitHub)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const t = getTranslations(locale).auth

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    else if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const onClick = (event: MouseEvent) => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!inside) dialog.close()
    }

    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [])

  const dialogProps = { closedby: 'any' } as Record<string, string>

  return (
    <dialog
      ref={dialogRef}
      {...dialogProps}
      aria-labelledby="auth-modal-title"
      onClose={closeAuthModal}
      className="auth-dialog"
    >
      <div className="relative rounded-2xl border border-[#242429] bg-[#0C0C0D] p-7 text-center">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label={t.closeDialog}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-md text-[#71717A] transition-colors hover:bg-[#18181B] hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <LogoMark className="mx-auto h-6 w-6 text-white" />

        <h2
          id="auth-modal-title"
          className="mt-5 text-[19px] font-semibold tracking-[-0.02em] text-white"
        >
          {t.modalTitle}
        </h2>

        <button
          type="button"
          onClick={signInWithGitHub}
          className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#050505] transition-colors hover:bg-[#E4E4E7]"
        >
          <GitHubIcon className="h-4 w-4" />
          <span>{t.continueGithub}</span>
        </button>

        <button
          type="button"
          onClick={closeAuthModal}
          className="mt-3 w-full py-1.5 text-[13px] font-medium text-[#71717A] transition-colors hover:text-[#A1A1AA]"
        >
          {t.continueGuest}
        </button>
      </div>
    </dialog>
  )
}
