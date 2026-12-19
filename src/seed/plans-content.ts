/**
 * Support plans content, 20 Dec 2026 (English + Arabic): plan cards, "why step up" reasons and the
 * full comparison table. Real content, not placeholder.
 *
 * Sources: the Core+ / Advance+ / Prime+ sheets (Drive › Charge+ › Support Plans, July 2026), the
 * Core+ SLA in client proposals (MECG, Aug 2026), and the visit counts and faster Advance+/Prime+
 * response times the owner confirmed on 20 Dec 2026:
 *   Core+     2 scheduled + 2 on-call visits, P1 20 min, P2 60 min, on-site within 24 h
 *   Advance+  3 scheduled + 2 on-call visits, P1 15 min, P2 45 min, on-site within 24 h
 *   Prime+    4 scheduled + 4 on-call visits, P1 10 min, P2 30 min, on-site same business day
 *
 * Used by `npm run seed` (fresh database) and by the 20261220 plans migration (existing ones).
 */
import { dprsHighlight, dprsPlanFeature } from './dprs-content'
import { b, type Bi } from './helpers'

export type PlanSlug = 'core' | 'advance' | 'prime'
export const planSlugs: PlanSlug[] = ['core', 'advance', 'prime']

const LRM = '‎'
const text = (en: string, ar: string) => ({ text: b(en, ar) })

/** Card and plans-page copy per plan. Prices and names are unchanged and not set here. */
export const planDetails: Record<
  PlanSlug,
  {
    tagline: Bi
    audience: Bi
    description: Bi
    userLimit: number
    scheduledVisits: number
    onCallVisits: number
    criticalResponseMinutes: number
    highlights: { text: Bi }[]
    upgradeReasons: { text: Bi }[]
  }
> = {
  core: {
    tagline: b('Essential', 'الأساسية'),
    audience: b(
      'Up to 25 users · monthly or annual contract',
      'حتى 25 مستخدمًا · تعاقد شهري أو سنوي',
    ),
    description: b(
      'Offices of up to 25 people that want dependable, hands-on IT without hiring an IT team.',
      'للمكاتب حتى 25 موظفًا التي تريد دعمًا تقنيًا موثوقًا وحضورًا ميدانيًا دون تعيين فريق تقنية.',
    ),
    userLimit: 25,
    scheduledVisits: 2,
    onCallVisits: 2,
    criticalResponseMinutes: 20,
    highlights: [
      { text: dprsHighlight },
      text(
        '2 scheduled + 2 on-call engineer visits a month',
        'زيارتان دوريتان + زيارتان عند الطلب شهريًا',
      ),
      text(
        'Unlimited remote support, Sun–Thu 10:00–20:00',
        'دعم عن بُعد غير محدود، من الأحد إلى الخميس، 10 صباحًا حتى 8 مساءً',
      ),
      text('Critical issues answered within 20 minutes', 'الرد على الأعطال الحرجة خلال 20 دقيقة'),
      text(
        'Security, servers, backup, devices and surveillance managed',
        'إدارة الأمن والخوادم والنسخ الاحتياطي والأجهزة والمراقبة',
      ),
      text(
        'Help-desk ticketing and a WhatsApp group with our engineers',
        'نظام تذاكر دعم ومجموعة واتساب مع مهندسينا',
      ),
    ],
    upgradeReasons: [],
  },
  advance: {
    tagline: b('Proactive', 'الاستباقية'),
    audience: b('Up to 50 users · annual contract', 'حتى 50 مستخدمًا · تعاقد سنوي'),
    description: b(
      'Growing companies of 25 to 50 people that need more engineer time on site and faster answers.',
      'للشركات النامية من 25 إلى 50 موظفًا التي تحتاج وقتًا أطول لمهندسينا في الموقع وردًا أسرع.',
    ),
    userLimit: 50,
    scheduledVisits: 3,
    onCallVisits: 2,
    criticalResponseMinutes: 15,
    highlights: [
      { text: dprsHighlight },
      text(
        `Everything in Core+, for up to 50 users`,
        `كل ما في Core+${LRM}، لما يصل إلى 50 مستخدمًا`,
      ),
      text(
        '3 scheduled + 2 on-call engineer visits a month',
        '3 زيارات دورية + زيارتان عند الطلب شهريًا',
      ),
      text('Critical issues answered within 15 minutes', 'الرد على الأعطال الحرجة خلال 15 دقيقة'),
      text(
        'Standard requests answered within 45 minutes',
        'الرد على الطلبات العادية خلال 45 دقيقة',
      ),
      text('A lower cost per user than Core+', `تكلفة أقل لكل مستخدم من Core+${LRM}`),
    ],
    upgradeReasons: [
      text(
        'Twice the team: up to 50 users instead of 25',
        'ضعف حجم الفريق: حتى 50 مستخدمًا بدلًا من 25',
      ),
      text(
        'An extra scheduled engineer visit every month: 3 instead of 2',
        'زيارة دورية إضافية كل شهر: 3 بدلًا من 2',
      ),
      text(
        'Critical issues answered in 15 minutes instead of 20',
        'الرد على الأعطال الحرجة خلال 15 دقيقة بدلًا من 20',
      ),
      text(
        'Standard requests answered in 45 minutes instead of 60',
        'الرد على الطلبات العادية خلال 45 دقيقة بدلًا من 60',
      ),
      text('A lower cost per user when your team is full', 'تكلفة أقل لكل مستخدم عند اكتمال فريقك'),
    ],
  },
  prime: {
    tagline: b('White-glove', 'الخدمة المتكاملة'),
    audience: b('Up to 100 users · annual contract', 'حتى 100 مستخدم · تعاقد سنوي'),
    description: b(
      'Companies of 50 to 100 people, or any business where an hour of downtime costs real money.',
      'للشركات من 50 إلى 100 موظف، أو لأي نشاط تكلّفه ساعة توقف واحدة خسارة حقيقية.',
    ),
    userLimit: 100,
    scheduledVisits: 4,
    onCallVisits: 4,
    criticalResponseMinutes: 10,
    highlights: [
      { text: dprsHighlight },
      text(
        `Everything in Advance+, for up to 100 users`,
        `كل ما في Advance+${LRM}، لما يصل إلى 100 مستخدم`,
      ),
      text(
        '4 scheduled + 4 on-call engineer visits a month',
        '4 زيارات دورية + 4 زيارات عند الطلب شهريًا',
      ),
      text(
        'All-day remote support and priority on-call',
        'دعم عن بُعد طوال اليوم وأولوية في الزيارات الطارئة',
      ),
      text(
        'Critical issues in 10 minutes, on site the same business day',
        'الأعطال الحرجة خلال 10 دقائق، والحضور في نفس يوم العمل',
      ),
      text('Pro firewall and network management', 'إدارة احترافية لجدار الحماية والشبكة'),
      text(
        'Backup and cloud services, plus extra management support',
        'نسخ احتياطي وخدمات سحابية، مع دعم إداري إضافي',
      ),
    ],
    upgradeReasons: [
      text(
        'Remote support all day, not only on work days',
        'دعم عن بُعد طوال اليوم، وليس في أيام العمل فقط',
      ),
      text(
        '8 engineer visits a month instead of 5: 4 scheduled + 4 on-call',
        '8 زيارات شهريًا بدلًا من 5: 4 دورية + 4 عند الطلب',
      ),
      text(
        'Critical issues answered in 10 minutes, on site the same business day',
        'الرد على الأعطال الحرجة خلال 10 دقائق، والحضور في نفس يوم العمل',
      ),
      text(
        'Priority on-call: your emergencies go to the front of the queue',
        'أولوية في الزيارات الطارئة: طلباتك العاجلة في مقدمة الصف',
      ),
      text('Pro firewall and network management', 'إدارة احترافية لجدار الحماية والشبكة'),
      text(
        'Backup plus cloud services, and extra management support',
        'نسخ احتياطي مع خدمات سحابية، ودعم إداري إضافي',
      ),
      text(
        'Twice the team: up to 100 users instead of 50',
        'ضعف حجم الفريق: حتى 100 مستخدم بدلًا من 50',
      ),
    ],
  },
}

