/**
 * PLACEHOLDER seed content (EN + AR) so every page renders before Charge+ supplies real copy.
 * The homepage copy comes from Phase 1 (phase1-content.*.json); everything else here was
 * written for layout and must be reviewed, replaced or approved — see the hand-over note.
 * Arabic needs a native-speaker review.
 */
import { planDetails, planFeatureRows } from './plans-content'
import ar1 from './phase1-content.ar.json'
import en1 from './phase1-content.en.json'
import { b, type Bi, brt } from './helpers'

const CP = '⁦Charge+⁩'

type P1 = typeof en1
const both = <K extends keyof P1>(ns: K) => ({ en: en1[ns], ar: (ar1 as P1)[ns] })

/* ------------------------------------------------------------------ Services */

const S = both('Services').en.items
const SA = both('Services').ar.items
type ServiceId = keyof typeof S

/** PQC Armor by our partner QuantaCrypto: a row of the Cybersecurity & Data Protection service's "What's included". */
export const pqcArmorIncluded: [[string, string], [string, string]] = [
  [
    'PQC Armor: quantum-safe readiness',
    'With our partner QuantaCrypto: a full inventory of where your cryptography is used, what is at risk from quantum computers, and a migration plan mapped to CBE, Egypt NQTS and other regulations. Nothing is installed on your systems.',
  ],
  [
    'PQC Armor: الجاهزية لعصر الحوسبة الكمية',
    'بالشراكة مع QuantaCrypto: حصر كامل لأماكن استخدام التشفير لديك، وما المعرّض منها لخطر الحواسيب الكمية، وخطة انتقال متوافقة مع متطلبات البنك المركزي المصري والاستراتيجية الوطنية المصرية وغيرها من اللوائح. دون تثبيت أي شيء على أنظمتك.',
  ],
]

/** The same, as a key point (in phase1-content.*.json too, for a fresh seed). */
export const pqcArmorPoint: [string, string] = ['Post-quantum readiness (PQC Armor)', 'الجاهزية لعصر الحوسبة الكمية (PQC Armor)']

// Extra copy per service: points (for non-featured ones), body, "what's included".
const serviceExtra: Record<
  ServiceId,
  {
    points?: [string, string][]
    body: [string[], string[]]
    included: [[string, string], [string, string]][]
  }
> = {
  'managed-it': {
    body: [
      [
        'Most growing companies don’t need a full in-house IT department. They need one partner who knows every device, every account and every cable, and who is accountable when something breaks.',
        { h2: 'How it works' } as never,
        'We start with a free assessment, document everything you have, fix the urgent risks, then run your IT day to day under a monthly plan with clear response times.',
      ],
      [
        'معظم الشركات النامية لا تحتاج إلى قسم تقنية معلومات داخلي كامل، بل إلى شريك واحد يعرف كل جهاز وكل حساب وكل كابل، ويتحمّل المسؤولية عند حدوث أي عطل.',
        { h2: 'كيف نعمل' } as never,
        'نبدأ بتقييم مجاني، ونوثّق كل ما لديك، ونعالج المخاطر العاجلة، ثم ندير تقنيتك يومًا بيوم ضمن باقة شهرية بأوقات استجابة واضحة.',
      ],
    ],
    included: [
      [['Help desk', 'One number and one portal for every IT request, with tracked tickets.'], ['مكتب الدعم الفني', 'رقم واحد وبوابة واحدة لكل طلبات التقنية، مع تذاكر يمكن متابعتها.']],
      [['On-site engineers', 'Scheduled visits plus call-outs when something needs hands on.'], ['مهندسون في موقعك', 'زيارات مجدولة وزيارات طارئة عندما يحتاج الأمر إلى تدخل مباشر.']],
      [['Monitoring & patching', 'Servers, PCs and network devices watched and updated around the clock.'], ['المراقبة والتحديثات', 'مراقبة الخوادم والأجهزة ومعدات الشبكة وتحديثها على مدار الساعة.']],
      [['Reports & roadmap', 'A monthly report and a yearly IT plan your management can budget for.'], ['التقارير وخطة العمل', 'تقرير شهري وخطة تقنية سنوية يمكن للإدارة بناء الميزانية عليها.']],
    ],
  },
  cybersecurity: {
    body: [
      [
        'Attackers target small and mid-sized companies because they expect weaker defences. We put the controls that stop real incidents in place, in the right order, at a cost that makes sense for your size.',
        { h2: 'Where we start' } as never,
        'Email and backups first: they cause most of the damage we see. Then endpoints, the firewall, and the habits of your team.',
      ],
      [
        'يستهدف المهاجمون الشركات الصغيرة والمتوسطة لأنهم يتوقعون حماية أضعف. نطبّق الضوابط التي تمنع الحوادث الحقيقية، بالترتيب الصحيح، وبتكلفة تناسب حجم شركتك.',
        { h2: 'من أين نبدأ' } as never,
        'نبدأ بالبريد الإلكتروني والنسخ الاحتياطي، فهما مصدر معظم الأضرار التي نراها. ثم الأجهزة والجدار الناري وعادات فريقك.',
      ],
    ],
    included: [
      [['Firewall & VPN', 'Next-generation firewalls configured, monitored and kept up to date.'], ['الجدار الناري والشبكة الخاصة', 'جدران حماية حديثة مُعدّة ومراقبة ومحدّثة باستمرار.']],
      [['Endpoint protection', 'EDR on every laptop and server, with alerts handled by our team.'], ['حماية الأجهزة', 'حماية متقدمة على كل جهاز وخادم، ويتعامل فريقنا مع التنبيهات.']],
      [['Email security', 'SPF, DKIM, DMARC, filtering and phishing awareness for your staff.'], ['أمن البريد الإلكتروني', 'إعداد SPF وDKIM وDMARC والتصفية، وتوعية الموظفين بالتصيّد.']],
      [['Backup & recovery', 'Backups that are tested, not just scheduled.'], ['النسخ الاحتياطي والاستعادة', 'نسخ احتياطية يتم اختبارها فعلًا، لا مجرد جدولتها.']],
      pqcArmorIncluded,
    ],
  },
  network: {
    points: [
      ['Structured cabling', 'تمديدات كابلات منظمة'],
      ['Business Wi-Fi', 'شبكات واي فاي للشركات'],
      ['Site-to-site links', 'ربط الفروع'],
    ],
    body: [
      ['A slow or unstable network makes every other system look broken. We design, install and document networks that stay fast as you grow, from one floor to several sites.'],
      ['الشبكة البطيئة أو غير المستقرة تجعل كل الأنظمة الأخرى تبدو معطّلة. نصمم الشبكات ونركّبها ونوثّقها لتبقى سريعة مع نمو شركتك، من طابق واحد إلى عدة مواقع.'],
    ],
    included: [
      [['Survey & design', 'Floor plans, rack layouts and a bill of materials before any drilling.'], ['المعاينة والتصميم', 'مخططات الطوابق وتوزيع الكبائن وقائمة المواد قبل أي تنفيذ.']],
      [['Installation', 'Labelled cabling, switches, access points and firewalls, tested on handover.'], ['التركيب', 'كابلات مرقّمة ومحوّلات ونقاط وصول وجدران حماية، مع اختبار عند التسليم.']],
      [['Documentation', 'Diagrams and passwords handed over, so you are never locked in.'], ['التوثيق', 'نسلّمك المخططات وكلمات المرور حتى لا تكون مقيّدًا بنا.']],
    ],
  },
  surveillance: {
    points: [
      ['IP cameras & NVRs', 'كاميرات IP وأجهزة تسجيل'],
      ['Access control', 'أنظمة التحكم في الدخول'],
      ['Remote viewing', 'المشاهدة عن بُعد'],
    ],
    body: [
      ['We plan camera coverage around what you actually need to see, choose recorders with the right storage, and set up secure remote viewing on your phone.'],
      ['نخطط لتغطية الكاميرات بناءً على ما تحتاج فعلًا إلى رؤيته، ونختار أجهزة تسجيل بالسعة المناسبة، ونجهّز مشاهدة آمنة عن بُعد على هاتفك.'],
    ],
    included: [
      [['Coverage plan', 'Camera positions and angles agreed before installation.'], ['خطة التغطية', 'نتفق على أماكن الكاميرات وزواياها قبل التركيب.']],
      [['Installation & setup', 'Cameras, NVRs, cabling and secure remote access.'], ['التركيب والإعداد', 'الكاميرات وأجهزة التسجيل والكابلات والوصول الآمن عن بُعد.']],
      [['Maintenance', 'Health checks so a dead camera is found before you need its footage.'], ['الصيانة', 'فحوصات دورية لاكتشاف أي كاميرا معطلة قبل أن تحتاج إلى تسجيلاتها.']],
    ],
  },
  'help-desk': {
    points: [
      ['One number for IT', 'رقم واحد للتقنية'],
      ['Tracked tickets', 'تذاكر يمكن متابعتها'],
      ['Remote and on-site', 'عن بُعد وفي الموقع'],
    ],
    body: [
      ['Your team reports a problem once, by phone, WhatsApp or the client portal, and follows the ticket until it is solved. Managers see response times and recurring issues every month.'],
      ['يبلّغ فريقك عن المشكلة مرة واحدة، بالهاتف أو واتساب أو بوابة العملاء، ويتابع التذكرة حتى تُحل. وتطّلع الإدارة كل شهر على أوقات الاستجابة والمشكلات المتكررة.'],
    ],
    included: [
      [['Remote support', 'Most issues fixed in minutes over a secure remote session.'], ['الدعم عن بُعد', 'حل معظم المشكلات في دقائق عبر جلسة آمنة عن بُعد.']],
      [['Client portal', 'Open, follow and rate tickets in our client help desk.'], ['بوابة العملاء', 'افتح التذاكر وتابعها وقيّمها عبر بوابة الدعم الخاصة بالعملاء.']],
      [['User onboarding', 'New starters get a ready laptop, accounts and access on day one.'], ['تجهيز الموظفين الجدد', 'جهاز جاهز وحسابات وصلاحيات للموظف الجديد من أول يوم.']],
    ],
  },
  'call-center': {
    points: [
      ['IP telephony', 'الاتصالات عبر الإنترنت'],
      ['Agent workstations', 'محطات عمل الموظفين'],
      ['Call recording & reports', 'تسجيل المكالمات والتقارير'],
    ],
    body: [
      ['From ten seats to a full floor, we deliver the telephony, network and workstations a contact center needs, and keep them running during every shift.'],
      ['من عشرة مقاعد إلى طابق كامل، نوفّر أنظمة الاتصالات والشبكة ومحطات العمل التي يحتاجها مركز الاتصال، ونحافظ على تشغيلها في كل وردية.'],
    ],
    included: [
      [['Telephony platform', 'IP PBX or cloud contact-center software, configured for your queues.'], ['منصة الاتصالات', 'سنترال IP أو برنامج سحابي لمراكز الاتصال، مُعدّ وفق طوابير الاتصال لديك.']],
      [['Seats & headsets', 'Workstations, headsets and network sized for voice quality.'], ['المقاعد والسماعات', 'محطات عمل وسماعات وشبكة مصممة لجودة الصوت.']],
      [['Go-live support', 'Engineers on site for the first days of operation.'], ['دعم بدء التشغيل', 'مهندسون في الموقع خلال الأيام الأولى للتشغيل.']],
    ],
  },
  'erp-crm': {
    points: [
      ['Odoo implementation', 'تطبيق نظام Odoo'],
      ['Data migration', 'نقل البيانات'],
      ['Training & support', 'التدريب والدعم'],
    ],
    body: [
      ['We set up Odoo and business systems around how your company really works: sales, purchasing, inventory, accounting and help desk, with training for your team.'],
      ['نُعدّ نظام Odoo وأنظمة الأعمال وفق طريقة عمل شركتك فعلًا: المبيعات والمشتريات والمخزون والحسابات والدعم الفني، مع تدريب فريقك.'],
    ],
    included: [
      [['Process mapping', 'We document your workflows before configuring anything.'], ['تحليل الإجراءات', 'نوثّق طريقة عملكم قبل إعداد أي شيء.']],
      [['Setup & migration', 'Modules configured and your existing data imported.'], ['الإعداد ونقل البيانات', 'إعداد الوحدات واستيراد بياناتك الحالية.']],
      [['Training', 'Hands-on sessions per department, in Arabic or English.'], ['التدريب', 'جلسات عملية لكل قسم بالعربية أو الإنجليزية.']],
    ],
  },
  maintenance: {
    points: [
      ['Our own service center', 'مركز صيانة خاص بنا'],
      ['Chip-level motherboard repair', 'إصلاح اللوحة الأم حتى مستوى الشرائح'],
      ['Spare parts with warranty', 'قطع غيار مع ضمان'],
    ],
    body: [
      [
        'Charge+ runs its own service center. Our engineers repair computers, laptops, printers, monitors and servers, from the frame and power supply down to motherboard chipsets and micro-chip repair, instead of simply replacing the whole unit.',
        'We supply the spare parts, assemble and test every device before it goes back to you, and every repair carries our warranty. Scheduled visits and an asset register keep the rest of your hardware and software healthy.',
        'Trusted by Hassan Allam Sporting Club and Hyde Park Sporting Club.',
      ],
      [
        'تمتلك Charge+ مركز صيانة خاصًا بها. يُصلح مهندسونا أجهزة الكمبيوتر واللابتوب والطابعات والشاشات والخوادم، من الهيكل ومزوّد الطاقة وحتى شرائح اللوحة الأم وإصلاح الشرائح الدقيقة، بدلًا من استبدال الجهاز بالكامل.',
        'نوفّر قطع الغيار، ونجمّع كل جهاز ونختبره قبل تسليمه إليك، وكل إصلاح مشمول بضماننا. وتحافظ الزيارات المجدولة وسجل الأصول على سلامة باقي أجهزتك وبرمجياتك.',
        'موثوق من نادي حسن علام الرياضي ونادي هايد بارك الرياضي.',
      ],
    ],
    included: [
      [['In-house service center', 'Our own workshop and engineers, so repairs are not sent to third parties.'], ['مركز صيانة داخلي', 'ورشة ومهندسون تابعون لنا، فلا تُرسل الإصلاحات إلى جهات أخرى.']],
      [['Chip-level repair', 'Motherboard chipsets and micro-chips repaired on computers, printers, monitors and servers.'], ['إصلاح على مستوى الشرائح', 'إصلاح شرائح اللوحة الأم والشرائح الدقيقة في أجهزة الكمبيوتر والطابعات والشاشات والخوادم.']],
      [['Spare parts & assembly', 'Quality spare parts supplied, fitted and tested before the device is returned.'], ['قطع الغيار والتجميع', 'نوفّر قطع غيار عالية الجودة ونركّبها ونختبرها قبل إعادة الجهاز.']],
      [['Preventive maintenance', 'Scheduled cleaning, updates and health checks, with every device and licence in one register.'], ['الصيانة الوقائية', 'تنظيف وتحديثات وفحوصات وفق جدول، مع تسجيل كل جهاز وترخيص في سجل واحد.']],
      [['Warranty on every repair', 'The highest quality work, backed by our warranty on parts and labour.'], ['ضمان على كل إصلاح', 'أعلى جودة في العمل، مع ضماننا على القطع والمصنعية.']],
    ],
  },
}

