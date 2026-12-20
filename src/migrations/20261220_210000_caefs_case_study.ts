import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

/**
 * Data migration (2026-12-20): the CAEFS case study (Crédit Agricole Egypt Finance Solutions).
 * Source: the owner's brief, 20 Dec 2026: Charge+ has been CAEFS's IT team since the company
 * started, from the network infrastructure to day-to-day support, building a reliable IT
 * department at the lowest cost, under an Advance+ subscription. Plan terms (visits, response
 * times) are the published Advance+ terms (src/seed/plans-content.ts). No equipment, prices,
 * floor plans or camera maps are published.
 * Safe to run on any copy of the database: skipped when the `caefs` case study exists.
 */

type Node =
  | string
  | { h3: string }
  | { ul: string[] }

const text = (t: string) => ({ type: 'text', text: t, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })

function rt(dir: 'ltr' | 'rtl', ...nodes: Node[]) {
  const base = { format: '', indent: 0, version: 1, direction: dir }
  const children = nodes.map((n) => {
    if (typeof n === 'string') return { ...base, type: 'paragraph', textFormat: 0, textStyle: '', children: [text(n)] }
    if ('h3' in n) return { ...base, type: 'heading', tag: 'h3', children: [text(n.h3)] }
    return {
      ...base,
      type: 'list',
      listType: 'bullet',
      tag: 'ul',
      start: 1,
      children: n.ul.map((li, i) => ({ ...base, type: 'listitem', value: i + 1, children: [text(li)] })),
    }
  })
  return { root: { type: 'root', ...base, children } }
}

// Left-to-right isolates (U+2066 … U+2069) keep the "+" after the brand name in Arabic text.
const CP = '\u2066Charge+\u2069'
const ADV = '\u2066Advance+\u2069'

const en = {
  title: 'Their IT team from day one',
  client: 'CAEFS',
  metric: 'Day 1',
  metricLabel: 'the IT team since the company started',
  detail: 'Network infrastructure · help desk · managed IT · Advance+ support',
  summary:
    'When Crédit Agricole Egypt Finance Solutions (CAEFS) started, Charge+ became its IT team. We built the network infrastructure and the IT department around it, and we run everything from there to day-to-day support, under an Advance+ plan, so the business gets professional IT at the lowest cost.',
  challenge: rt(
    'ltr',
    'CAEFS (Crédit Agricole Egypt Finance Solutions) is a finance company. A new finance company needs reliable, secure IT from its first day: a network people can depend on, equipment that is ready when staff join, and fast help when something stops working.',
    'Hiring a full in-house IT department at the start would have been slow and expensive. CAEFS needed the capability of a complete IT department, at a cost that fits a growing business.',
  ),
  solution: rt(
    'ltr',
    'Charge+ became the CAEFS IT team from the day the company started, and took ownership of the whole picture:',
    {
      ul: [
        'Network infrastructure: designed and built from the ground up, ready for the business from day one.',
        'An IT department built for the company: the systems, standards and routines a finance company needs, set up to grow with the team.',
        'Total support: one partner for every IT need, from the network to each user’s everyday issues.',
        'An Advance+ subscription: 3 scheduled and 2 on-call engineer visits a month, unlimited remote support, a 15-minute response to critical issues and an engineer on site within 24 hours.',
        'DPRS, included in the plan: a live view of the devices, tickets and costs Charge+ manages for CAEFS.',
      ],
    },
  ),
  results: rt(
    'ltr',
    'CAEFS has a reliable IT department that supports every part of the business, without the cost of building one in-house. Its people have one accountable team for every IT need, and management sees the work as it happens.',
    'As the company grows, the same team and the same plan grow with it: the IT is already in place for the next step.',
  ),
  metrics: [
    { value: '1', label: 'accountable partner for every IT need, from the network to the help desk' },
    { value: '15 min', label: 'response to critical issues under Advance+' },
    { value: '5', label: 'engineer visits a month: 3 scheduled + 2 on-call' },
  ],
  metaTitle: 'CAEFS case study: a complete IT department from day one | Charge+',
}

