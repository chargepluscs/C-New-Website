/**
 * Software Integrated Solutions (19 Dec 2026): the "ERP & CRM Software" service becomes
 * "Software Integrated Solutions" (slug software-solutions; the old /services/erp-crm URLs
 * redirect), and the software catalogue is filled with its categories and items:
 *
 * - Websites: SFA, Breccia, Ventium Furniture
 * - Applications: (none yet; the category stays hidden until it has an item)
 * - CRM & ERP: Hygeia Desk, Gymie, Corporate Asset Manager
 * - Custom solutions: CPFM, Tech Office Agent, Odoo projects
 *
 * Items whose copy still needs confirming are marked PLACEHOLDER (noindex, not in the sitemap)
 * until an editor checks them. Logos and demo videos are added in the admin (Software).
 *
 *   npm run seed:software
 *
 * Safe to re-run: categories and items are matched by slug and their text is rewritten
 * (logos, videos, live links and anything not set here are kept).
 * Back up first: node scripts/backup-db.mjs <db file> <folder>
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { type Bi, b, brt, resolve, withIds } from './helpers'

const ctx = { disableRevalidate: true }
const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[software] ${m}`)

type Coll = 'services' | 'software-categories' | 'software'

/** Create or update (matched by slug) in English, then fill in Arabic on the same rows. */
async function upsert(collection: Coll, slug: string, data: Record<string, unknown>, matchSlugs = [slug]) {
  const found = await payload.find({
    collection,
    where: { slug: { in: matchSlugs } },
    locale: 'en',
    limit: 1,
    depth: 0,
    pagination: false,
  })
  const en = { ...(resolve(data, 'en') as object), slug }
  const doc = found.docs[0]
    ? await payload.update({ collection, id: found.docs[0].id, locale: 'en', data: en, context: ctx } as never)
    : await payload.create({ collection, locale: 'en', data: en, context: ctx } as never)
  const saved = doc as unknown as { id: number }
  await payload.update({
    collection,
    id: saved.id,
    locale: 'ar',
    data: withIds(resolve(data, 'ar'), saved),
    context: ctx,
  } as never)
  return saved.id
}

/* ------------------------------------------------------------------ The service */

const serviceId = await upsert(
  'services',
  'software-solutions',
  {
    title: b('Software Integrated Solutions', 'حلول البرمجيات المتكاملة'),
    summary: b(
      'We develop and implement integrated solutions, and build custom software to your needs: business systems, websites and integrations that work together.',
      'نطوّر وننفّذ حلولًا متكاملة، ونبني برمجيات مخصّصة حسب احتياجاتك: أنظمة أعمال ومواقع وتكاملات تعمل معًا.',
    ),
    icon: 'code',
    showSoftware: true,
    points: [
      { text: b('Our own business systems', 'أنظمة أعمال من تطويرنا') },
      { text: b('Websites and applications', 'مواقع وتطبيقات') },
      { text: b('Custom software and integrations', 'برمجيات مخصّصة وتكاملات') },
    ],
    body: brt(
      [
        'Off-the-shelf software rarely fits how a company really works. We develop and implement integrated solutions: our own systems for clinics, gyms and asset management, websites built and hosted for our clients, and custom software and integrations, including Odoo projects, built around your process.',
        'Below are the systems we built, the websites we delivered and the integrations running at our clients. Each one has its own page with a demo video.',
      ],
      [
        'نادرًا ما تناسب البرمجيات الجاهزة طريقة عمل الشركة فعلًا. نطوّر وننفّذ حلولًا متكاملة: أنظمتنا الخاصة للعيادات والصالات الرياضية وإدارة الأصول، ومواقع نبنيها ونستضيفها لعملائنا، وبرمجيات وتكاملات مخصّصة، منها مشروعات Odoo، مبنية حول طريقة عملك.',
        'تجد أدناه الأنظمة التي طوّرناها والمواقع التي سلّمناها والتكاملات التي تعمل لدى عملائنا، ولكل منها صفحة خاصة بها مع فيديو توضيحي.',
      ],
    ),
    included: [
      {
        title: b('Analysis & design', 'التحليل والتصميم'),
        body: b('We document your workflows and agree the scope before building anything.', 'نوثّق طريقة عملكم ونتفق على النطاق قبل بناء أي شيء.'),
      },
      {
        title: b('Development & integration', 'التطوير والتكامل'),
        body: b(
          'Custom software, websites and links between your systems, with your data migrated.',
          'برمجيات مخصّصة ومواقع وربط بين أنظمتك، مع نقل بياناتك.',
        ),
      },
      {
        title: b('Training & support', 'التدريب والدعم'),
        body: b(
          'Hands-on training per department, then support and updates from the same team.',
          'تدريب عملي لكل قسم، ثم دعم وتحديثات من الفريق نفسه.',
        ),
      },
    ],
  },
  ['software-solutions', 'erp-crm'],
)
log('service renamed: Software Integrated Solutions (/services/software-solutions)')

