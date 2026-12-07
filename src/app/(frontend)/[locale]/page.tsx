import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Link } from '@/i18n/navigation'

// Phase 0 placeholder: proves the stack (fonts, Tailwind tokens, EN/AR + RTL) end to end.
// Replaced by the real homepage in Phase 1.
export default async function HomePage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params
  setRequestLocale(locale)
  const t = await getTranslations('Home')
  const otherLocale = locale === 'ar' ? 'en' : 'ar'
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER

  return (
    <main className="relative isolate flex min-h-svh items-center overflow-hidden">
      <div className="glow -start-40 -top-40 h-[32rem] w-[32rem] bg-green-500" />
      <div className="glow -end-32 top-1/3 h-[28rem] w-[28rem] bg-green-400 [animation-delay:-6s]" />
      <div className="plus-grid absolute inset-0 -z-10" />

      <nav className="absolute inset-x-0 top-6 mx-auto flex w-[min(92%,72rem)] items-center justify-between rounded-full border border-white/10 bg-white/5 px-6 py-3 backdrop-blur-md">
        <span dir="ltr" className="font-sans text-lg font-bold tracking-tight">
          charge<span className="text-green-400">+</span>
        </span>
        <Link
          href="/"
          locale={otherLocale}
          className="rounded-full border border-white/20 px-4 py-1.5 text-sm transition hover:border-green-400 hover:text-green-400"
        >
          {t('switchLanguage')}
        </Link>
      </nav>

      <section className="relative mx-auto w-[min(92%,72rem)] py-32">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-400/30 bg-green-400/10 px-4 py-1.5 text-sm text-green-400">
          <span className="size-2 animate-pulse rounded-full bg-green-400" />
          {t('eyebrow')}
        </p>
        <h1 className="text-5xl font-extrabold tracking-tight uppercase sm:text-7xl lg:text-8xl">
          {t('headlineTop')}
        </h1>
        <p className="mt-4 max-w-3xl text-3xl text-green-400 sm:text-5xl ltr:font-serif ltr:italic rtl:font-normal">
          {t('headlineAccent')}
        </p>
        <p className="mt-8 max-w-xl text-lg text-white/70">{t('body')}</p>

        <div className="mt-10 flex flex-wrap gap-4">
          <a
            href={whatsapp ? `https://wa.me/${whatsapp}` : '#'}
            className="rounded-full bg-green-500 px-7 py-3.5 font-semibold text-white transition hover:bg-green-400 hover:text-forest-950"
          >
            {t('ctaWhatsapp')} <span aria-hidden>↗</span>
          </a>
          <span className="rounded-full border border-white/25 px-7 py-3.5 font-semibold text-white/80">
            {t('ctaAssessment')}
          </span>
        </div>
      </section>
    </main>
  )
}
