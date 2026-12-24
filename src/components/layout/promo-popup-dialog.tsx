'use client'

import { X } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { buttonVariants } from '@/components/ui/button'
import { SmartLink } from '@/components/ui/smart-link'
import { usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

import { Fireworks, NewYearScene } from './new-year-scene'
import festive from './new-year-scene.module.css'

const SEEN_KEY = 'cp:promo-seen'
/** Lets the page appear first, so the visitor sees where they are. */
const DELAY_MS = 1200

/**
 * Opens once per visit (browser tab session). `version` changes whenever the promotion is saved,
 * so a new or edited one shows again. Not shown on the page its own button leads to.
 */
export function PromoPopupDialog({
  version,
  badge,
  title,
  text,
  image,
  href,
  newYear,
  labels,
}: {
  version: string
  badge: string
  title: string
  text: string
  image: { src: string; alt: string } | null
  href: string | null
  /** Year shown in the New Year design, or null for the standard design. */
  newYear: number | null
  labels: { button: string; close: string; external: string }
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [open, setOpen] = useState(false)
  const onTarget = usePathname() === href

  useEffect(() => {
    if (onTarget) return
    const timer = setTimeout(() => {
      // Never on top of another window the visitor already opened.
      if (document.querySelector('dialog[open]')) return
      try {
        if (sessionStorage.getItem(SEEN_KEY) === version) return
        sessionStorage.setItem(SEEN_KEY, version)
      } catch {
        // Storage blocked: show it anyway.
      }
      dialog.current?.showModal()
      setOpen(true)
      // Screen readers start at the title; no focus ring flashes on the close button.
      heading.current?.focus()
    }, DELAY_MS)
    return () => clearTimeout(timer)
  }, [version, onTarget])

  const close = () => dialog.current?.close()

  return (
    <dialog
      ref={dialog}
      onClose={() => setOpen(false)}
      onClick={(e) => {
        // Click on the backdrop (outside the panel) closes it.
        if (e.target === dialog.current) close()
      }}
      aria-labelledby="promo-popup-title"
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-white/10 bg-forest-950 p-0 text-white shadow-2xl backdrop:bg-forest-950/70 backdrop:backdrop-blur-sm',
        newYear && festive.panel,
      )}
      data-promo-popup
    >
      <div className="relative">
        <button
          type="button"
          onClick={close}
          className="absolute end-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-forest-950/80 text-white transition hover:bg-forest-900"
        >
          <X aria-hidden className="size-5" />
          <span className="sr-only">{labels.close}</span>
        </button>
        {newYear ? (
          <>
            <NewYearScene year={newYear} />
            <Fireworks active={open} />
          </>
        ) : image ? (
          <div className="relative aspect-video bg-forest-900">
            <Image src={image.src} alt={image.alt} fill sizes="(min-width: 560px) 512px, 100vw" className="object-cover" />
          </div>
        ) : null}
        <div
          className={cn(
            'relative p-6 sm:p-8',
            newYear ? cn(festive.rise, 'pt-4 sm:pt-5') : !image && 'pt-14 sm:pt-14',
          )}
        >
          {badge ? (
            <p className="mb-3 inline-block rounded-full bg-green-400 px-3 py-1 text-xs font-bold text-forest-950">
              {badge}
            </p>
          ) : null}
          <h2
            ref={heading}
            id="promo-popup-title"
            tabIndex={-1}
            className="text-2xl leading-tight font-bold text-balance outline-none sm:text-3xl"
          >
            {title}
          </h2>
          {text ? <p className="mt-3 leading-relaxed whitespace-pre-line text-white/80">{text}</p> : null}
          {href ? (
            <SmartLink
              href={href}
              onClick={close}
              externalLabel={labels.external}
              className={cn(
                buttonVariants({ size: 'lg' }),
                'mt-6 h-auto min-h-13 w-full py-3 whitespace-normal',
                newYear && festive.shine,
              )}
            >
              {labels.button}
            </SmartLink>
          ) : null}
        </div>
      </div>
    </dialog>
  )
}
