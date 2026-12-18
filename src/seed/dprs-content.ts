/**
 * DPRS content (English + Arabic): the /dprs page, its FAQs, the plan-comparison row and the
 * plan-card highlight. Real content, not placeholder. Applied by `src/seed/dprs-apply.ts`.
 *
 * DPRS (Device Performance Reporting System) is Charge+'s own client portal, included in every
 * plan. Feature claims follow the DPRS app (docs in ~/Documents/DPRS, dprs-stitch-spec.md).
 */
import { b } from './helpers'

const LRM = '‎'

export const dprsPage = {
  slug: 'dprs',
  title: b('DPRS client portal', 'بوابة العملاء DPRS'),
  meta: {
    title: b('DPRS: see everything we do for your IT', 'DPRS: شاهد كل ما نقدّمه لتقنيتك'),
    description: b(
      'DPRS is the Charge+ client portal, included in every plan: devices, warranties, tickets, on-site visit reports and IT costs, live in Arabic or English.',
      'DPRS هي بوابة عملاء Charge+ المشمولة في كل باقة: الأجهزة والضمانات والتذاكر وتقارير الزيارات وتكاليف التقنية، مباشرةً بالعربية أو الإنجليزية.',
    ),
  },
  layout: [
    {
      blockType: 'pageHero',
      eyebrow: b('DPRS · Included in every plan', 'DPRS · مشمول في كل باقة'),
      lead: b('Your IT,', 'تقنيتك'),
      accent: b('fully visible.', 'أمامك بكل وضوح.'),
      lede: b(
        'DPRS (Device Performance Reporting System) is the client portal we built for our own clients. You see every device, every ticket, every on-site visit and every pound spent, live, in Arabic or English.',
        'DPRS (نظام تقارير أداء الأجهزة) هي بوابة العملاء التي طوّرناها لعملائنا. ترى كل جهاز وكل تذكرة وكل زيارة ميدانية وكل جنيه يُنفق، مباشرةً وبالعربية أو الإنجليزية.',
      ),
      showWhatsApp: true,
      secondary: { label: b('See the plans', 'شاهد الباقات'), href: '/plans' },
    },
    {
      blockType: 'dprs',
      eyebrow: b('Your client portal', 'بوابة العملاء الخاصة بك'),
      lead: b('One login.', 'تسجيل دخول واحد،'),
      accent: b('Your whole IT picture.', 'وصورة كاملة لتقنيتك.'),
      showPageLink: false,
    },
    {
      blockType: 'features',
      tone: 'light',
      anchor: 'portal',
      eyebrow: b('What you see', 'ما تراه'),
      lead: b('Everything we manage,', 'كل ما نديره،'),
      accent: b('in one place.', 'في مكان واحد.'),
      lede: b(
        'Six views that replace the spreadsheets, emails and phone calls you use today to keep track of your IT.',
        'ست شاشات تغنيك عن الجداول والرسائل والمكالمات التي تستخدمها اليوم لمتابعة تقنيتك.',
      ),
      items: [
        {
          icon: 'laptop',
          title: b('Devices and warranties', 'الأجهزة والضمانات'),
          body: b(
            'Every laptop, PC, printer and network device with its user, location, specs and warranty date. Warranties are flagged before they run out.',
            'كل لابتوب وكمبيوتر وطابعة وجهاز شبكة مع المستخدم والموقع والمواصفات وتاريخ الضمان، مع تنبيه قبل انتهاء الضمان.',
          ),
        },
        {
          icon: 'wrench',
          title: b('Repairs and spare parts', 'الإصلاحات وقطع الغيار'),
          body: b(
            'The full maintenance history of each device: what was fixed, which parts were replaced and what they cost.',
            'السجل الكامل لصيانة كل جهاز: ما تم إصلاحه، وما تم تغييره من قطع، وتكلفة كل ذلك.',
          ),
        },
        {
          icon: 'ticket',
          title: b('Help-desk tickets', 'تذاكر الدعم الفني'),
          body: b(
            'Your team raises tickets in the portal and follows them to the end, with response and resolution times measured against your plan.',
            'يفتح فريقك التذاكر من البوابة ويتابعها حتى الحل، مع قياس أوقات الاستجابة والحل مقارنةً بباقتك.',
          ),
        },
        {
          icon: 'clipboardCheck',
          title: b('On-site visit reports', 'تقارير الزيارات الميدانية'),
          body: b(
            'Every visit by our engineers is logged with the work done. You review and acknowledge each report.',
            'تُسجَّل كل زيارة لمهندسينا مع الأعمال التي تمت، وتراجع أنت كل تقرير وتعتمده.',
          ),
        },
        {
          icon: 'wallet',
          title: b('IT costs and budgets', 'تكاليف التقنية والميزانيات'),
          body: b(
            'Service fees, recurring costs, parts and devices in one view, in EGP, with a budget per category and the total cost of each device.',
            'رسوم الخدمة والتكاليف المتكررة والقطع والأجهزة في شاشة واحدة بالجنيه المصري، مع ميزانية لكل فئة والتكلفة الإجمالية لكل جهاز.',
          ),
        },
        {
          icon: 'refresh',
          title: b('Refresh Advisor', 'مستشار التحديث'),
          body: b(
            'Scores every device by age, repairs and cost, then tells you what to replace, what to watch and what to keep.',
            'يقيّم كل جهاز حسب العمر والإصلاحات والتكلفة، ثم يوضح لك ما يجب استبداله وما يحتاج متابعة وما يمكن إبقاؤه.',
          ),
        },
      ],
    },
    {
      blockType: 'features',
      tone: 'mint',
      eyebrow: b('Built for your company', 'مصمم لشركتك'),
      lead: b('Made in Egypt,', 'صُنع في مصر،'),
      accent: b('for how you work.', 'على طريقة عملك.'),
      items: [
        {
          icon: 'languages',
          title: b('Arabic and English', 'بالعربية والإنجليزية'),
          body: b(
            'The portal and its reports work in both languages, so everyone uses the one they prefer.',
            'تعمل البوابة وتقاريرها باللغتين، ليستخدم كل شخص اللغة التي يفضلها.',
          ),
        },
        {
          icon: 'users',
          title: b('The right view for each person', 'الصلاحية المناسبة لكل شخص'),
          body: b(
            'Managers see devices and costs, accountants see costs and approvals, and staff see only their own tickets.',
            'يرى المديرون الأجهزة والتكاليف، ويرى المحاسبون التكاليف والموافقات، ولا يرى الموظفون إلا تذاكرهم.',
          ),
        },
        {
          icon: 'fileSpreadsheet',
          title: b('Reports you can share', 'تقارير قابلة للمشاركة'),
          body: b(
            'Export fleet, cost and visit reports to Excel or PDF for management meetings and audits.',
            'صدّر تقارير الأجهزة والتكاليف والزيارات إلى Excel أو PDF لاجتماعات الإدارة والمراجعات.',
          ),
        },
        {
          icon: 'lock',
          title: b('Your data stays yours', 'بياناتك تخصك وحدك'),
          body: b(
            'Each company sees only its own data, and every person signs in with their own account.',
            'لا ترى كل شركة إلا بياناتها، ويدخل كل شخص بحسابه الخاص.',
          ),
        },
      ],
    },
    {
      blockType: 'plans',
      showCompareLink: true,
      eyebrow: b('Included in every plan', 'مشمول في كل باقة'),
      lead: b('No extra licence.', 'بلا ترخيص إضافي.'),
      accent: b('DPRS comes with every plan.', 'DPRS مع كل باقة.'),
      lede: b(
        `Core+, Advance+ and Prime+ all include DPRS, set up and kept up to date by our team.`,
        `تشمل باقات Core+${LRM} وAdvance+${LRM} وPrime+${LRM} نظام DPRS، ويتولى فريقنا إعداده وتحديثه.`,
      ),
    },
    {
      blockType: 'faq',
      topic: 'dprs',
      eyebrow: b('DPRS questions', 'أسئلة عن DPRS'),
    },
    {
      blockType: 'cta',
      lead: b('See DPRS', 'شاهد DPRS'),
      accent: b('with your own eyes.', 'بنفسك.'),
      body: b(
        'Message us on WhatsApp and we will walk you through the portal with demo data in a short call.',
        'راسلنا على واتساب وسنعرض لك البوابة ببيانات تجريبية في مكالمة قصيرة.',
      ),
    },
  ],
}