/* ------------------------------------------------------------------ Comparison table */

type Avail = 'included' | 'excluded' | [string, string]
const all: [Avail, Avail, Avail] = ['included', 'included', 'included']
const same = (en: string, ar: string): [Avail, Avail, Avail] => [
  [en, ar],
  [en, ar],
  [en, ar],
]

const VIS: [string, string] = ['Visits & response', 'الزيارات وسرعة الاستجابة']
const SUP: [string, string] = ['Support', 'الدعم']
const MGT: [string, string] = ['Management & security', 'الإدارة والأمن']
const REP: [string, string] = ['Visibility & benefits', 'المتابعة والمزايا']
const TRM: [string, string] = ['Plan terms', 'شروط الباقة']

const row = (
  group: [string, string],
  label: [string, string],
  values: [Avail, Avail, Avail],
  description?: [string, string],
) => ({ group, label, values, description })

const rows = [
  row(
    VIS,
    ['Scheduled engineer visits', 'زيارات المهندس الدورية'],
    [
      ['2 / month', '2 شهريًا'],
      ['3 / month', '3 شهريًا'],
      ['4 / month', '4 شهريًا'],
    ],
    ['Planned on-site maintenance and check-ups', 'صيانة وفحص دوري مخطط في موقعك'],
  ),
  row(
    VIS,
    ['On-call visits', 'زيارات عند الطلب'],
    [
      ['2 / month', '2 شهريًا'],
      ['2 / month', '2 شهريًا'],
      ['4 / month', '4 شهريًا'],
    ],
    ['An engineer on site when something breaks', 'مهندس في موقعك عند حدوث عطل'],
  ),
  row(
    VIS,
    ['Remote support', 'الدعم عن بُعد'],
    [
      ['Unlimited · Sun–Thu 10:00–20:00', 'غير محدود · الأحد إلى الخميس، 10 صباحًا حتى 8 مساءً'],
      ['Unlimited · Sun–Thu 10:00–20:00', 'غير محدود · الأحد إلى الخميس، 10 صباحًا حتى 8 مساءً'],
      ['Unlimited · all day', 'غير محدود · طوال اليوم'],
    ],
  ),
  row(
    VIS,
    ['Critical (P1) response', 'الاستجابة للأعطال الحرجة (P1)'],
    [
      ['Within 20 min', 'خلال 20 دقيقة'],
      ['Within 15 min', 'خلال 15 دقيقة'],
      ['Within 10 min', 'خلال 10 دقائق'],
    ],
    [
      'Business stopped: no internet, server or system down',
      'توقف العمل: انقطاع الإنترنت أو تعطل خادم أو نظام',
    ],
  ),
  row(
    VIS,
    ['Standard (P2) response', 'الاستجابة للطلبات العادية (P2)'],
    [
      ['Within 60 min', 'خلال 60 دقيقة'],
      ['Within 45 min', 'خلال 45 دقيقة'],
      ['Within 30 min', 'خلال 30 دقيقة'],
    ],
  ),
  row(
    VIS,
    ['On-site response', 'الحضور إلى الموقع'],
    [
      ['Within 24 hours', 'خلال 24 ساعة'],
      ['Within 24 hours', 'خلال 24 ساعة'],
      ['Same business day', 'في نفس يوم العمل'],
    ],
  ),
  row(VIS, ['Priority on-call', 'أولوية الزيارات الطارئة'], ['excluded', 'excluded', 'included']),
  row(SUP, ['Help-desk ticketing system', 'نظام تذاكر الدعم الفني'], all),
  row(SUP, ['WhatsApp group with our engineers', 'مجموعة واتساب مع مهندسينا'], all, [
    'Plus a phone line for urgent requests',
    'مع خط هاتفي للطلبات العاجلة',
  ]),
  row(SUP, ['Employee VIP support', 'دعم VIP للموظفين'], all),
  row(MGT, ['Security management', 'إدارة الأمن'], all),
  row(MGT, ['Server support', 'دعم الخوادم'], all),
  row(
    MGT,
    ['Data backup', 'النسخ الاحتياطي'],
    ['included', 'included', ['Backup + cloud services', 'نسخ احتياطي + خدمات سحابية']],
  ),
  row(MGT, ['Devices and printers', 'الأجهزة والطابعات'], all),
  row(MGT, ['Users and surveillance', 'المستخدمون وكاميرات المراقبة'], all),
  row(
    MGT,
    ['Pro firewall and network management', 'إدارة احترافية لجدار الحماية والشبكة'],
    ['excluded', 'excluded', 'included'],
  ),
  row(
    MGT,
    ['Pro and extra management support', 'دعم إداري احترافي وإضافي'],
    ['excluded', 'excluded', 'included'],
  ),
  row(REP, [dprsPlanFeature.label.en, dprsPlanFeature.label.ar], all, [
    dprsPlanFeature.description.en,
    dprsPlanFeature.description.ar,
  ]),
  row(REP, ['Live reporting dashboard', 'لوحة تقارير مباشرة'], all),
  row(REP, ['Network mapping and profiling', 'خريطة الشبكة وتوصيف الأصول'], all),
  row(REP, ['Annual infrastructure audit', 'مراجعة سنوية للبنية التحتية'], all, [
    'Full review with a roadmap for the year ahead',
    'مراجعة شاملة مع خطة للعام التالي',
  ]),
  row(REP, ['Technology consultations', 'استشارات تقنية'], all),
  row(REP, ['Discounted procurement', 'خصم على المشتريات'], all),
  row(
    TRM,
    ['Users', 'عدد المستخدمين'],
    [
      ['Up to 25', 'حتى 25'],
      ['Up to 50', 'حتى 50'],
      ['Up to 100', 'حتى 100'],
    ],
  ),
  row(
    TRM,
    ['Contract', 'التعاقد'],
    [
      ['Monthly or annual', 'شهري أو سنوي'],
      ['Annual', 'سنوي'],
      ['Annual', 'سنوي'],
    ],
  ),
  row(
    TRM,
    ['Hardware warranty', 'ضمان الأجهزة'],
    same('12 months new · 6 months refurbished', '12 شهرًا للجديد · 6 أشهر للمجدَّد'),
  ),
]

/** Comparison rows; `_values` are per plan in `planSlugs` order. */
export const planFeatureRows = rows.map((f, i) => ({
  // The DPRS row keeps its slug so the DPRS seed recognises it.
  slug: f.label[0] === dprsPlanFeature.label.en ? dprsPlanFeature.slug : `feature-${i + 1}`,
  order: (i + 1) * 10,
  group: b(...f.group),
  label: b(...f.label),
  ...(f.description ? { description: b(...f.description) } : {}),
  _values: f.values,
}))