for (const locale of ['en', 'ar']) {
  const from = `/${locale}/services/erp-crm`
  await payload.delete({ collection: 'redirects', where: { from: { equals: from } }, context: ctx })
  await payload.create({
    collection: 'redirects',
    data: { from, to: { type: 'reference', reference: { relationTo: 'services', value: serviceId } } },
    context: ctx,
  })
}
log('redirects: /en|ar/services/erp-crm → software-solutions')

/* ------------------------------------------------------------------ Categories */

const categories: { slug: string; icon: string; title: Bi; description: Bi }[] = [
  {
    slug: 'websites',
    icon: 'globe',
    title: b('Websites', 'المواقع الإلكترونية'),
    description: b('Company websites we designed, built and host for our clients.', 'مواقع شركات صمّمناها وبنيناها ونستضيفها لعملائنا.'),
  },
  {
    slug: 'applications',
    icon: 'smartphone',
    title: b('Applications', 'التطبيقات'),
    description: b('Web and mobile applications built for a specific job.', 'تطبيقات ويب وموبايل مبنية لمهمة محددة.'),
  },
  {
    slug: 'crm-erp',
    icon: 'boxes',
    title: b('CRM & ERP', 'أنظمة CRM وERP'),
    description: b('Our own business systems, ready to set up for your company.', 'أنظمة أعمال من تطويرنا، جاهزة للإعداد لشركتك.'),
  },
  {
    slug: 'custom-solutions',
    icon: 'puzzle',
    title: b('Custom solutions', 'الحلول المخصّصة'),
    description: b(
      'Software and integrations built around one client’s process.',
      'برمجيات وتكاملات مبنية حول طريقة عمل عميل بعينه.',
    ),
  },
]
const catIds: Record<string, number> = {}
for (const [i, c] of categories.entries()) {
  catIds[c.slug] = await upsert('software-categories', c.slug, { ...c, order: (i + 1) * 10 })
}
log(`categories: ${categories.length}`)

/* ------------------------------------------------------------------ Items */

const clientId = async (name: string) =>
  (
    await payload.find({
      collection: 'clients',
      where: { name: { like: name } },
      locale: 'en',
      limit: 1,
      depth: 0,
      pagination: false,
    })
  ).docs[0]?.id
const studyId = async (slug: string) =>
  (await payload.find({ collection: 'case-studies', where: { slug: { equals: slug } }, limit: 1, depth: 0 })).docs[0]?.id

type Item = {
  slug: string
  category: string
  title: Bi
  summary: Bi
  features?: { title: Bi; body?: Bi }[]
  client?: number
  liveUrl?: string
  caseStudy?: number
  isPlaceholder: boolean
}