// Order fills the 4-column bento without gaps (lg = 2×2, wide = 2×1).
const serviceLayout: { id: ServiceId; icon: string; size: 'sm' | 'wide' | 'lg'; featured?: boolean }[] = [
  { id: 'managed-it', icon: 'server', size: 'lg', featured: true },
  { id: 'network', icon: 'network', size: 'wide' },
  { id: 'help-desk', icon: 'headset', size: 'sm' },
  { id: 'call-center', icon: 'phone', size: 'sm' },
  { id: 'surveillance', icon: 'cctv', size: 'wide' },
  { id: 'cybersecurity', icon: 'shield', size: 'lg', featured: true },
  { id: 'erp-crm', icon: 'boxes', size: 'sm' },
  { id: 'maintenance', icon: 'wrench', size: 'sm' },
]

export const services = serviceLayout.map((s, i) => {
  const en = S[s.id] as { title: string; body: string; points?: string[] }
  const ar = SA[s.id] as { title: string; body: string; points?: string[] }
  const x = serviceExtra[s.id]
  const points = en.points
    ? en.points.map((p, j) => b(p, ar.points![j]!))
    : (x.points ?? []).map(([e, a]) => b(e, a))
  return {
    slug: s.id,
    order: (i + 1) * 10,
    icon: s.icon,
    size: s.size,
    featured: Boolean(s.featured),
    title: b(en.title, ar.title),
    summary: b(en.body, ar.body),
    points: points.map((text) => ({ text })),
    body: brt(x.body[0] as never, x.body[1] as never),
    included: x.included.map(([e, a]) => ({ title: b(e[0], a[0]), body: b(e[1], a[1]) })),
  }
})

/* ------------------------------------------------------------------ Industries */

const I = both('Industries')
type IndustryId = keyof typeof I.en.items

const industryExtra: Record<
  IndustryId,
  { icon: string; services: ServiceId[]; body: [string, string]; challenges: [[string, string], [string, string]][] }
> = {
  manufacturing: {
    icon: 'factory',
    services: ['network', 'surveillance', 'erp-crm', 'maintenance'],
    body: [
      'Factories run on shifts, deadlines and machines that can’t wait for IT. We connect production floors, warehouses and offices, cover them with cameras, and keep the ERP that ties it all together running.',
      'تعمل المصانع بنظام الورديات والمواعيد النهائية وآلات لا تنتظر قسم التقنية. نربط خطوط الإنتاج والمخازن والمكاتب، ونغطيها بالكاميرات، ونحافظ على تشغيل نظام ERP الذي يربط كل ذلك.',
    ],
    challenges: [
      [['Wide, harsh sites', 'Networks and Wi-Fi that reach every corner of the plant and warehouse.'], ['مواقع واسعة وبيئة صعبة', 'شبكات وواي فاي تصل إلى كل ركن في المصنع والمخزن.']],
      [['Loss and safety', 'Camera coverage of gates, lines and stores, viewable from anywhere.'], ['الفاقد والسلامة', 'تغطية بالكاميرات للبوابات والخطوط والمخازن مع مشاهدة من أي مكان.']],
      [['Stock you can trust', 'ERP set up so inventory, purchasing and production agree.'], ['مخزون يمكن الوثوق به', 'نظام ERP يجعل المخزون والمشتريات والإنتاج متطابقة.']],
    ],
  },
  medical: {
    icon: 'medical',
    services: ['managed-it', 'cybersecurity', 'surveillance', 'maintenance'],
    body: [
      'Clinics, labs and medical suppliers need systems that are always available and patient data that stays private. We run and protect the IT behind them, with backups that are tested.',
      'تحتاج العيادات والمعامل وموردو المستلزمات الطبية إلى أنظمة متاحة دائمًا وبيانات مرضى محمية. ندير التقنية التي تقف خلفها ونحميها، مع نسخ احتياطية يتم اختبارها.',
    ],
    challenges: [
      [['Always-on systems', 'Monitoring and quick response so devices and software stay available.'], ['أنظمة تعمل دائمًا', 'مراقبة واستجابة سريعة لتبقى الأجهزة والبرامج متاحة.']],
      [['Private data', 'Access control, encryption and backups for sensitive records.'], ['خصوصية البيانات', 'التحكم في الصلاحيات والتشفير والنسخ الاحتياطي للسجلات الحساسة.']],
      [['Fast deployments', 'New branches and equipment rolled out with minimal downtime.'], ['تجهيز سريع', 'افتتاح فروع جديدة وتركيب معدات بأقل توقف ممكن.']],
    ],
  },
  'call-centers': {
    icon: 'headset',
    services: ['call-center', 'network', 'help-desk', 'managed-it'],
    body: [
      'Every minute of downtime is calls lost. We build contact centers with telephony, networks and workstations engineered for voice quality, and support them shift by shift.',
      'كل دقيقة توقف تعني مكالمات ضائعة. نبني مراكز الاتصال بأنظمة اتصالات وشبكات ومحطات عمل مصممة لجودة الصوت، وندعمها في كل وردية.',
    ],
    challenges: [
      [['Voice quality', 'Networks designed and tested for clear calls at peak load.'], ['جودة الصوت', 'شبكات مصممة ومختبرة لمكالمات واضحة في أوقات الذروة.']],
      [['Fast ramp-up', 'New seats live in days, not months.'], ['توسّع سريع', 'تشغيل مقاعد جديدة في أيام لا شهور.']],
      [['Round-the-clock support', 'Help when your shifts need it, not just office hours.'], ['دعم على مدار الساعة', 'مساعدة وقت ما تحتاجها ورديات العمل، لا في ساعات المكتب فقط.']],
    ],
  },
  contracting: {
    icon: 'hardHat',
    services: ['network', 'surveillance', 'managed-it', 'help-desk'],
    body: [
      'Contractors open and close site offices with every project. We set up head office and site IT quickly, connect sites securely, and move cameras and equipment when the project moves.',
      'تفتح شركات المقاولات مكاتب مواقع وتغلقها مع كل مشروع. نجهّز تقنية المقر الرئيسي والمواقع بسرعة، ونربط المواقع بأمان، وننقل الكاميرات والمعدات مع انتقال المشروع.',
    ],
    challenges: [
      [['Temporary sites', 'Site offices online in days, with connectivity that travels.'], ['مواقع مؤقتة', 'تشغيل مكاتب المواقع خلال أيام باتصال يمكن نقله.']],
      [['Site security', 'Cameras and remote viewing for materials and equipment.'], ['تأمين المواقع', 'كاميرات ومشاهدة عن بُعد لحماية المواد والمعدات.']],
      [['Head office control', 'Central IT management for every project and team.'], ['إدارة مركزية', 'إدارة تقنية مركزية لكل المشروعات والفرق.']],
    ],
  },
}

export const industries = (Object.keys(industryExtra) as IndustryId[]).map((id, i) => {
  const x = industryExtra[id]
  return {
    slug: id,
    order: (i + 1) * 10,
    icon: x.icon,
    title: b(I.en.items[id].title, I.ar.items[id].title),
    summary: b(I.en.items[id].body, I.ar.items[id].body),
    body: brt([x.body[0]], [x.body[1]]),
    challenges: x.challenges.map(([e, a]) => ({ title: b(e[0], a[0]), body: b(e[1], a[1]) })),
    _services: x.services,
  }
})

/* ------------------------------------------------------------------ Testimonials */

// None seeded: the placeholder quotes were invented and attributed to real clients (removed
// 2026-12-18). Add real, approved client quotes in the admin; the homepage block stays hidden until then.
export const testimonials: { slug: string; order: number; quote: Bi; name: Bi; company: Bi }[] = []

/* ------------------------------------------------------------------ Case studies */

const C = both('CaseStudies')
type CaseId = keyof typeof C.en.items

const caseExtra: Record<
  CaseId,
  {
    industry?: IndustryId
    services: ServiceId[]
    logo?: string
    testimonial?: number
    summary: [string, string]
    challenge: [string, string]
    solution: [string, string]
    results: [string, string]
    metrics: [[string, string], [string, string]][]
  }