const faq = (n: number, q: [string, string], a: [string, string]) => ({
  slug: `faq-dprs-${n}`,
  order: 500 + n * 10,
  topic: 'dprs',
  question: b(...q),
  answer: b(...a),
})

export const dprsFaqs = [
  faq(1, ['What is DPRS?', 'ما هو DPRS؟'], [
    'DPRS (Device Performance Reporting System) is the Charge+ client portal. It shows your devices, tickets, on-site visits and IT costs in one place.',
    'DPRS (نظام تقارير أداء الأجهزة) هو بوابة عملاء Charge+، ويعرض أجهزتك وتذاكرك وزياراتنا الميدانية وتكاليف التقنية في مكان واحد.',
  ]),
  faq(2, ['Does DPRS cost extra?', 'هل يتطلب DPRS تكلفة إضافية؟'], [
    'No. DPRS is included in every plan: Core+, Advance+ and Prime+.',
    `لا. DPRS مشمول في كل الباقات: Core+${LRM} وAdvance+${LRM} وPrime+${LRM}.`,
  ]),
  faq(3, ['Who in our company can use it?', 'من يمكنه استخدامه في شركتنا؟'], [
    'You decide. Managers can see devices, costs and reports, accountants can review and approve costs, and staff can raise and follow their own tickets.',
    'أنت من يحدد. يرى المديرون الأجهزة والتكاليف والتقارير، ويراجع المحاسبون التكاليف ويعتمدونها، ويفتح الموظفون تذاكرهم ويتابعونها.',
  ]),
  faq(4, ['Who keeps the data up to date?', 'من يحدّث البيانات؟'], [
    'Our team. We register your devices when we start, then log every ticket, repair and visit as we work. No spreadsheet for you to maintain.',
    'فريقنا. نسجّل أجهزتك عند البدء، ثم نسجّل كل تذكرة وإصلاح وزيارة أثناء العمل، فلا تحتاج إلى متابعة أي جداول.',
  ]),
  faq(5, ['Is our data private?', 'هل بياناتنا خاصة؟'], [
    'Yes. Each company sees only its own data, every person signs in with their own account, and the connection is encrypted.',
    'نعم. لا ترى كل شركة إلا بياناتها، ويدخل كل شخص بحسابه الخاص، والاتصال مشفّر.',
  ]),
  faq(6, ['Can we use DPRS without a Charge+ plan?', 'هل يمكن استخدام DPRS دون باقة من Charge+؟'], [
    'DPRS comes with our managed IT plans today. Working with another provider? Message us on WhatsApp and ask about DPRS on its own.',
    'يأتي DPRS حاليًا مع باقات إدارة التقنية لدينا. تتعامل مع مزوّد آخر؟ راسلنا على واتساب واسأل عن DPRS بشكل مستقل.',
  ]),
]

/** First row of the plan comparison table: DPRS, in every plan. */
export const dprsPlanFeature = {
  slug: 'feature-dprs',
  order: 1,
  group: b('Visibility', 'المتابعة والشفافية'),
  label: b('DPRS client portal', 'بوابة العملاء DPRS'),
  description: b(
    'Devices, tickets, visit reports and IT costs, live in one place',
    'الأجهزة والتذاكر وتقارير الزيارات وتكاليف التقنية مباشرةً في مكان واحد',
  ),
}

/** First highlight on every plan card. */
export const dprsHighlight = b('DPRS client portal included', 'بوابة العملاء DPRS مشمولة')

/** Old plan-card highlight that made DPRS look like an Advance+ extra; reworded on apply. */
export const oldDprsHighlight = {
  en: ['Network mapping, profiling and DPRS monitoring', 'Network mapping and profiling'],
  ar: ['خريطة الشبكة وتوصيف الأصول ومراقبة DPRS', 'خريطة الشبكة وتوصيف الأصول'],
} as const

/** Old comparison row this replaces (label in English). */
export const oldDprsRowLabel = 'DPRS monitoring'