const items: Item[] = [
  /* ---- Websites */
  {
    slug: 'sfa-website',
    category: 'websites',
    title: b('SFA website', 'موقع SFA'),
    summary: b(
      'The website of Strategy Financial Advisors: built and hosted by Charge+, with forms that reach the right mailbox and news the SFA team publishes itself.',
      'موقع Strategy Financial Advisors: بنته Charge+ وتستضيفه، مع نماذج تصل إلى البريد الصحيح وأخبار ينشرها فريق SFA بنفسه.',
    ),
    features: [
      { title: b('Self-service publishing', 'نشر ذاتي'), body: b('News and insights with a draft-to-publish workflow.', 'أخبار ومقالات مع مسودات ونشر.') },
      { title: b('Dedicated hosting', 'استضافة مخصّصة'), body: b('Its own environment and IP, monitored by Charge+.', 'بيئة وعنوان IP خاصان بها تحت مراقبة Charge+.') },
      { title: b('Reliable enquiries', 'استفسارات موثوقة'), body: b('Validated forms with spam protection.', 'نماذج مُتحقق منها مع حماية من الرسائل المزعجة.') },
    ],
    client: await clientId('SFA'),
    liveUrl: 'https://strategyfa.com',
    caseStudy: await studyId('sfa'),
    isPlaceholder: false,
  },
  {
    slug: 'breccia-website',
    category: 'websites',
    title: b('Breccia International Logistics website', 'موقع بريشيا للخدمات اللوجستية الدولية'),
    summary: b(
      'The company website of Breccia International Logistics, presenting its logistics services to clients.',
      'الموقع الرسمي لبريشيا للخدمات اللوجستية الدولية، يعرض خدماتها اللوجستية للعملاء.',
    ),
    client: await clientId('Breccia'),
    liveUrl: 'https://breccia-log.com',
    isPlaceholder: true,
  },
  {
    slug: 'ventium-furniture-website',
    category: 'websites',
    title: b('Ventium Furniture website', 'موقع Ventium Furniture'),
    summary: b(
      'A website for Ventium Furniture that shows its furniture collections and brings enquiries straight to the sales team.',
      'موقع لـ Ventium Furniture يعرض تشكيلات الأثاث ويوصل الاستفسارات مباشرة إلى فريق المبيعات.',
    ),
    isPlaceholder: true,
  },
  /* ---- CRM & ERP */
  {
    slug: 'hygeia-desk',
    category: 'crm-erp',
    title: b('Hygeia Desk', 'Hygeia Desk'),
    summary: b(
      'A clinic management system by Charge+: patients, appointments and records in one place.',
      'نظام لإدارة العيادات من Charge+: المرضى والمواعيد والسجلات في مكان واحد.',
    ),
    isPlaceholder: true,
  },
  {
    slug: 'gymie',
    category: 'crm-erp',
    title: b('Gymie', 'Gymie'),
    summary: b(
      'A gym management system by Charge+: members, subscriptions and attendance in one place.',
      'نظام لإدارة الصالات الرياضية من Charge+: الأعضاء والاشتراكات والحضور في مكان واحد.',
    ),
    isPlaceholder: true,
  },
  {
    slug: 'corporate-asset-manager',
    category: 'crm-erp',
    title: b('Corporate Asset Manager', 'Corporate Asset Manager'),
    summary: b(
      'Tracks every company asset, who holds it, its warranty and its history, so nothing goes missing.',
      'يتابع كل أصل من أصول الشركة: مع مَن، وضمانه، وتاريخه، حتى لا يضيع شيء.',
    ),
    isPlaceholder: true,
  },
  /* ---- Custom solutions */
  {
    slug: 'cpfm',
    category: 'custom-solutions',
    title: b('CPFM (C+ Finger Manager)', 'CPFM (C+ Finger Manager)'),
    summary: b(
      'Fingerprint attendance for every site, managed from head office: ZKTeco terminals connect to one ADMS server over 5G routers, with no landlines and no VPN.',
      'حضور بالبصمة لكل المواقع يُدار من المقر الرئيسي: تتصل أجهزة ZKTeco بخادم ADMS واحد عبر راوترات 5G، دون خطوط أرضية ودون VPN.',
    ),
    features: [
      { title: b('Every site, one server', 'كل المواقع وخادم واحد'), body: b('All terminals managed from head office.', 'كل الأجهزة تُدار من المقر الرئيسي.') },
      { title: b('Over 5G', 'عبر 5G'), body: b('No landlines and no VPN at the sites.', 'دون خطوط أرضية ودون VPN في المواقع.') },
      { title: b('Live at clients', 'يعمل لدى عملائنا'), body: b('Running at Euronox and Malaz Consumer Finance.', 'يعمل لدى Euronox وملاذ للتمويل الاستهلاكي.') },
    ],
    caseStudy: await studyId('cpfm'),
    isPlaceholder: false,
  },
  {
    slug: 'tech-office-agent',
    category: 'custom-solutions',
    title: b('Tech Office Agent', 'Tech Office Agent'),
    summary: b(
      'A custom assistant built by Charge+ for a client’s technical office team.',
      'مساعد مخصّص طوّرته Charge+ لفريق المكتب الفني لدى أحد العملاء.',
    ),
    isPlaceholder: true,
  },
  {
    slug: 'odoo-projects',
    category: 'custom-solutions',
    title: b('Odoo projects', 'مشروعات Odoo'),
    summary: b(
      'Odoo set up and extended around how our clients work: sales, purchasing, inventory and accounting, with data migration and training.',
      'إعداد Odoo وتطويره وفق طريقة عمل عملائنا: المبيعات والمشتريات والمخزون والحسابات، مع نقل البيانات والتدريب.',
    ),
    isPlaceholder: true,
  },
]

for (const [i, item] of items.entries()) {
  const { category, client, caseStudy, liveUrl, ...rest } = item
  await upsert('software', item.slug, {
    ...rest,
    category: catIds[category],
    ...(client ? { client } : {}),
    ...(caseStudy ? { caseStudy } : {}),
    ...(liveUrl ? { liveUrl } : {}),
    order: (i + 1) * 10,
  })
}
log(`software: ${items.length} (${items.filter((i) => i.isPlaceholder).length} marked PLACEHOLDER)`)
process.exit(0)