> = {
  rmg: {
    industry: 'contracting',
    services: ['managed-it', 'help-desk'],
    logo: 'rmg',
    summary: [
      'RMG Group replaced ad-hoc IT fixes with a fully managed setup and saved more than the cost of an in-house hire.',
      'استبدلت مجموعة RMG الإصلاحات العشوائية بإدارة تقنية متكاملة، ووفّرت أكثر من تكلفة توظيف موظف تقنية داخلي.',
    ],
    challenge: [
      'Unlabelled cabling, shared passwords and no one accountable: every problem took days to solve and the same issues kept coming back.',
      'كابلات غير مرقّمة وكلمات مرور مشتركة ولا أحد مسؤول: كانت كل مشكلة تستغرق أيامًا لحلها، وتتكرر المشكلات نفسها.',
    ],
    solution: [
      'We documented every device and account, rebuilt the network, introduced a help desk with tracked tickets and scheduled on-site visits.',
      'وثّقنا كل جهاز وحساب، وأعدنا بناء الشبكة، وأطلقنا مكتب دعم بتذاكر قابلة للمتابعة مع زيارات ميدانية مجدولة.',
    ],
    results: [
      'Stable systems, predictable monthly cost and a management team that finally sees where the IT budget goes.',
      'أنظمة مستقرة وتكلفة شهرية متوقعة، وإدارة ترى أخيرًا أين تذهب ميزانية التقنية.',
    ],
    metrics: [
      [['95%', 'uptime'], ['95%', 'نسبة التشغيل']],
      [['37', 'computers managed'], ['37', 'جهاز كمبيوتر تحت الإدارة']],
      [['28', 'users supported'], ['28', 'مستخدمًا ندعمهم']],
    ],
  },
  evaco: {
    industry: 'manufacturing',
    services: ['surveillance'],
    logo: 'evaco',
    summary: [
      'Evaco brought 77 IP cameras across five plant zones onto one platform, adding 45 new ones in ten days, with remote viewing for management.',
      'جمعت Evaco عدد 77 كاميرا IP في مناطق المصنع الخمس على منصة واحدة، بإضافة 45 كاميرا جديدة خلال عشرة أيام، مع مشاهدة عن بُعد للإدارة.',
    ],
    challenge: [
      'Large production halls and stores with blind spots, and an old analogue system nobody could view remotely.',
      'صالات إنتاج ومخازن كبيرة بها مناطق غير مغطاة، ونظام تناظري قديم لا يمكن مشاهدته عن بُعد.',
    ],
    solution: [
      'A coverage plan agreed with the plant team, 45 new IP cameras joined to the 32 from phase 1, dual NVRs, and secure mobile viewing.',
      'خطة تغطية متفق عليها مع فريق المصنع، و45 كاميرا IP جديدة مدمجة مع كاميرات المرحلة الأولى الـ 32، وجهازا تسجيل، ومشاهدة آمنة من الهاتف.',
    ],
    results: [
      'Full coverage of lines, gates and stores, delivered in ten working days without stopping production.',
      'تغطية كاملة للخطوط والبوابات والمخازن، خلال عشرة أيام عمل دون إيقاف الإنتاج.',
    ],
    metrics: [
      [['10 days', 'from survey to handover'], ['10 أيام', 'من المعاينة إلى التسليم']],
      [['3', 'control stations, live at once'], ['3', 'محطات تحكم تعمل في الوقت نفسه']],
    ],
  },
  euronox: {
    industry: 'manufacturing',
    services: ['network', 'managed-it'],
    logo: 'euronox',
    summary: [
      'Euronox went from no network, firewall or IT support to a secure, fully managed setup, with every outdoor site connected to its head office, in under ten days.',
      'انتقلت Euronox من غياب الشبكة وجدار الحماية والدعم الفني إلى بنية آمنة ومُدارة بالكامل، تربط كل مواقعها الخارجية بالمقر الرئيسي، في أقل من عشرة أيام.',
    ],
    challenge: [
      'A growing manufacturer with a Cairo head office and teams on outdoor sites, and no network, domain, firewall or IT support.',
      'شركة تصنيع تنمو، لها مقر رئيسي في القاهرة وفرق في مواقع خارجية، دون شبكة أو نطاق أو جدار حماية أو دعم فني.',
    ],
    solution: [
      'A full build in Cairo: firewall, servers, domain, file shares and backup, with VPN linking every outdoor site to the head office.',
      'بناء كامل في القاهرة: جدار حماية وخوادم ونطاق ومجلدات مشاركة ونسخ احتياطي، مع VPN يربط كل المواقع الخارجية بالمقر الرئيسي.',
    ],
    results: [
      'Live in under ten days, then managed by Charge+ from day one with monitoring and monthly reports.',
      'تشغيل كامل في أقل من عشرة أيام، ثم إدارة Charge+ من اليوم الأول بالمراقبة والتقارير الشهرية.',
    ],
    metrics: [
      [['1', 'network linking every outdoor site to head office'], ['1', 'شبكة تربط كل المواقع الخارجية بالمقر الرئيسي']],
      [['99%+', 'network uptime since go-live'], ['99%+', 'نسبة تشغيل الشبكة منذ التسليم']],
    ],
  },
  'canon-medical': {
    industry: 'medical',
    services: ['surveillance'],
    logo: 'canon-medical',
    summary: [
      'Canon Medical’s 32 analog cameras were replaced with HD IP cameras in a single 12-hour shift with zero downtime, alongside 30+ laptops supplied and maintained by Charge+.',
      'استُبدلت كاميرات Canon Medical التناظرية الـ 32 بكاميرات IP عالية الدقة في وردية واحدة مدتها 12 ساعة دون أي توقف، إلى جانب أكثر من 30 جهاز لابتوب تورّدها Charge+ وتتولى صيانتها.',
    ],
    challenge: [
      '32 outdated analog cameras with no remote viewing, and a need for a reliable laptop supplier, all to be fixed without new cabling or downtime.',
      '32 كاميرا تناظرية قديمة دون مشاهدة عن بُعد، والحاجة إلى مورّد موثوق لأجهزة اللابتوب، مع ضرورة التنفيذ دون كابلات جديدة ودون توقف.',
    ],
    solution: [
      'Uniview HD IP cameras on the existing PoE network, a 16TB NVR, remote viewing, and 30+ laptops supplied and configured.',
      'كاميرات IP عالية الدقة من Uniview على شبكة PoE القائمة، وجهاز تسجيل بسعة 16 تيرابايت، ومشاهدة عن بُعد، وأكثر من 30 جهاز لابتوب تم توريدها وتجهيزها.',
    ],
    results: [
      'The camera overhaul was completed in a single 12-hour shift with zero downtime and no blind spots.',
      'اكتمل تحديث الكاميرات في وردية واحدة مدتها 12 ساعة دون أي توقف ودون مناطق غير مغطاة.',
    ],
    metrics: [
      [['32', 'cameras upgraded to HD IP'], ['32', 'كاميرا تم تحديثها إلى IP عالية الدقة']],
      [['30+', 'laptops supplied'], ['+30', 'جهاز لابتوب تم توريده']],
    ],
  },
  'holoul-al-bayan': {
    industry: 'call-centers',
    services: ['call-center', 'network'],
    summary: [
      'Holoul Al Bayan went from an empty office to a 25-seat call center in Cairo, linked to its Riyadh branch, in ten days.',
      'انتقلت حلول البيان من مكتب فارغ إلى مركز اتصال بـ 25 مقعدًا في القاهرة، مربوط بفرعها في الرياض، خلال عشرة أيام.',
    ],
    challenge: [
      'A new contract with a fixed start date and no telephony, network or workstations in place.',
      'عقد جديد بموعد بدء ثابت دون وجود أنظمة اتصالات أو شبكة أو محطات عمل.',
    ],
    solution: [
      '45 network points, 25 workstations and headsets, cameras, fingerprint access and a site-to-site VPN to Riyadh.',
      '45 نقطة شبكة و25 محطة عمل مع السماعات، وكاميرات، ودخول بالبصمة، وVPN يربط القاهرة بالرياض.',
    ],
    results: [
      'Agents took their first calls on day ten, exactly as planned.',
      'استقبل الموظفون أولى مكالماتهم في اليوم العاشر كما هو مخطط تمامًا.',
    ],
    metrics: [
      [['2', 'countries, one network'], ['2', 'دولتان وشبكة واحدة']],
      [['10 days', 'to go live'], ['10 أيام', 'حتى التشغيل']],
    ],
  },
}

export const caseStudies = (Object.keys(caseExtra) as CaseId[]).map((id, i) => {
  const e = C.en.items[id]
  const a = C.ar.items[id]
  const x = caseExtra[id]
  return {
    slug: id,
    order: (i + 1) * 10,
    featured: true,
    publishedAt: new Date(Date.UTC(2026, 10, 20 - i * 7)).toISOString(),
    title: b(e.title, a.title),
    client: b(e.client, a.client),
    metric: b(e.metric, a.metric),
    metricLabel: b(e.metricLabel, a.metricLabel),
    detail: b(e.detail, a.detail),
    summary: b(...x.summary),
    challenge: brt([x.challenge[0]], [x.challenge[1]]),
    solution: brt([x.solution[0]], [x.solution[1]]),
    results: brt([x.results[0]], [x.results[1]]),
    metrics: x.metrics.map(([en, ar]) => ({ value: b(en[0], ar[0]), label: b(en[1], ar[1]) })),
    _industry: x.industry,
    _services: x.services,
    _logo: x.logo,
    _testimonial: x.testimonial,
  }
})

/* ------------------------------------------------------------------ Plans */

const PL = both('Plans')
type PlanId = keyof typeof PL.en.items
export const plans = (['core', 'advance', 'prime'] as PlanId[]).map((id, i) => {
  const e = PL.en.items[id]
  const a = PL.ar.items[id]
  const { highlights, upgradeReasons, ...d } = planDetails[id]
  return {
    slug: id,
    order: (i + 1) * 10,
    popular: id === 'advance',
    name: b(e.name, a.name),
    priceFromEgp: e.price,
    ...d,
    highlights,
    upgradeReasons,
  }
})

// Comparison table: see ./plans-content (plan sheets + the visits and SLA confirmed 20 Dec 2026).
export const planFeatures = planFeatureRows

/* ------------------------------------------------------------------ FAQs */

const faq = (topic: string, q: [string, string], a: [string, string], services: ServiceId[] = []) => ({
  topic,
  question: b(...q),
  answer: b(...a),
  _services: services,
})

export const faqs = [
  faq('plans', ['What do the prices include?', 'ماذا تشمل الأسعار؟'], [
    'Each plan is a fixed monthly fee for a set number of users and covers every service listed. Prices exclude VAT, hardware and licences. More users or several sites? We size a custom plan after a free assessment.',
    'كل باقة برسوم شهرية ثابتة لعدد محدد من المستخدمين وتشمل كل الخدمات المذكورة. الأسعار لا تشمل ضريبة القيمة المضافة والأجهزة والتراخيص. لديك مستخدمون أكثر أو عدة فروع؟ نحدد لك باقة مخصصة بعد تقييم مجاني.',
  ]),
  faq('plans', ['Is there a minimum contract?', 'هل يوجد حد أدنى لمدة التعاقد؟'], [
    'Core+ can be billed monthly or annually. Advance+ and Prime+ are annual contracts.',
    'يمكن التعاقد على باقة Core+\u200e شهريًا أو سنويًا، أما باقتا Advance+\u200e وPrime+\u200e فبتعاقد سنوي.',
  ]),
  faq('plans', ['Can we change plans later?', 'هل يمكننا تغيير الباقة لاحقًا؟'], [
    'Yes. You can move up a plan at any time and adjust the number of users every month.',
    'نعم. يمكنك الانتقال إلى باقة أعلى في أي وقت وتعديل عدد المستخدمين شهريًا.',
  ]),
  faq('plans', ['Is hardware included?', 'هل الأجهزة مشمولة؟'], [
    'Plans cover support and management. We supply hardware and licences separately, at transparent prices.',
    'تغطي الباقات الدعم والإدارة. نورّد الأجهزة والتراخيص بشكل منفصل وبأسعار واضحة.',
  ]),
  faq('general', ['Which areas do you cover?', 'ما المناطق التي تغطونها؟'], [
    'Our engineers work on site across Greater Cairo, Alexandria and the industrial cities (6th of October, 10th of Ramadan, Sokhna). Remote support covers every branch.',
    'يعمل مهندسونا في المواقع داخل القاهرة الكبرى والإسكندرية والمدن الصناعية (السادس من أكتوبر والعاشر من رمضان والسخنة)، ويغطي الدعم عن بُعد كل الفروع.',
  ]),
  faq('general', ['How fast do you respond?', 'ما سرعة استجابتكم؟'], [
    'During working hours a real engineer usually replies within minutes on WhatsApp. Plan clients get response targets in writing.',
    'خلال ساعات العمل يرد مهندس حقيقي عادةً خلال دقائق على واتساب، ويحصل عملاء الباقات على أهداف استجابة مكتوبة.',
  ]),
  faq('general', ['Do you work with our existing IT person?', 'هل تعملون مع مسؤول التقنية الحالي لدينا؟'], [
    'Yes. Many clients keep an internal IT person; we add the help desk, monitoring and specialist skills around them.',
    'نعم. يحتفظ كثير من عملائنا بموظف تقنية داخلي، ونضيف حوله مكتب الدعم والمراقبة والخبرات المتخصصة.',
  ]),
  faq('services', ['What happens in the free assessment?', 'ماذا يحدث في التقييم المجاني؟'], [
    'An engineer reviews your network, devices, backups and security, then sends a short report with priorities and costs.',
    'يراجع أحد مهندسينا الشبكة والأجهزة والنسخ الاحتياطي والأمن، ثم يرسل تقريرًا مختصرًا بالأولويات والتكاليف.',
  ], ['managed-it', 'cybersecurity']),
  faq('services', ['Can you take over from our current provider?', 'هل يمكنكم الاستلام من مزوّد الخدمة الحالي؟'], [
    'Yes. We plan the handover, collect passwords and documentation, and make sure nothing is lost on the way.',
    'نعم. نخطط لعملية الاستلام، ونجمع كلمات المرور والتوثيق، ونتأكد من عدم فقدان أي شيء.',
  ], ['managed-it']),
  faq('services', ['How long is camera footage kept?', 'ما مدة الاحتفاظ بتسجيلات الكاميرات؟'], [
    'Usually 30 days. We size the recorders to the retention you need.',
    'عادةً 30 يومًا، ونختار سعة أجهزة التسجيل وفق المدة التي تحتاجها.',
  ], ['surveillance']),
].map((f, i) => ({ ...f, slug: `faq-${i + 1}`, order: (i + 1) * 10 }))

