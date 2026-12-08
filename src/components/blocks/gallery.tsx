'use client'

import Image from 'next/image'
import { useState } from 'react'

import { cn } from '@/lib/utils'

/** Product gallery: main image + thumbnail buttons (aria-pressed shows the selected one). */
export function Gallery({
  images,
  alt,
  thumbLabel,
}: {
  images: { src: string; thumb: string; alt: string }[]
  alt: string
  thumbLabel: string
}) {
  const [index, setIndex] = useState(0)
  const current = images[index]
  if (!current) return null
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-slate-200 bg-mint-50">
        <Image
          src={current.src}
          alt={current.alt || alt}
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-contain p-8"
        />
      </div>
      {images.length > 1 ? (
        <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                aria-pressed={i === index}
                aria-label={`${thumbLabel} ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  'ring-dark relative block aspect-square w-full overflow-hidden rounded-xl border-2 bg-mint-50 transition',
                  i === index ? 'border-green-600' : 'border-transparent hover:border-slate-300',
                )}
              >
                <Image src={img.thumb} alt="" fill sizes="96px" className="object-contain p-2" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