export const ar = {
  title: 'فريق تقنية المعلومات من اليوم الأول',
  client: 'CAEFS',
  metric: 'اليوم 1',
  metricLabel: 'فريق تقنية المعلومات منذ بداية الشركة',
  detail: `البنية التحتية للشبكة · الدعم الفني · إدارة تقنية المعلومات · دعم ${ADV}`,
  summary: `مع بداية شركة كريدي أجريكول مصر للحلول التمويلية (CAEFS) أصبحت ${CP} فريق تقنية المعلومات الخاص بها. بنينا البنية التحتية للشبكة وقسم تقنية المعلومات حولها، ونتولى كل شيء من هناك حتى الدعم اليومي ضمن خطة ${ADV}، لتحصل الشركة على تقنية معلومات احترافية بأقل تكلفة.`,
  challenge: rt(
    'rtl',
    'CAEFS (كريدي أجريكول مصر للحلول التمويلية) شركة تمويل. وأي شركة تمويل ناشئة تحتاج إلى تقنية معلومات موثوقة وآمنة من يومها الأول: شبكة يُعتمد عليها، وأجهزة جاهزة مع انضمام الموظفين، ومساعدة سريعة عند حدوث أي عطل.',
    'كان تأسيس قسم تقنية معلومات داخلي كامل منذ البداية سيستغرق وقتاً ويكلّف كثيراً. احتاجت CAEFS إلى قدرات قسم تقنية معلومات متكامل بتكلفة تناسب شركة في طور النمو.',
  ),
  solution: rt(
    'rtl',
    `أصبحت ${CP} فريق تقنية المعلومات لدى CAEFS منذ يوم بدء الشركة، وتولّت المسؤولية الكاملة:`,
    {
      ul: [
        'البنية التحتية للشبكة: تصميم وتنفيذ من الصفر، جاهزة للعمل من اليوم الأول.',
        'قسم تقنية معلومات مبني للشركة: الأنظمة والمعايير والإجراءات التي تحتاجها شركة تمويل، مُعدّة لتنمو مع الفريق.',
        'دعم شامل: شريك واحد لكل احتياجات تقنية المعلومات، من الشبكة حتى مشكلات كل مستخدم اليومية.',
        `اشتراك ${ADV}: 3 زيارات دورية وزيارتان عند الطلب شهرياً، ودعم عن بُعد غير محدود، واستجابة خلال 15 دقيقة للأعطال الحرجة، ومهندس في الموقع خلال 24 ساعة.`,
        `DPRS ضمن الخطة: رؤية مباشرة للأجهزة والتذاكر والتكاليف التي تديرها ${CP} لـ CAEFS.`,
      ],
    },
  ),
  results: rt(
    'rtl',
    'أصبح لدى CAEFS قسم تقنية معلومات موثوق يدعم كل جوانب العمل، دون تكلفة بنائه داخلياً. ولدى موظفيها فريق واحد مسؤول عن كل احتياجات تقنية المعلومات، وترى الإدارة العمل لحظة بلحظة.',
    'ومع نمو الشركة ينمو معها الفريق نفسه والخطة نفسها: تقنية المعلومات جاهزة للخطوة التالية.',
  ),
  metrics: [
    { value: '1', label: 'شريك مسؤول عن كل احتياجات تقنية المعلومات، من الشبكة حتى الدعم الفني' },
    { value: '15 دقيقة', label: `للاستجابة للأعطال الحرجة ضمن ${ADV}` },
    { value: '5', label: 'زيارات مهندس شهرياً: 3 دورية + 2 عند الطلب' },
  ],
  metaTitle: `دراسة حالة CAEFS: قسم تقنية معلومات متكامل من اليوم الأول | ${CP}`,
}

const metaDescription = (s: string) => (s.length <= 160 ? s : `${s.slice(0, 157).replace(/\s+\S*$/, '')}…`)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const exists = await payload.find({
    collection: 'case-studies',
    where: { slug: { equals: 'caefs' } },
    limit: 1,
    depth: 0,
    draft: true,
    req,
  } as never)
  if (exists.docs.length) return

  const idOf = async (collection: 'services' | 'industries' | 'clients', slug: string) =>
    ((await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, req } as never)).docs[0] as
      | { id: number; logo?: number | null }
      | undefined)

  const industry = (await idOf('industries', 'financial-services'))?.id ?? null
  const services = (
    await Promise.all(['managed-it', 'network', 'help-desk'].map((s) => idOf('services', s)))
  ).flatMap((d) => (d ? [d.id] : []))
  const clientLogo = (await idOf('clients', 'caefs'))?.logo ?? null
  const ctx = { disableRevalidate: true }

  const { metrics: enMetrics, metaTitle: enMeta, ...enFields } = en
  const created = (await payload.create({
    collection: 'case-studies',
    locale: 'en',
    data: {
      ...enFields,
      slug: 'caefs',
      generateSlug: false,
      industry,
      services,
      ...(clientLogo ? { clientLogo } : {}),
      featured: true,
      order: 6,
      isPlaceholder: false,
      publishedAt: new Date().toISOString(),
      metrics: enMetrics,
      meta: { title: enMeta, description: metaDescription(en.summary) },
      _status: 'published',
    },
    context: ctx,
    depth: 0,
    req,
  } as never)) as unknown as { id: number; metrics: { id: string }[]; meta?: Record<string, unknown> }

  const { metrics: arMetrics, metaTitle: arMeta, ...arFields } = ar
  await payload.update({
    collection: 'case-studies',
    id: created.id,
    locale: 'ar',
    data: {
      ...arFields,
      metrics: arMetrics.map((m, i) => ({ ...m, id: created.metrics[i].id })),
      meta: { ...created.meta, title: arMeta, description: metaDescription(ar.summary) },
      _status: 'published',
    },
    context: ctx,
    depth: 0,
    req,
  } as never)
  payload.logger.info(`caefs case study: added (id ${created.id}), EN + AR`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content migration: nothing is removed on rollback (delete the case study in /admin if needed).
}