/* ------------------------------------------------------------------ Products */

/* PLACEHOLDER catalogue structure until Charge+ sends the real category list and specs. */
type SpecSeed = {
  key: string
  label: ReturnType<typeof b>
  unit?: ReturnType<typeof b>
  type: 'text' | 'number' | 'boolean' | 'choice'
  required?: boolean
  filterable?: boolean
  onCard?: boolean
  options?: { value: string; label: ReturnType<typeof b>; group?: string }[]
}
const def = (
  key: string,
  label: [string, string],
  type: SpecSeed['type'],
  extra: Partial<Omit<SpecSeed, 'label' | 'unit'>> & { unit?: [string, string] } = {},
): SpecSeed => ({ key, label: b(...label), type, ...extra, unit: extra.unit ? b(...extra.unit) : undefined })
const opt = (value: string, label: [string, string], group?: string) => ({ value, label: b(...label), group })

export const productCategories = [
  {
    slug: 'laptops-pcs',
    icon: 'laptop',
    title: b('Laptops & PCs', 'أجهزة اللابتوب والكمبيوتر'),
    specTemplate: [
      def('cpu-family', ['CPU', 'المعالج'], 'choice', {
        required: true,
        filterable: true,
        options: [
          opt('core-i3', ['Core i3', 'Core i3'], 'Intel'),
          opt('core-i5', ['Core i5', 'Core i5'], 'Intel'),
          opt('core-i7', ['Core i7', 'Core i7'], 'Intel'),
          opt('core-i9', ['Core i9', 'Core i9'], 'Intel'),
          opt('core-ultra-5', ['Core Ultra 5', 'Core Ultra 5'], 'Intel'),
          opt('core-ultra-7', ['Core Ultra 7', 'Core Ultra 7'], 'Intel'),
          opt('core-ultra-9', ['Core Ultra 9', 'Core Ultra 9'], 'Intel'),
          opt('ryzen-3', ['Ryzen 3', 'Ryzen 3'], 'AMD'),
          opt('ryzen-5', ['Ryzen 5', 'Ryzen 5'], 'AMD'),
          opt('ryzen-7', ['Ryzen 7', 'Ryzen 7'], 'AMD'),
          opt('ryzen-9', ['Ryzen 9', 'Ryzen 9'], 'AMD'),
          opt('apple-m', ['Apple M series', 'Apple M series'], 'Apple'),
          opt('other', ['Other', 'أخرى']),
        ],
      }),
      def('processor', ['Processor', 'المعالج'], 'text', { required: true, onCard: true }),
      def('processor-detail', ['Processor details', 'تفاصيل المعالج'], 'text'),
      def('graphics', ['Graphics', 'كارت الشاشة'], 'text', { onCard: true }),
      def('graphics-detail', ['Graphics details', 'تفاصيل كارت الشاشة'], 'text'),
      def('memory', ['Memory', 'الذاكرة'], 'number', { unit: ['GB', 'جيجابايت'], required: true, filterable: true, onCard: true }),
      def('memory-detail', ['Memory details', 'تفاصيل الذاكرة'], 'text'),
      def('storage', ['Storage', 'التخزين'], 'text', { onCard: true }),
      def('year', ['Model year', 'سنة الطراز'], 'number'),
      def('warranty', ['Warranty', 'الضمان'], 'number', { unit: ['years', 'سنوات'] }),
    ],
  },
  {
    slug: 'laptops',
    _parent: 'laptops-pcs',
    icon: 'laptop',
    title: b('Laptops', 'أجهزة اللابتوب'),
    specTemplate: [
      def('screen', ['Screen size', 'حجم الشاشة'], 'number', { unit: ['inch', 'بوصة'], filterable: true }),
      def('display', ['Screen', 'الشاشة'], 'text', { onCard: true }),
      def('weight', ['Weight', 'الوزن'], 'text'),
      def('battery', ['Battery', 'البطارية'], 'text'),
      def('ports', ['Ports', 'المنافذ'], 'text'),
    ],
  },
  { slug: 'desktops', _parent: 'laptops-pcs', icon: 'laptop', title: b('Desktops', 'أجهزة الكمبيوتر المكتبية'), specTemplate: [] },
  {
    slug: 'networking',
    icon: 'network',
    title: b('Networking', 'معدات الشبكات'),
    specTemplate: [
      def('management', ['Management', 'الإدارة'], 'choice', {
        filterable: true,
        options: [opt('cloud', ['Web & cloud', 'ويب وسحابة']), opt('web', ['Web only', 'ويب فقط']), opt('none', ['Unmanaged', 'غير مُدار'])],
      }),
    ],
  },
  {
    slug: 'switches',
    _parent: 'networking',
    icon: 'network',
    title: b('Switches', 'محوّلات الشبكة'),
    specTemplate: [
      def('ports', ['Ports', 'المنافذ'], 'number', { required: true, filterable: true }),
      def('poe', ['PoE', 'تغذية PoE'], 'boolean', { filterable: true }),
      def('uplinks', ['Uplinks', 'منافذ الربط'], 'text'),
    ],
  },
  {
    slug: 'wireless',
    _parent: 'networking',
    icon: 'network',
    title: b('Wireless', 'الشبكات اللاسلكية'),
    specTemplate: [
      def('wifi', ['Standard', 'المعيار'], 'choice', {
        required: true,
        filterable: true,
        options: [opt('wifi-6', ['Wi-Fi 6', 'واي فاي 6']), opt('wifi-7', ['Wi-Fi 7', 'واي فاي 7'])],
      }),
      def('clients', ['Clients', 'عدد المستخدمين'], 'number'),
    ],
  },
  { slug: 'surveillance', icon: 'cctv', title: b('Cameras & recorders', 'الكاميرات وأجهزة التسجيل'), specTemplate: [] },
  {
    slug: 'cameras',
    _parent: 'surveillance',
    icon: 'cctv',
    title: b('Cameras', 'الكاميرات'),
    specTemplate: [
      def('resolution', ['Resolution', 'الدقة'], 'number', { unit: ['MP', 'ميجابكسل'], required: true, filterable: true }),
      def('night-vision', ['Night vision', 'الرؤية الليلية'], 'number', { unit: ['m', 'متر'] }),
      def('protection', ['Protection', 'الحماية'], 'text'),
    ],
  },
  {
    slug: 'recorders',
    _parent: 'surveillance',
    icon: 'cctv',
    title: b('Recorders', 'أجهزة التسجيل'),
    specTemplate: [def('channels', ['Channels', 'القنوات'], 'number', { required: true, filterable: true })],
  },
  {
    slug: 'software',
    icon: 'cloud',
    title: b('Software & licences', 'البرمجيات والتراخيص'),
    specTemplate: [
      def('billing', ['Billing', 'الفوترة'], 'choice', {
        required: true,
        filterable: true,
        options: [opt('per-user', ['Per user / year', 'لكل مستخدم سنويًا']), opt('per-device', ['Per device / year', 'لكل جهاز سنويًا'])],
      }),
    ],
  },
].map((c, i) => ({ ...c, order: (i + 1) * 10 }))

/** `real`: brands of real stock, created once and kept when the seed runs again. */
export const brands = ['Dell', 'HP', 'Grandstream', 'Uniview', 'Microsoft', 'Sophos'].map((name, i) => ({
  name,
  order: (i + 1) * 10,
  real: ['Dell', 'HP'].includes(name),
}))

/** A spec from the category's template: the template sets the label; one value for both languages. */
const kv = (key: string, value: string | [string, string]) => ({
  key,
  value: typeof value === 'string' ? value : b(...value),
})

/**
 * Real stock (Charge+ Used Laptops, December 2026). Specs are each model's standard factory
 * configuration; exact CPU and screen can vary by unit. Created once and then left alone, so
 * prices and stock edited in the admin stick when the seed runs again.
 */
type Lap = {
  slug: string
  brand: 'Dell' | 'HP'
  model: string
  size: '14' | '15.6'
  year: number
  family: 'core-i5' | 'core-i7'
  price: number
  cpu: string
  cpuDetail: [string, string]
  gpu: string
  gpuDetail: [string, string]
  ram: string
  ramDetail: [string, string]
  ssd: string
  display: [string, string]
  weight: [string, string]
  battery: [string, string]
  ports: [string, string]
  fit: [string, string]
  entry?: boolean
}

const integrated: [string, string] = ['Integrated', 'مدمج']
const mx150: [string, string] = [
  'Integrated · NVIDIA MX150 2GB optional on some units',
  'مدمج · NVIDIA MX150 2GB اختياري في بعض الوحدات',
]

const laptops: Lap[] = [
  {
    slug: 'dell-latitude-5530', brand: 'Dell', model: 'Latitude 5530', size: '15.6', year: 2022, family: 'core-i5', price: 20500,
    cpu: 'Intel Core i5-1235U',
    cpuDetail: ['10 cores (2P+8E) / 12 threads · up to 4.4 GHz · 12th Gen (i5-1245U vPro on some units)', '10 أنوية (2P+8E) / 12 مسارًا · حتى 4.4 جيجاهرتز · الجيل الثاني عشر (i5-1245U vPro في بعض الوحدات)'],
    gpu: 'Intel Iris Xe Graphics', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-3200 · 2 slots · max 64GB', 'DDR4-3200 · منفذان · حتى 64GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['15.6" FHD 1920×1080, anti-glare', '15.6 بوصة FHD 1920×1080، مضادة للانعكاس'],
    weight: ['From 1.6 kg', 'من 1.6 كجم'], battery: ['41 or 54 Wh', '41 أو 54 واط/ساعة'],
    ports: ['1× Thunderbolt 4, 1× USB-C 3.2, 2× USB-A 3.2, HDMI 2.0, RJ45, microSD, audio', '1× Thunderbolt 4، 1× USB-C 3.2، 2× USB-A 3.2، HDMI 2.0، RJ45، microSD، صوت'],
    fit: ['Office staff who want a 15.6" screen and a newer CPU', 'موظفو المكاتب الذين يريدون شاشة 15.6 بوصة ومعالجًا أحدث'],
  },
  {
    slug: 'dell-latitude-5510', brand: 'Dell', model: 'Latitude 5510', size: '15.6', year: 2020, family: 'core-i5', price: 13000,
    cpu: 'Intel Core i5-10310U',
    cpuDetail: ['4 cores / 8 threads · up to 4.4 GHz · 10th Gen (i5-10210U on some units)', '4 أنوية / 8 مسارات · حتى 4.4 جيجاهرتز · الجيل العاشر (i5-10210U في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 620', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-2666 · 2 slots · max 32GB', 'DDR4-2666 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['15.6" FHD 1920×1080, anti-glare (HD panel on some units)', '15.6 بوصة FHD 1920×1080، مضادة للانعكاس (شاشة HD في بعض الوحدات)'],
    weight: ['From about 1.6 kg', 'من حوالي 1.6 كجم'], battery: ['51 or 68 Wh', '51 أو 68 واط/ساعة'],
    ports: ['3× USB-A 3.2, 1× USB-C (DP/charging; Thunderbolt 3 on vPro units), HDMI 1.4b, RJ45, microSD, audio', '3× USB-A 3.2، 1× USB-C (عرض وشحن؛ Thunderbolt 3 في وحدات vPro)، HDMI 1.4b، RJ45، microSD، صوت'],
    fit: ['Office, admin, front desk', 'المكاتب والإدارة والاستقبال'],
  },
  {
    slug: 'dell-latitude-3500', brand: 'Dell', model: 'Latitude 3500', size: '15.6', year: 2019, family: 'core-i5', price: 10500, entry: true,
    cpu: 'Intel Core i5-8265U',
    cpuDetail: ['4 cores / 8 threads · up to 3.9 GHz · 8th Gen (i5-8365U on some units)', '4 أنوية / 8 مسارات · حتى 3.9 جيجاهرتز · الجيل الثامن (i5-8365U في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 620', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-2400 · 2 slots · max 32GB', 'DDR4-2400 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 SSD',
    display: ['15.6" HD 1366×768 or FHD 1920×1080', '15.6 بوصة HD 1366×768 أو FHD 1920×1080'],
    weight: ['From about 1.9 kg', 'من حوالي 1.9 كجم'], battery: ['42 Wh', '42 واط/ساعة'],
    ports: ['USB-A ports, optional USB-C, HDMI 1.4, RJ45, SD reader, audio', 'منافذ USB-A، ومنفذ USB-C اختياري، HDMI 1.4، RJ45، قارئ SD، صوت'],
    fit: ['Basic office, reception, training rooms', 'الأعمال المكتبية الأساسية والاستقبال وقاعات التدريب'],
  },
  {
    slug: 'dell-latitude-5501', brand: 'Dell', model: 'Latitude 5501', size: '15.6', year: 2019, family: 'core-i7', price: 16000,
    cpu: 'Intel Core i7-9850H',
    cpuDetail: ['6 cores / 12 threads · up to 4.6 GHz · 9th Gen H-series (i7-9750H on some units)', '6 أنوية / 12 مسارًا · حتى 4.6 جيجاهرتز · الجيل التاسع سلسلة H (i7-9750H في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 630', gpuDetail: mx150,
    ram: '8', ramDetail: ['DDR4-2666 · 2 slots · max 32GB', 'DDR4-2666 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['15.6" FHD 1920×1080, anti-glare', '15.6 بوصة FHD 1920×1080، مضادة للانعكاس'],
    weight: ['From about 1.9 kg', 'من حوالي 1.9 كجم'], battery: ['68 or 97 Wh', '68 أو 97 واط/ساعة'],
    ports: ['1× Thunderbolt 3, 3× USB-A 3.1, HDMI 2.0, RJ45, SD reader, audio', '1× Thunderbolt 3، 3× USB-A 3.1، HDMI 2.0، RJ45، قارئ SD، صوت'],
    fit: ['Power users, finance, heavy Excel', 'المستخدمون أصحاب الأحمال العالية والمالية والاستخدام الكثيف لـ Excel'],
  },
  {
    slug: 'dell-latitude-5500', brand: 'Dell', model: 'Latitude 5500', size: '15.6', year: 2019, family: 'core-i7', price: 14500,
    cpu: 'Intel Core i7-8665U',
    cpuDetail: ['4 cores / 8 threads · up to 4.8 GHz · 8th Gen (i7-8565U on some units)', '4 أنوية / 8 مسارات · حتى 4.8 جيجاهرتز · الجيل الثامن (i7-8565U في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 620', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-2400 · 2 slots · max 32GB', 'DDR4-2400 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['15.6" FHD 1920×1080, anti-glare', '15.6 بوصة FHD 1920×1080، مضادة للانعكاس'],
    weight: ['From about 1.8 kg', 'من حوالي 1.8 كجم'], battery: ['51 or 68 Wh', '51 أو 68 واط/ساعة'],
    ports: ['1× USB-C (Thunderbolt 3 on some units), 3× USB-A 3.1, HDMI 1.4, RJ45, microSD, audio', '1× USB-C (Thunderbolt 3 في بعض الوحدات)، 3× USB-A 3.1، HDMI 1.4، RJ45، microSD، صوت'],
    fit: ['Office, sales teams', 'المكاتب وفرق المبيعات'],
  },
  {
    slug: 'hp-probook-640-g5', brand: 'HP', model: 'ProBook 640 G5', size: '14', year: 2019, family: 'core-i7', price: 13500,
    cpu: 'Intel Core i7-8665U',
    cpuDetail: ['4 cores / 8 threads · up to 4.8 GHz · 8th Gen (i7-8565U on some units)', '4 أنوية / 8 مسارات · حتى 4.8 جيجاهرتز · الجيل الثامن (i7-8565U في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 620', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-2400 · 2 slots · max 32GB', 'DDR4-2400 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 SSD',
    display: ['14" FHD 1920×1080 (HD on some units)', '14 بوصة FHD 1920×1080 (HD في بعض الوحدات)'],
    weight: ['From about 1.6 kg', 'من حوالي 1.6 كجم'], battery: ['48 Wh', '48 واط/ساعة'],
    ports: ['1× USB-C, USB-A ports, video out, RJ45, audio. Exact set varies by unit', '1× USB-C، منافذ USB-A، مخرج عرض، RJ45، صوت. تختلف المنافذ حسب الوحدة'],
    fit: ['Office, field staff', 'المكاتب والموظفون الميدانيون'],
  },
  {
    slug: 'dell-latitude-5400', brand: 'Dell', model: 'Latitude 5400', size: '14', year: 2019, family: 'core-i5', price: 12500,
    cpu: 'Intel Core i5-8265U',
    cpuDetail: ['4 cores / 8 threads · up to 3.9 GHz · 8th Gen (i5-8365U vPro on some units)', '4 أنوية / 8 مسارات · حتى 3.9 جيجاهرتز · الجيل الثامن (i5-8365U vPro في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 620', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-2400 · 2 slots · max 32GB', 'DDR4-2400 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['14" FHD 1920×1080, anti-glare (HD on some units)', '14 بوصة FHD 1920×1080، مضادة للانعكاس (HD في بعض الوحدات)'],
    weight: ['From about 1.5 kg', 'من حوالي 1.5 كجم'], battery: ['42 or 60 Wh', '42 أو 60 واط/ساعة'],
    ports: ['1× USB-C (Thunderbolt 3 on some units), 3× USB-A 3.1, HDMI 1.4, RJ45, microSD, audio', '1× USB-C (Thunderbolt 3 في بعض الوحدات)، 3× USB-A 3.1، HDMI 1.4، RJ45، microSD، صوت'],
    fit: ['Office, admin', 'المكاتب والإدارة'],
  },
  {
    slug: 'dell-latitude-5401', brand: 'Dell', model: 'Latitude 5401', size: '14', year: 2019, family: 'core-i5', price: 13400,
    cpu: 'Intel Core i5-9400H',
    cpuDetail: ['4 cores / 8 threads · up to 4.3 GHz · 9th Gen H-series (i5-9300H on some units)', '4 أنوية / 8 مسارات · حتى 4.3 جيجاهرتز · الجيل التاسع سلسلة H (i5-9300H في بعض الوحدات)'],
    gpu: 'Intel UHD Graphics 630', gpuDetail: mx150,
    ram: '8', ramDetail: ['DDR4-2666 · 2 slots · max 32GB', 'DDR4-2666 · منفذان · حتى 32GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['14" FHD 1920×1080, anti-glare', '14 بوصة FHD 1920×1080، مضادة للانعكاس'],
    weight: ['From about 1.6 kg', 'من حوالي 1.6 كجم'], battery: ['68 Wh', '68 واط/ساعة'],
    ports: ['1× Thunderbolt 3, 3× USB-A 3.1, HDMI 2.0, RJ45, SD reader, audio', '1× Thunderbolt 3، 3× USB-A 3.1، HDMI 2.0، RJ45، قارئ SD، صوت'],
    fit: ['Office users who need more CPU in a 14" body', 'مستخدمو المكاتب الذين يحتاجون معالجًا أقوى في جهاز 14 بوصة'],
  },
  {
    slug: 'hp-elitebook-850-g8', brand: 'HP', model: 'EliteBook 850 G8', size: '15.6', year: 2021, family: 'core-i7', price: 24000,
    cpu: 'Intel Core i7-1165G7',
    cpuDetail: ['4 cores / 8 threads · up to 4.7 GHz · 11th Gen (i7-1185G7 vPro on some units)', '4 أنوية / 8 مسارات · حتى 4.7 جيجاهرتز · الجيل الحادي عشر (i7-1185G7 vPro في بعض الوحدات)'],
    gpu: 'Intel Iris Xe Graphics', gpuDetail: integrated,
    ram: '8', ramDetail: ['DDR4-3200 · 2 slots · max 64GB', 'DDR4-3200 · منفذان · حتى 64GB'],
    ssd: '256GB M.2 NVMe SSD',
    display: ['15.6" FHD IPS 1920×1080', '15.6 بوصة FHD IPS 1920×1080'],
    weight: ['From about 1.7 kg', 'من حوالي 1.7 كجم'], battery: ['53 Wh', '53 واط/ساعة'],
    ports: ['2× Thunderbolt 4, 2× USB-A 3.1, HDMI 2.0, audio', '2× Thunderbolt 4، 2× USB-A 3.1، HDMI 2.0، صوت'],
    fit: ['Management, executives', 'الإدارة والمديرون التنفيذيون'],
  },
]

const sizeAr = (s: Lap['size']) => (s === '14' ? '14 بوصة' : '15.6 بوصة')

export const products = laptops.map((l, i) => ({
  slug: l.slug,
  _category: 'laptops',
  brand: l.brand,
  sku: l.model,
  condition: 'used' as const,
  priceEgp: l.price,
  inStock: true,
  order: (i + 1) * 10,
  title: b(`${l.brand} ${l.model}`, `${l.brand} ${l.model}`),
  summary: b(
    `Used ${l.size}" ${l.entry ? 'entry-level ' : ''}business laptop from ${l.year}, checked and ready for work.`,
    `لابتوب أعمال ${l.entry ? 'اقتصادي ' : ''}مستعمل ${sizeAr(l.size)} من طراز ${l.year}، مفحوص وجاهز للعمل.`,
  ),
  bestFor: b(...l.fit),
  specs: [
    kv('cpu-family', l.family),
    kv('processor', l.cpu),
    kv('processor-detail', l.cpuDetail),
    kv('graphics', l.gpu),
    kv('graphics-detail', l.gpuDetail),
    kv('memory', l.ram),
    kv('memory-detail', l.ramDetail),
    kv('storage', l.ssd),
    kv('year', String(l.year)),
    kv('warranty', ''),
    kv('screen', l.size),
    kv('display', l.display),
    kv('weight', l.weight),
    kv('battery', l.battery),
    kv('ports', l.ports),
  ],
}))

/* ------------------------------------------------------------------ Insights & guides */

export const postCategories = [
  { slug: 'security', title: b('Security', 'الأمن') },
  { slug: 'managed-it', title: b('Managed IT', 'إدارة التقنية') },
  { slug: 'surveillance', title: b('Surveillance', 'المراقبة') },
]

const INS = both('Insights')
type PostId = keyof typeof INS.en.posts

const postExtra: Record<
  PostId,
  {
    category: string
    minutes: number
    date: string
    services: ServiceId[]
    body: [unknown[], unknown[]]
    /** Cover image file (under public/), uploaded to the media library by the seed. */
    cover?: { file: string; alt: [string, string] }
    /** Real copy, not a placeholder: indexed by search engines. */
    real?: boolean
    /** YouTube link: its thumbnail and a link show after the article. */
    video?: string
  }
> = {
  'care-plus-visit': {
    category: 'managed-it',
    minutes: 3,
    date: '2026-12-20',
    services: ['maintenance', 'managed-it'],
    real: true,
    video: 'https://www.youtube.com/watch?v=NQWFJlAa3wA',
    cover: {
      file: 'public/brand/care-plus-visit-cover.png',
      alt: ['Care+ Visit logo', 'شعار زيارة Care+'],
    },
    body: [
      [
        'Every six months, our engineers come to your office and service every device in your IT fleet, not only the one that broke. We call it the Care+ Visit.',
        { h2: 'Why every six months' },
        'Dust builds up inside computers, servers and printers faster than most people expect. It clogs fans, vents and heatsinks, and the thermal paste between the processor and its cooler dries out over time. The result is heat: machines slow themselves down to stay safe, fans get loud, and parts wear out early.',
        { h2: 'What we do on every device' },
        {
          ul: [
            'Open it up and clean the inside: dust removed from fans, heatsinks, vents and power supplies',
            'Replace the thermal paste on the processor, so heat moves to the cooler again and temperatures stay under control',
            'Check fans, cables and connectors, and fix anything loose or worn',
            'Clean the outside: cases, keyboards and screens',
            'Tell you about any part close to failing, so you replace it on your schedule, not in an emergency',
          ],
        },
        { h2: 'Your whole fleet, not a sample' },
        'Desktops, laptops, servers and printers: we work through every device on your list, so no machine is left running hot in a corner.',
        { h2: 'What you get' },
        'Cooler, quieter and faster machines, fewer surprise breakdowns, and a longer life from the hardware you have already paid for. Care+ Visits are how we look after our clients’ hardware. Talk to us to plan yours.',
      ],
      [
        'كل ستة أشهر يزور مهندسونا مكتبك ويصونون كل جهاز في أسطول أجهزتك، وليس الجهاز المعطّل فقط. نسمّي ذلك زيارة Care+.',
        { h2: 'لماذا كل ستة أشهر' },
        'يتراكم الغبار داخل أجهزة الكمبيوتر والخوادم والطابعات أسرع مما يتوقع معظم الناس. فهو يسد المراوح وفتحات التهوية والمشتتات الحرارية، كما يجف المعجون الحراري بين المعالج والمبرّد مع الوقت. والنتيجة حرارة زائدة: تبطئ الأجهزة نفسها لتحمي نفسها، وتعلو أصوات المراوح، وتتلف القطع مبكرًا.',
        { h2: 'ما نفعله في كل جهاز' },
        {
          ul: [
            'نفتح الجهاز وننظف الداخل: إزالة الغبار من المراوح والمشتتات الحرارية وفتحات التهوية ووحدات الطاقة',
            'نستبدل المعجون الحراري على المعالج لتنتقل الحرارة إلى المبرّد من جديد وتبقى درجات الحرارة تحت السيطرة',
            'نفحص المراوح والكابلات والموصلات ونصلح أي شيء مفكوك أو متآكل',
            'ننظف الخارج: الهيكل ولوحة المفاتيح والشاشة',
            'نبلغك بأي قطعة قاربت على التلف، لتستبدلها في الوقت الذي يناسبك لا في حالة طوارئ',
          ],
        },
        { h2: 'كل أجهزتك، لا عينة منها' },
        'أجهزة مكتبية ومحمولة وخوادم وطابعات: نمر على كل جهاز في قائمتك، حتى لا يبقى جهاز يعمل وهو ساخن في أحد الأركان.',
        { h2: 'ما تحصل عليه' },
        'أجهزة أبرد وأهدأ وأسرع، وأعطال مفاجئة أقل، وعمر أطول للأجهزة التي دفعت ثمنها بالفعل. زيارات Care+ هي طريقتنا في العناية بأجهزة عملائنا. تواصل معنا لتحديد موعد زيارتك.',
      ],
    ],
  },
  'fra-fintech-compliance-egypt': {
    category: 'security',
    minutes: 5,
    date: '2026-12-21',
    services: ['cybersecurity', 'managed-it'],
    real: true,
    cover: {
      file: 'public/brand/fra-fintech-cover.png',
      alt: [
        'A shield with a check mark beside the words “fintech” and “FRA · Egypt”',
        'درع بعلامة صح بجوار كلمتي «fintech» و«FRA · Egypt»',
      ],
    },
    body: [
      [
        'If your company offers consumer finance, microfinance, leasing, factoring, insurance or brokerage through an app or a digital platform, the Financial Regulatory Authority (FRA) regulates you, and most of what it checks sits with IT. That covers how your systems are built and secured, where your data lives, and whether you can prove all of it on the day an inspector asks.',
        'That’s the work we do for regulated companies in Egypt. Here’s the short version of the rules, followed by how we get you compliant and keep you there.',
        { h2: 'The rules in brief' },
        'Banks, payment providers and wallets answer to the Central Bank of Egypt. Non-bank financial companies answer to the FRA, under FinTech Law No. 5 of 2022 and three decrees from 2023:',
        {
          ul: [
            'Decree 139: technology infrastructure, information security and IT governance. This is the one your IT team lives with.',
            'Decree 140: digital identity (eKYC with biometrics and liveness checks), digital contracts and digital records.',
            'Decree 141: the register of approved outsourcing providers.',
          ],
        },
        'Two more laws apply on top: the Personal Data Protection Law (No. 151 of 2020), whose one-year grace period has now ended and which applies to FRA-regulated companies in full, and the Anti-Money Laundering Law (No. 80 of 2002).',
        { h2: 'What Decree 139 asks of you, at a glance' },
        {
          ul: [
            'A technical baseline: high availability and disaster recovery for your servers; a firewall and a web application firewall; endpoint protection and detection; an encrypted database and hardened configurations; a penetration test before go-live; system, security and transaction logs kept for five years; and customer data hosted inside Egypt.',
            'Notifying the FRA: immediately after a security incident, and within 30 days if your data centre moves.',
            'Board-level governance: board-approved IT, risk and cybersecurity strategies, board oversight of each, and at least one board member with technology experience.',
            'Managed IT processes: incidents, changes, configuration, suppliers and continuity, each with an owner and records.',
            'Risk and cybersecurity frameworks: both closely follow NIST. You identify, protect, detect, respond and recover, and assess and authorise each system.',
          ],
        },
        { h2: 'Where companies usually fall short' },
        {
          ul: [
            'They assume the cloud provider covers security. Its certificates cover its data centre, not your application.',
            'There’s no web application firewall and no central log platform, and five-year log retention exists only on paper.',
            'The penetration test is “planned for after go-live”.',
            'Board governance is missing: no approved strategies, no committees.',
            'The evidence is scattered across email, so proving compliance takes weeks.',
          ],
        },
        { h2: 'How Charge+ gets you compliant, and keeps you there' },
        'We handle the technology side of FRA compliance from start to finish, so your compliance officer can focus on the regulator.',
        { h3: '1. Assess: know exactly where you stand' },
        'We review your environment against our own FRA checklist, item by item. It covers the technical baseline, governance, IT service management, technology risk and cybersecurity, plus the parts of Decree 140 and the data protection law that touch IT. You get a scored result for each area, evidence notes for every item, and a prioritised fix plan that puts what an inspector will look at first at the top.',
        { h3: '2. Fix: close the gaps' },
        'Our engineers put the missing controls in place:',
        {
          ul: [
            'a web application firewall',
            'endpoint detection and response',
            'configurations hardened to the CIS Benchmarks',
            'encryption, network segmentation and MFA',
            'a central log platform sized for five-year retention',
            'tested backups and disaster recovery',
            'a coordinated penetration test',
          ],
        },
        'For governance, we draft your IT, risk and cybersecurity strategies, policies and committee terms of reference, ready for your board to approve.',
        { h3: '3. Run: stay compliant every day' },
        'Compliance slips the moment nobody owns it. Under our Core+, Advance+ or Prime+ managed IT plans, we run your IT and security day to day: patching and monitoring, incident handling with P1 response times written into the SLA, change control, scheduled on-site visits, and reviews of your suppliers and controls.',
        { h3: '4. Prove: be ready on inspection day' },
        'Every plan includes DPRS, our client portal. It keeps a live inventory of every device, every ticket and every visit report, with dates and the names of the engineers involved. When the FRA asks for evidence, you open the portal instead of searching through email.',
        { quote: 'Compliance isn’t a document you write once. It’s evidence you produce every day. We make sure the evidence is already there.' },
        'Preparing for an FRA licence, renewal or inspection? Contact us to book a free compliance readiness assessment.',
        'This article is general guidance on the technology requirements, not legal advice. For licensing questions, work with your legal counsel and the FRA. We’re happy to work alongside them.',
      ],
      [
        'إذا كانت شركتك تقدّم التمويل الاستهلاكي أو متناهي الصغر أو التأجير التمويلي أو التخصيم أو التأمين أو الوساطة عبر تطبيق أو منصة رقمية، فأنت تخضع لرقابة الهيئة العامة للرقابة المالية، ومعظم ما تفحصه الهيئة يقع على عاتق إدارة التقنية: كيف بُنيت أنظمتك وكيف تُؤمَّن، وأين تُحفظ بياناتك، وهل تستطيع إثبات كل ذلك يوم يطلبه المفتش.',
        'هذا هو العمل الذي نقدّمه للشركات الخاضعة للرقابة في مصر. إليك القواعد باختصار، ثم كيف نوصلك إلى الامتثال ونحافظ عليه.',
        { h2: 'القواعد باختصار' },
        'تخضع البنوك ومقدّمو خدمات الدفع والمحافظ الإلكترونية للبنك المركزي المصري. أما الشركات المالية غير المصرفية فتخضع للهيئة العامة للرقابة المالية، وفق قانون التكنولوجيا المالية رقم 5 لسنة 2022 وثلاثة قرارات صدرت في 2023:',
        {
          ul: [
            'القرار 139: البنية التحتية التكنولوجية وأمن المعلومات وحوكمة تكنولوجيا المعلومات. هذا هو القرار الذي يعيش معه فريق التقنية يوميًا.',
            'القرار 140: الهوية الرقمية (التحقق الإلكتروني من العملاء بالقياسات الحيوية والتحقق من الحضور الحي) والعقود الرقمية والسجلات الرقمية.',
            'القرار 141: سجل مقدّمي خدمات التعهيد المعتمدين.',
          ],
        },
        'ويُضاف إليها قانونان: قانون حماية البيانات الشخصية رقم 151 لسنة 2020، الذي انتهت مهلة توفيق الأوضاع الخاصة به ومدتها عام ويسري بالكامل على الشركات الخاضعة للهيئة، وقانون مكافحة غسل الأموال رقم 80 لسنة 2002.',
        { h2: 'ما يطلبه القرار 139 منك، في لمحة' },
        {
          ul: [
            'حد أدنى تقني: إتاحة عالية وموقع للتعافي من الكوارث لخوادمك؛ جدار حماية وجدار حماية لتطبيقات الويب (WAF)؛ حماية للأجهزة الطرفية مع الكشف والاستجابة؛ قاعدة بيانات مشفّرة وإعدادات مُحصّنة؛ اختبار اختراق قبل التشغيل الفعلي؛ الاحتفاظ بسجلات الأنظمة والأمن والمعاملات خمس سنوات؛ واستضافة بيانات العملاء داخل مصر.',
            'إخطار الهيئة: فورًا عند وقوع حادث أمني، وخلال 30 يومًا إذا تغيّر موقع مركز البيانات.',
            'حوكمة على مستوى مجلس الإدارة: استراتيجيات معتمدة من المجلس لتكنولوجيا المعلومات والمخاطر والأمن السيبراني، وإشراف المجلس على كل منها، وعضو واحد على الأقل في المجلس يملك خبرة تقنية.',
            'عمليات إدارة خدمات التقنية: الأعطال والتغييرات والإعدادات والموردون واستمرارية الأعمال، لكل منها مسؤول وسجلات.',
            'أطر المخاطر والأمن السيبراني: وكلاهما قريب من إطاري NIST، أي التعرّف والحماية والكشف والاستجابة والتعافي، مع تقييم كل نظام واعتماده.',
          ],
        },
        { h2: 'أين تقصّر الشركات عادةً' },
        {
          ul: [
            'تفترض أن مزوّد الخدمة السحابية يتكفّل بالأمن. شهاداته تغطي مركز بياناته، لا تطبيقك.',
            'لا يوجد جدار حماية لتطبيقات الويب ولا منصة مركزية للسجلات، والاحتفاظ بالسجلات خمس سنوات موجود على الورق فقط.',
            'اختبار الاختراق «مخطط له بعد التشغيل الفعلي».',
            'حوكمة مجلس الإدارة غائبة: لا استراتيجيات معتمدة ولا لجان.',
            'الأدلة متناثرة في البريد الإلكتروني، فيستغرق إثبات الامتثال أسابيع.',
          ],
        },
        { h2: 'كيف توصلك Charge+ إلى الامتثال وتحافظ عليه' },
        'نتولّى الجانب التقني من امتثال الهيئة من البداية إلى النهاية، ليتفرّغ مسؤول الالتزام لديك للتعامل مع الجهة الرقابية.',
        { h3: '1. التقييم: اعرف موقعك بالضبط' },
        'نراجع بيئتك وفق قائمة الامتثال الخاصة بنا للهيئة، بندًا بندًا. تغطي القائمة الحد الأدنى التقني والحوكمة وإدارة خدمات التقنية ومخاطر التكنولوجيا والأمن السيبراني، إضافة إلى ما يخص التقنية من القرار 140 وقانون حماية البيانات. تحصل على نتيجة مُقيّمة لكل محور، وملاحظات أدلة لكل بند، وخطة معالجة مرتّبة حسب الأولوية تبدأ بما سينظر إليه المفتش أولًا.',
        { h3: '2. المعالجة: سدّ الفجوات' },
        'يطبّق مهندسونا الضوابط الناقصة:',
        {
          ul: [
            'جدار حماية لتطبيقات الويب',
            'الكشف والاستجابة على الأجهزة الطرفية',
            'إعدادات مُحصّنة وفق معايير CIS',
            'التشفير وتقسيم الشبكة والتحقق متعدد العوامل',
            'منصة مركزية للسجلات تتسع للاحتفاظ خمس سنوات',
            'نسخ احتياطي وتعافٍ من الكوارث مُختبَران',
            'تنسيق اختبار الاختراق',
          ],
        },
        'وفي الحوكمة، نُعدّ مسودات استراتيجيات وسياسات تكنولوجيا المعلومات والمخاطر والأمن السيبراني ومواثيق اللجان، جاهزة لاعتماد مجلس الإدارة.',
        { h3: '3. التشغيل: ابقَ ممتثلًا كل يوم' },
        'يتراجع الامتثال في اللحظة التي لا يتولّاه فيها أحد. ضمن باقات الإدارة التقنية Core+ وAdvance+ وPrime+، ندير تقنيتك وأمنك يومًا بيوم: التحديثات والمراقبة، ومعالجة الحوادث بأزمنة استجابة للأولوية القصوى (P1) منصوص عليها في اتفاقية مستوى الخدمة، وضبط التغييرات، وزيارات ميدانية مجدولة، ومراجعة الموردين والضوابط.',
        { h3: '4. الإثبات: كن جاهزًا يوم التفتيش' },
        'كل باقة تشمل DPRS، بوابة العملاء الخاصة بنا. تحتفظ بجرد حيّ لكل جهاز وكل تذكرة وكل تقرير زيارة، بالتواريخ وأسماء المهندسين. وعندما تطلب الهيئة دليلًا، تفتح البوابة بدلًا من البحث في البريد الإلكتروني.',
        { quote: 'الامتثال ليس مستندًا تكتبه مرة واحدة، بل دليل تنتجه كل يوم. ونحن نتأكد أن الدليل موجود بالفعل.' },
        'تستعد لترخيص من الهيئة أو تجديده أو لتفتيش؟ تواصل معنا لحجز تقييم مجاني لجاهزية الامتثال.',
        'هذا المقال إرشاد عام حول المتطلبات التقنية وليس استشارة قانونية. في مسائل الترخيص، تعاون مع مستشارك القانوني ومع الهيئة، ويسعدنا العمل إلى جانبهم.',
      ],
    ],
  },
  'email-authentication': {
    category: 'security',
    minutes: 5,
    date: '2026-11-24',
    services: ['cybersecurity'],
    body: [
      [
        'If your invoices and quotations land in your clients’ spam folders, the cause is often missing email authentication records. Since 2024, the large email providers reject or flag mail from domains without them.',
        { h2: 'The three records' },
        { ul: ['SPF lists the servers allowed to send mail for your domain.', 'DKIM signs each message so it can’t be altered on the way.', 'DMARC tells receivers what to do when a message fails the checks, and sends you reports.'] },
        { h2: 'Where to start' },
        'Check what your domain publishes today, list every service that sends email for you (website, accounting system, newsletter tool), then publish SPF and DKIM before switching DMARC to enforcement.',
      ],
      [
        'إذا كانت فواتيرك وعروض أسعارك تصل إلى مجلد الرسائل غير المرغوب فيها لدى عملائك، فالسبب غالبًا غياب سجلات توثيق البريد. منذ 2024 ترفض كبرى خدمات البريد الرسائل القادمة من نطاقات لا تملكها أو تميّزها كمشبوهة.',
        { h2: 'السجلات الثلاثة' },
        { ul: ['SPF يحدد الخوادم المسموح لها بإرسال البريد باسم نطاقك.', 'DKIM يوقّع كل رسالة حتى لا يمكن تعديلها في الطريق.', 'DMARC يخبر المستلم بما يفعله عند فشل الفحص، ويرسل لك تقارير.'] },
        { h2: 'من أين تبدأ' },
        'افحص ما ينشره نطاقك حاليًا، واحصر كل خدمة ترسل بريدًا باسمك (الموقع ونظام الحسابات وأداة النشرات)، ثم انشر SPF وDKIM قبل تفعيل DMARC بشكل كامل.',
      ],
    ],
  },
  'managed-vs-in-house': {
    category: 'managed-it',
    minutes: 6,
    date: '2026-11-10',
    services: ['managed-it', 'help-desk'],
    body: [
      [
        'Hiring one IT employee looks cheaper than a managed service, until you add up what that role really costs and what it can’t cover.',
        { h2: 'The hidden costs' },
        { ul: ['Salary, insurance and benefits', 'Training and certifications', 'Tools and licences for monitoring', 'Cover for holidays, sick days and resignations'] },
        { h2: 'What one person can’t do' },
        'Nobody is an expert in networks, security, cameras and ERP at once. A managed service gives you a team with all of those skills for a fixed monthly fee, and your internal person, if you have one, gets backup.',
      ],
      [
        'يبدو توظيف موظف تقنية واحد أرخص من الخدمة المُدارة، إلى أن تحسب التكلفة الحقيقية لهذا الدور وما لا يستطيع تغطيته.',
        { h2: 'التكاليف الخفية' },
        { ul: ['الراتب والتأمينات والمزايا', 'التدريب والشهادات', 'أدوات المراقبة وتراخيصها', 'تغطية الإجازات والمرض والاستقالة'] },
        { h2: 'ما لا يستطيع شخص واحد فعله' },
        'لا يوجد شخص خبير في الشبكات والأمن والكاميرات وأنظمة ERP في آن واحد. تمنحك الخدمة المُدارة فريقًا يملك كل هذه المهارات برسوم شهرية ثابتة، ويحصل موظفك الداخلي، إن وُجد، على دعم إضافي.',
      ],
    ],
  },
  'ip-camera-questions': {
    category: 'surveillance',
    minutes: 4,
    date: '2026-10-27',
    services: ['surveillance'],
    body: [
      [
        'Cameras are easy to buy and easy to get wrong. Answer these questions before anyone drills a hole.',
        { ul: ['What exactly must each camera see: faces, plates or general activity?', 'How many days of footage do you need to keep?', 'Is there enough light at night?', 'Who may watch live and recorded footage?', 'Where will the recorder sit, and is it protected?', 'Can the network carry the video traffic?', 'Who maintains the system after installation?'] },
        'Get these right and the rest is installation.',
      ],
      [
        'شراء الكاميرات سهل، والخطأ فيها سهل أيضًا. أجب عن هذه الأسئلة قبل أن يبدأ أي تركيب.',
        { ul: ['ماذا يجب أن ترى كل كاميرا بالضبط: الوجوه أم اللوحات أم النشاط العام؟', 'كم يومًا من التسجيلات تحتاج إلى الاحتفاظ به؟', 'هل الإضاءة كافية ليلًا؟', 'من يُسمح له بمشاهدة البث والتسجيلات؟', 'أين سيوضع جهاز التسجيل، وهل هو محمي؟', 'هل تتحمّل الشبكة حجم بيانات الفيديو؟', 'من سيتولى صيانة النظام بعد التركيب؟'] },
        'إذا أجبت عنها جيدًا، يصبح الباقي مجرد تركيب.',
      ],
    ],
  },
}

export const posts = (Object.keys(postExtra) as PostId[]).map((id) => {
  const x = postExtra[id]
  return {
    slug: id,
    title: b(INS.en.posts[id].title, INS.ar.posts[id].title),
    excerpt: b(INS.en.posts[id].excerpt, INS.ar.posts[id].excerpt),
    body: brt(x.body[0] as never, x.body[1] as never),
    publishedAt: new Date(`${x.date}T08:00:00Z`).toISOString(),
    readingMinutes: x.minutes,
    ...(x.video ? { videoUrl: x.video } : {}),
    _category: x.category,
    _services: x.services,
    _cover: x.cover,
    _real: Boolean(x.real),
  }
})

export const guides = (
  [
    ['security-checklist', 'shieldCheck'],
    ['new-office', 'building'],
  ] as const
).map(([id, icon], i) => ({
  slug: id,
  icon,
  order: (i + 1) * 10,
  gated: true,
  title: b(INS.en.guides[id].title, INS.ar.guides[id].title),
  summary: b(INS.en.guides[id].body, INS.ar.guides[id].body),
}))

/* ------------------------------------------------------------------ Proof & company */

export const clientLogos: { slug: string; name: string; file: string }[] = [
  ['rmg', 'RMG Group'],
  ['evaco', 'Evaco'],
  ['euronox', 'Euronox'],
  ['canon-medical', 'Canon Medical'],
  ['hassan-allam', 'Hassan Allam Properties'],
  ['e-espresso', 'E Espresso'],
  ['egy-property', 'Egy Property'],
  ['elbadr', 'Elbadr Light Industries'],
  ['am-medical', 'AM Medical'],
  ['just-finance', 'Just Finance'],
].map(([slug, name]) => ({ slug: slug!, name: name!, file: `public/clients/${slug}.webp` }))

/** Vendor partners shown on the homepage. Logos: public/partners/<slug>.png (official artwork, trimmed, transparent). */
export const partners = (
  [
    ['ldc', 'LDC Link Datacenter', 'https://www.linkdatacenter.net'],
    ['sophos', 'Sophos', 'https://www.sophos.com'],
    ['fortinet', 'Fortinet', 'https://www.fortinet.com'],
    ['kaspersky', 'Kaspersky', 'https://www.kaspersky.com'],
    ['uniview', 'Uniview', 'https://www.uniview.com'],
    ['hikvision', 'Hikvision', 'https://www.hikvision.com'],
    ['quanta-crypto', 'QuantaCrypto', 'https://quanta-crypto.com/'],
  ] as const
).map(([slug, name, website], i) => ({ slug, name, website, file: `public/partners/${slug}.png`, order: (i + 1) * 10 }))

/** Partners removed from the site; the apply script deletes them from existing databases. */
export const removedPartners = ['Microsoft', 'Dell Technologies', 'HP', 'Grandstream', 'Odoo']

export const team = [
  [['Founder & CEO', 'المؤسس والرئيس التنفيذي'], ['Leads strategy and key client relationships.', 'يقود الاستراتيجية والعلاقات مع كبار العملاء.']],
  [['Head of Engineering', 'رئيس قسم الهندسة'], ['Designs networks, security and every major rollout.', 'يصمم الشبكات والأمن وكل المشروعات الكبرى.']],
  [['Service Desk Lead', 'قائد مكتب الدعم'], ['Makes sure every ticket gets an owner and an answer.', 'يتأكد من أن لكل تذكرة مسؤولًا وردًّا.']],
  [['ERP Consultant', 'استشاري أنظمة ERP'], ['Implements Odoo around how clients really work.', 'يطبّق Odoo وفق طريقة عمل العملاء الفعلية.']],
].map(([role, bio], i) => ({
  slug: `team-member-${i + 1}`,
  order: (i + 1) * 10,
  name: b('Name Surname', 'الاسم واللقب'),
  role: b(role![0], role![1]),
  bio: b(bio![0], bio![1]),
}))

export const jobs = [
  {
    slug: 'field-network-engineer',
    title: b('Field Network Engineer', 'مهندس شبكات ميداني'),
    department: b('Engineering', 'الهندسة'),
    location: b('Cairo, Egypt', 'القاهرة، مصر'),
    employmentType: 'full-time',
    summary: b(
      'Install, configure and troubleshoot networks, Wi-Fi and cameras at client sites across Greater Cairo.',
      'تركيب وإعداد واستكشاف أعطال الشبكات والواي فاي والكاميرات في مواقع العملاء بالقاهرة الكبرى.',
    ),
    description: brt(
      [
        { h3: 'You will' },
        { ul: ['Install and configure switches, firewalls and access points', 'Plan and supervise structured cabling', 'Document every site you touch'] },
        { h3: 'You have' },
        { ul: ['2+ years of hands-on networking', 'CCNA or equivalent knowledge', 'A driving licence and clear communication with clients'] },
      ],
      [
        { h3: 'مهامك' },
        { ul: ['تركيب وإعداد المحوّلات والجدران النارية ونقاط الوصول', 'التخطيط لتمديدات الكابلات والإشراف عليها', 'توثيق كل موقع تعمل فيه'] },
        { h3: 'متطلبات الوظيفة' },
        { ul: ['خبرة عملية في الشبكات لا تقل عن سنتين', 'معرفة بمستوى CCNA أو ما يعادله', 'رخصة قيادة وتواصل واضح مع العملاء'] },
      ],
    ),
  },
  {
    slug: 'help-desk-technician',
    title: b('Help Desk Technician', 'فني مكتب دعم'),
    department: b('Service desk', 'مكتب الدعم'),
    location: b('Cairo, Egypt (hybrid)', 'القاهرة، مصر (عمل مرن)'),
    employmentType: 'full-time',
    summary: b(
      'Be the first voice our clients hear: solve issues remotely and keep every ticket moving.',
      'كن أول صوت يسمعه عملاؤنا: حل المشكلات عن بُعد وتابع كل تذكرة حتى نهايتها.',
    ),
    description: brt(
      [
        { h3: 'You will' },
        { ul: ['Answer calls, WhatsApp messages and portal tickets', 'Fix Windows, Microsoft 365 and printer issues remotely', 'Escalate clearly when a visit is needed'] },
        { h3: 'You have' },
        { ul: ['1+ year in IT support', 'Good Arabic and English', 'Patience and a habit of writing things down'] },
      ],
      [
        { h3: 'مهامك' },
        { ul: ['الرد على المكالمات ورسائل واتساب وتذاكر البوابة', 'حل مشكلات Windows وMicrosoft 365 والطابعات عن بُعد', 'التصعيد بوضوح عند الحاجة إلى زيارة'] },
        { h3: 'متطلبات الوظيفة' },
        { ul: ['خبرة سنة على الأقل في الدعم الفني', 'إجادة العربية والإنجليزية', 'الصبر وعادة تدوين كل شيء'] },
      ],
    ),
  },
].map((j, i) => ({ ...j, order: (i + 1) * 10, isOpen: true, publishedAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString() }))

/* ------------------------------------------------------------------ Globals */

const CV = both('Coverage')
export const offices = (['cairo'] as const).map((id) => ({
  city: b(CV.en.cities[id].name, CV.ar.cities[id].name),
  role: b(CV.en.cities[id].role, CV.ar.cities[id].role),
  hq: id === 'cairo',
  address:
    id === 'cairo'
      ? b('34 Dr. Naguib Mahfouz St., Nasr City, Cairo, Egypt', '34 شارع د. نجيب محفوظ، مدينة نصر، القاهرة، مصر')
      : b('', ''),
  phone: id === 'cairo' ? '+20 108 085 5155' : '',
  mapUrl: id === 'cairo' ? 'https://maps.google.com/?q=Nasr+City+Cairo' : '',
  lon: { cairo: 31.24 }[id],
  lat: { cairo: 30.04 }[id],
}))

/* ------------------------------------------------------------------ Pages */

const IN = both('Intents')
const intentHref: Record<string, string> = {
  support: '/plans',
  'new-office': '/services/network',
  cameras: '/services/surveillance',
  security: '/services/cybersecurity',
}
const intentIcon: Record<string, string> = {
  support: 'lifeBuoy',
  'new-office': 'building',
  cameras: 'cctv',
  security: 'shield',
}

const R = both('Results')
const stat = (id: keyof typeof R.en.items, value: number, decimals = 0) => ({
  value,
  decimals,
  label: b(R.en.items[id].label, R.ar.items[id].label),
  suffix: b(R.en.items[id].suffix, R.ar.items[id].suffix),
})
// PLACEHOLDER: all five numbers need real figures from Charge+.
const stats = [
  stat('clients', 120),
  stat('devices', 1500),
  stat('response', 15),
  stat('uptime', 99.9, 1),
  stat('years', 8),
]

export function homePage(hero: { en: Record<string, unknown>; ar: Record<string, unknown> }) {
  const words = (hero.en.words as string[]).map((w, i) => ({ word: b(w, (hero.ar.words as string[])[i]!) }))
  const h = (k: string) => b(hero.en[k] as string, hero.ar[k] as string)
  return {
    slug: 'home',
    title: b('Home', 'الرئيسية'),
    layout: [
      {
        blockType: 'hero',
        eyebrow: h('eyebrow'),
        headline: h('headline'),
        typedPrefix: h('typedPrefix'),
        srWords: h('srWords'),
        words,
        accent: h('accent'),
        body: h('body'),
        trustCount: 120, // PLACEHOLDER
      },
      { blockType: 'clientLogos' },
      {
        blockType: 'intents',
        items: Object.keys(intentHref).map((id) => {
          const e = IN.en.items[id as keyof typeof IN.en.items]
          const a = IN.ar.items[id as keyof typeof IN.ar.items]
          return {
            icon: intentIcon[id],
            href: intentHref[id],
            title: b(e.title, a.title),
            body: b(e.body, a.body),
            cta: b(e.cta, a.cta),
          }
        }),
      },
      { blockType: 'services' },
      { blockType: 'stats', items: stats },
      { blockType: 'caseStudies' },
      { blockType: 'plans', showCompareLink: true },
      { blockType: 'healthCheck' },
      { blockType: 'testimonials' },
      { blockType: 'partners' },
      { blockType: 'coverage' },
      { blockType: 'insights', showGuides: true },
      { blockType: 'videos' },
      { blockType: 'cta' },
    ],
  }
}

const legalNote = (en: string, ar: string) =>
  brt(
    [
      { quote: 'PLACEHOLDER: this text is a draft for layout only. It must be replaced by wording approved by Charge+’s legal adviser before launch.' },
      { h2: en },
      'This page explains how Charge+ handles information. The final text will describe what we collect, why, how long we keep it, who we share it with, and how to contact us about your data.',
      { h2: 'Contact' },
      'Questions about this page: info@chargepluscs.com.',
    ],
    [
      { quote: 'نص مؤقت: هذا النص مسودة للتصميم فقط، ويجب استبداله بصياغة يعتمدها المستشار القانوني لـ Charge+ قبل الإطلاق.' },
      { h2: ar },
      `توضح هذه الصفحة كيف تتعامل ${CP} مع المعلومات. سيصف النص النهائي ما نجمعه ولماذا ومدة الاحتفاظ به ومع من نشاركه وكيف تتواصل معنا بشأن بياناتك.`,
      { h2: 'التواصل' },
      'للاستفسارات حول هذه الصفحة: info@chargepluscs.com.',
    ],
  )

export const pages = [
  {
    slug: 'about',
    title: b('About us', 'من نحن'),
    layout: [
      {
        blockType: 'pageHero',
        eyebrow: b('About Charge+', `عن ${CP}`),
        lead: b('One accountable partner', 'شريك واحد مسؤول'),
        accent: b('for all your IT.', 'عن كل تقنيتك.'),
        lede: b(
          'Charge+ designs, runs and secures the IT of growing businesses across Egypt, from the network cable to the help desk ticket.',
          `تصمم ${CP} تقنية المعلومات للشركات النامية في أنحاء مصر وتديرها وتؤمّنها، من كابل الشبكة إلى تذكرة الدعم الفني.`,
        ),
        showWhatsApp: true,
        secondary: { label: b('See our work', 'شاهد أعمالنا'), href: '/case-studies' },
      },
      {
        blockType: 'content',
        tone: 'light',
        eyebrow: b('Our story', 'قصتنا'),
        lead: b('Built for companies', 'صُممت للشركات'),
        accent: b('without an IT department.', 'التي لا تملك قسم تقنية.'),
        body: brt(
          [
            'PLACEHOLDER story. Charge+ started with a simple idea: small and mid-sized companies deserve the same reliable IT as large enterprises, without hiring a whole department.',
            'Today our engineers support offices, factories, clinics and call centers across Egypt, from Greater Cairo and Alexandria to the industrial cities.',
            { h2: 'How we work' },
            { ul: ['One team for network, security, devices, cameras and software', 'Clear response times and monthly reporting', 'Documentation you own, so you are never locked in'] },
          ],
          [
            `قصة مؤقتة. بدأت ${CP} بفكرة بسيطة: تستحق الشركات الصغيرة والمتوسطة تقنية موثوقة مثل الشركات الكبرى، دون الحاجة إلى توظيف قسم كامل.`,
            'اليوم يدعم مهندسونا المكاتب والمصانع والعيادات ومراكز الاتصال في أنحاء مصر، من القاهرة الكبرى والإسكندرية إلى المدن الصناعية.',
            { h2: 'كيف نعمل' },
            { ul: ['فريق واحد للشبكات والأمن والأجهزة والكاميرات والبرمجيات', 'أوقات استجابة واضحة وتقارير شهرية', 'توثيق تملكه أنت، فلا تكون مقيّدًا بنا أبدًا'] },
          ],
        ),
      },
      { blockType: 'stats', items: stats },
      { blockType: 'team' },
      { blockType: 'partners' },
      { blockType: 'clientLogos' },
      { blockType: 'cta' },
    ],
  },
  {
    slug: 'contact',
    title: b('Contact', 'تواصل معنا'),
    layout: [
      {
        blockType: 'pageHero',
        eyebrow: b('Contact', 'تواصل معنا'),
        lead: b("Let's talk", 'لنتحدث'),
        accent: b('about your IT.', 'عن تقنيتك.'),
        lede: b(
          'Message us on WhatsApp for the fastest reply. A real engineer answers, usually within minutes during working hours.',
          'راسلنا على واتساب للحصول على أسرع رد. يرد عليك مهندس حقيقي، عادةً خلال دقائق في ساعات العمل.',
        ),
        showWhatsApp: true,
      },
      { blockType: 'contactForm' },
      { blockType: 'contact' },
      { blockType: 'faq', topic: 'general' },
    ],
  },
  {
    slug: 'careers',
    title: b('Careers', 'الوظائف'),
    layout: [
      {
        blockType: 'pageHero',
        eyebrow: b('Careers', 'الوظائف'),
        lead: b('Do your best work', 'قدّم أفضل ما لديك'),
        accent: b('in IT that matters.', 'في تقنية تصنع فرقًا.'),
        lede: b(
          'Real projects, real clients and a team that shares what it knows. See our open roles below.',
          'مشروعات حقيقية وعملاء حقيقيون وفريق يشارك ما يعرفه. اطّلع على الوظائف المتاحة أدناه.',
        ),
        showWhatsApp: false,
        secondary: { label: b('See open roles', 'الوظائف المتاحة'), href: '/careers#open-roles' },
      },
      {
        blockType: 'content',
        tone: 'mint',
        eyebrow: b('Why Charge+', `لماذا ${CP}`),
        lead: b('Grow with', 'تطوّر مع'),
        accent: b('every project.', 'كل مشروع.'),
        body: brt(
          [
            'PLACEHOLDER. You will work on networks, security, cameras and software for many kinds of businesses, with engineers who explain what they do and why.',
            { ul: ['Paid certifications and training', 'Clear career steps from support to engineering', 'Projects across Egypt'] },
          ],
          [
            'نص مؤقت. ستعمل على الشبكات والأمن والكاميرات والبرمجيات لأنواع مختلفة من الشركات، مع مهندسين يشرحون ما يفعلونه ولماذا.',
            { ul: ['شهادات وتدريب مدفوع', 'مسار مهني واضح من الدعم إلى الهندسة', 'مشروعات في أنحاء مصر'] },
          ],
        ),
      },
      { blockType: 'jobs' },
    ],
  },
  {
    slug: 'privacy',
    title: b('Privacy policy', 'سياسة الخصوصية'),
    layout: [
      {
        blockType: 'pageHero',
        eyebrow: b('Legal', 'قانوني'),
        lead: b('Privacy', 'سياسة'),
        accent: b('policy.', 'الخصوصية.'),
        showWhatsApp: false,
      },
      { blockType: 'content', tone: 'light', body: legalNote('What this policy covers', 'نطاق هذه السياسة') },
    ],
  },
  {
    slug: 'terms',
    title: b('Terms of use', 'شروط الاستخدام'),
    layout: [
      {
        blockType: 'pageHero',
        eyebrow: b('Legal', 'قانوني'),
        lead: b('Terms', 'شروط'),
        accent: b('of use.', 'الاستخدام.'),
        showWhatsApp: false,
      },
      { blockType: 'content', tone: 'light', body: legalNote('Using this website', 'استخدام هذا الموقع') },
    ],
  },
]
