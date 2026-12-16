/**
 * Everything the import writes as text, in English and Arabic: titles, summaries, descriptions,
 * spec rows, alt texts and meta texts (decisions D5, D6 in docs/OLD_SITE_MIGRATION.md).
 * Built only from parsed values; a value that wasn't found is left out, never invented.
 * Brand and model names stay in Latin letters in Arabic, the way people search for them.
 */
import { rt } from '../seed/helpers'
import type { LaptopSpecs } from './laptops'
import type { CameraForm, SurveillanceSpecs } from './surveillance'
import { fit } from './text'
import type { Bi } from './types'

export const SITE = 'Charge+'
/** meta.title is used as the full page title, so it carries the brand itself. */
export const META_TITLE_MAX = 60
export const META_DESC_MAX = 155
const SUFFIX = ` | ${SITE}`

type RtNode = Parameters<typeof rt>[1]

/** A spec row: `key` for the category's template rows (the template sets their label). */
export type SpecRow = { key: string | null; label: Bi | null; value: Bi }

/** A value of any type in both languages (rich text, …). */
export type BiOf<T> = { en: T; ar: T }

export type ProductCopy = {
  title: Bi
  summary: Bi
  description: BiOf<unknown>
  specs: SpecRow[]
  alt: Bi
  metaTitle: Bi
  metaDescription: Bi
}


const same = (v: string): Bi => ({ en: v, ar: v })
const row = (key: string, value: string | Bi): SpecRow => ({ key, label: null, value: typeof value === 'string' ? same(value) : value })
const extra = (label: Bi, value: string | Bi): SpecRow => ({ key: null, label, value: typeof value === 'string' ? same(value) : value })

/** "Used Dell Latitude 5410 – Core i5-10310U, 8GB RAM" + parts while they fit, then " | Charge+". */
export function metaTitle(base: string, parts: string[], sep = ', '): string {
  const room = META_TITLE_MAX - SUFFIX.length
  let t = fit(base, room)
  let first = true
  for (const p of parts) {
    const next = `${t}${first ? ' – ' : sep}${p}`
    if (next.length > room) break
    t = next
    first = false
  }
  return `${t}${SUFFIX}`
}

/** The first wording that fits whole; only if none does, the last one cut at a word. */
export const metaDescription = (...options: string[]) =>
  options.find((o) => o.length <= META_DESC_MAX) ?? fit(options[options.length - 1]!, META_DESC_MAX)

/** "a 4-channel", "an 8-channel". */
const a = (next: string) => (/^(8|11|18|8\d)\b|^[aeio]/i.test(next) ? `an ${next}` : `a ${next}`)

/* ------------------------------------------------------------------ Laptops */

const AR_GEN: Record<number, string> = {
  6: 'السادس',
  7: 'السابع',
  8: 'الثامن',
  9: 'التاسع',
  10: 'العاشر',
  11: 'الحادي عشر',
  12: 'الثاني عشر',
  13: 'الثالث عشر',
  14: 'الرابع عشر',
}
const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
const gb = (n: number) => (n >= 1000 && n % 1000 === 0 ? `${n / 1000} TB` : `${n} GB`)
const gbAr = (n: number) => (n >= 1000 && n % 1000 === 0 ? `${n / 1000} تيرابايت` : `${n} جيجابايت`)
const ghz = (n: number) => n.toFixed(2).replace(/0$/, '')

const workstation = (s: LaptopSpecs) => /Precision|ZBook/i.test(s.model)

export function laptopCopy(s: LaptopSpecs, title: string): ProductCopy {
  const name = `${s.brand} ${s.model}`
  const storage = s.storageGb ? `${gb(s.storageGb)}${s.storageType ? ` ${s.storageType}` : ''}` : null
  const storageAr = s.storageGb ? `${gbAr(s.storageGb)}${s.storageType ? ` ${s.storageType}` : ''}` : null
  const res = [s.resLabel, s.resDims].filter(Boolean).join(' ') || null
  const cpuShort = s.cpu?.replace(/^Intel |^AMD /, '') ?? null

  // Template rows (labels come from the category template).
  const cpuDetail = {
    en: [
      s.cores && s.threads ? `${s.cores} cores / ${s.threads} threads` : null,
      s.baseGhz && s.boostGhz ? `${ghz(s.baseGhz)}–${ghz(s.boostGhz)} GHz` : s.boostGhz ? `up to ${ghz(s.boostGhz)} GHz` : s.baseGhz ? `${ghz(s.baseGhz)} GHz` : null,
      s.cacheMb ? `${s.cacheMb} MB cache` : null,
      s.gen ? `${ordinal(s.gen)} Gen` : null,
    ].filter(Boolean).join(' · '),
    ar: [
      s.cores && s.threads ? `${s.cores} أنوية / ${s.threads} مسارات` : null,
      s.baseGhz && s.boostGhz ? `${ghz(s.baseGhz)}–${ghz(s.boostGhz)} جيجاهرتز` : s.boostGhz ? `حتى ${ghz(s.boostGhz)} جيجاهرتز` : s.baseGhz ? `${ghz(s.baseGhz)} جيجاهرتز` : null,
      s.cacheMb ? `ذاكرة مخبئية ${s.cacheMb} ميجابايت` : null,
      s.gen && AR_GEN[s.gen] ? `الجيل ${AR_GEN[s.gen]}` : null,
    ].filter(Boolean).join(' · '),
  }
  const gpu: Bi | null = s.gpu ? same(s.gpu) : s.gpuDedicated ? null : { en: 'Integrated graphics', ar: 'رسومات مدمجة' }
  const gpuDetail: Bi = s.gpuDedicated
    ? { en: s.gpuMemGb ? `Dedicated, ${s.gpuMemGb} GB` : 'Dedicated', ar: s.gpuMemGb ? `مخصص، ${s.gpuMemGb} جيجابايت` : 'مخصص' }
    : { en: 'Integrated', ar: 'مدمج' }
  const memDetail = {
    en: [s.ramType, s.ramMhz ? `${s.ramMhz} MHz` : null, s.ramMaxGb ? `up to ${s.ramMaxGb} GB` : null].filter(Boolean).join(' · '),
    ar: [s.ramType, s.ramMhz ? `${s.ramMhz} ميجاهرتز` : null, s.ramMaxGb ? `حتى ${s.ramMaxGb} جيجابايت` : null].filter(Boolean).join(' · '),
  }
  const display = {
    en: [s.screenInch ? `${s.screenInch}"` : null, res, s.touch ? 'touchscreen' : null].filter(Boolean).join(' ').replace(/ touchscreen$/, ', touchscreen'),
    ar: [s.screenInch ? `${s.screenInch} بوصة` : null, res].filter(Boolean).join(' ') + (s.touch ? '، شاشة لمس' : ''),
  }
  const specs: SpecRow[] = [
    row('cpu-family', s.cpuFamily),
    ...(s.cpu ? [row('processor', s.cpu)] : []),
    ...(cpuDetail.en ? [row('processor-detail', cpuDetail)] : []),
    ...(gpu ? [row('graphics', gpu)] : []),
    row('graphics-detail', gpuDetail),
    ...(s.ramGb ? [row('memory', String(s.ramGb))] : []),
    ...(memDetail.en ? [row('memory-detail', memDetail)] : []),
    ...(storage && storageAr ? [row('storage', { en: storage, ar: storageAr })] : []),
    ...(s.screenInch ? [row('screen', String(s.screenInch))] : []),
    ...(display.en ? [row('display', display)] : []),
    ...(s.batteryHours ? [row('battery', { en: `Up to ${s.batteryHours} hours`, ar: `حتى ${s.batteryHours} ساعات` })] : []),
  ]

  const kind = workstation(s) ? { en: 'mobile workstation', ar: 'محطة عمل محمولة' } : { en: 'business laptop', ar: 'لابتوب أعمال' }
  const sizeEn = s.screenInch ? `${s.screenInch}-inch ` : ''
  const facts = {
    en: [s.cpu, s.ramGb ? `${s.ramGb}GB RAM` : null, storage, s.screenInch ? `${s.screenInch}" ${s.resLabel ?? ''}`.trim() : null],
    ar: [s.cpu ? `معالج ${s.cpu}` : null, s.ramGb ? `ذاكرة ${s.ramGb} جيجابايت` : null, storageAr ? `تخزين ${storageAr}` : null, s.screenInch ? `شاشة ${s.screenInch} بوصة${s.resLabel ? ` ${s.resLabel}` : ''}` : null],
  }
  const summary = {
    en: `Used ${name} ${kind.en}: ${facts.en.filter(Boolean).join(', ')}.`,
    ar: `${kind.ar} ${name} مستعمل: ${facts.ar.filter(Boolean).join('، ')}.`,
  }

  const intro = {
    en: `The ${name} is a used ${sizeEn}${kind.en}${s.cpu ? ` with an ${s.cpu}` : ''}${s.ramGb ? `, ${s.ramGb} GB of ${s.ramType ?? ''} memory`.replace(' of  memory', ' of memory') : ''}${storage ? ` and a ${storage}` : ''}.`,
    ar: `${name} ${kind.ar} مستعملة${s.screenInch ? ` بشاشة ${s.screenInch} بوصة` : ''}${s.cpu ? `، بمعالج ${s.cpu}` : ''}${s.ramGb ? ` وذاكرة ${s.ramGb} جيجابايت${s.ramType ? ` ${s.ramType}` : ''}` : ''}${storageAr ? ` وتخزين ${storageAr}` : ''}.`,
  }
  const list = {
    en: [
      s.cpu ? `Processor: ${s.cpu}${cpuDetail.en ? ` (${cpuDetail.en})` : ''}` : null,
      s.ramGb ? `Memory: ${s.ramGb} GB${memDetail.en ? ` ${memDetail.en}` : ''}` : null,
      storage ? `Storage: ${storage}` : null,
      gpu ? `Graphics: ${gpu.en}${s.gpuDedicated && s.gpuMemGb ? ` (${s.gpuMemGb} GB)` : ''}` : null,
      display.en ? `Display: ${display.en}` : null,
      s.batteryHours ? `Battery: up to ${s.batteryHours} hours` : null,
    ].filter(Boolean) as string[],
    ar: [
      s.cpu ? `المعالج: ${s.cpu}${cpuDetail.ar ? ` (${cpuDetail.ar})` : ''}` : null,
      s.ramGb ? `الذاكرة: ${s.ramGb} جيجابايت${memDetail.ar ? ` ${memDetail.ar}` : ''}` : null,
      storageAr ? `التخزين: ${storageAr}` : null,
      gpu ? `كارت الشاشة: ${gpu.ar}${s.gpuDedicated && s.gpuMemGb ? ` (${s.gpuMemGb} جيجابايت)` : ''}` : null,
      display.ar ? `الشاشة: ${display.ar}` : null,
      s.batteryHours ? `البطارية: حتى ${s.batteryHours} ساعات` : null,
    ].filter(Boolean) as string[],
  }
  const outro = {
    en: 'Prices and units in stock change often. Ask Charge+ for the current price and the units available.',
    ar: 'تتغير الأسعار والكميات المتوفرة باستمرار. اسأل Charge+ عن السعر الحالي والوحدات المتاحة.',
  }

  const alt = { en: `Used ${name} laptop`, ar: `لابتوب ${name} مستعمل` }
  const metaParts = {
    en: [cpuShort, s.ramGb ? `${s.ramGb}GB RAM` : null, storage?.replace(' GB', 'GB')].filter(Boolean) as string[],
    ar: [cpuShort, s.ramGb ? `${s.ramGb}GB` : null, storage?.replace(' GB', 'GB')].filter(Boolean) as string[],
  }
  return {
    title: same(title),
    summary,
    description: { en: rt('ltr', intro.en, { h3: 'Key specs' }, { ul: list.en }, outro.en), ar: rt('rtl', intro.ar, { h3: 'المواصفات الأساسية' }, { ul: list.ar }, outro.ar) },
    specs,
    alt,
    metaTitle: { en: metaTitle(`Used ${name}`, metaParts.en), ar: metaTitle(`${name} مستعمل`, metaParts.ar, '، ') },
    metaDescription: {
      en: metaDescription(
        `Used ${name} laptop: ${facts.en.filter(Boolean).join(', ')}. From Charge+ in Egypt. Ask for a price.`,
        `Used ${name} laptop: ${facts.en.filter(Boolean).join(', ')}. From Charge+ in Egypt.`,
        `Used ${name}: ${facts.en.filter(Boolean).join(', ')}.`,
      ),
      ar: metaDescription(
        `لابتوب ${name} مستعمل: ${facts.ar.filter(Boolean).join('، ')}. متوفر لدى Charge+ في مصر. اطلب السعر.`,
        `لابتوب ${name} مستعمل: ${facts.ar.filter(Boolean).join('، ')}. من Charge+ في مصر.`,
        `لابتوب ${name} مستعمل: ${facts.ar.filter(Boolean).join('، ')}.`,
      ),
    },
  }
}

/* ------------------------------------------------------------------ Cameras & recorders */

const FORM: Record<CameraForm, Bi> = {
  turret: { en: 'Turret', ar: 'Turret (تورت)' },
  bullet: { en: 'Bullet', ar: 'Bullet (بوليت)' },
  dome: { en: 'Dome', ar: 'Dome (قبة)' },
  eyeball: { en: 'Eyeball', ar: 'Eyeball (آيبول)' },
  ptz: { en: 'PTZ', ar: 'PTZ (متحركة مع زووم)' },
  pt: { en: 'PT (pan & tilt)', ar: 'PT (دوران وميل)' },
  fisheye: { en: 'Fisheye', ar: 'Fisheye (عين السمكة)' },
}

const lensAr = (lens: string) => lens.replace(' or ', ' أو ').replace(' mm', ' مم')
const channelsAr = (n: number) => `${n} ${n <= 10 ? 'قنوات' : 'قناة'}`
const mpLabel = (s: SurveillanceSpecs) => (s.dualLens ? `${s.mp}MP+${s.mp}MP` : `${s.mp}MP`)

export function surveillanceTitle(s: SurveillanceSpecs): Bi {
  if (s.kind === 'camera') {
    const form = s.form ? ` ${FORM[s.form].en.replace(' (pan & tilt)', '')}` : ''
    return {
      en: `${s.brand} ${s.model} ${mpLabel(s)}${form} Camera`,
      ar: `كاميرا مراقبة ${s.brand} ${s.model} بدقة ${s.mp} ميجابكسل`,
    }
  }
  if (s.kind === 'recorder') {
    return {
      en: `${s.brand} ${s.model} ${s.channels}-Channel ${s.recorderType}${s.poePorts ? ` with ${s.poePorts} PoE Ports` : ''}`,
      ar: `جهاز تسجيل ${s.brand} ${s.model} ‏${channelsAr(s.channels ?? 0)}`,
    }
  }
  return { en: `${s.brand} ${s.model} Network Keyboard`, ar: `لوحة تحكم ${s.brand} ${s.model} للكاميرات` }
}

/** Arabic feature bullets from the parsed values (the old feature text is English only). */
function cameraFeaturesAr(s: SurveillanceSpecs, text: string): string[] {
  return [
    s.mp ? `دقة ${s.mp} ميجابكسل${s.dualLens ? ' بعدستين' : ''}` : null,
    s.tech === 'analog' ? 'تعمل مع أجهزة XVR بتقنيات TVI/AHD/CVI/CVBS' : /H\.265/i.test(text) ? 'كاميرا شبكية IP بضغط H.265 لتوفير المساحة' : 'كاميرا شبكية IP',
    s.lens ? `عدسة ${lensAr(s.lens)}${s.motorized ? ' بزووم مزود بمحرك' : ''}` : null,
    s.zoomX ? `زووم بصري ${s.zoomX}×` : null,
    s.irM ? `رؤية ليلية بالأشعة تحت الحمراء حتى ${s.irM} متر` : null,
    s.colorNight ? 'صورة ملونة ليلًا ونهارًا (ColorHunter)' : null,
    s.wdrDb ? `تقنية WDR بقوة ${s.wdrDb} ديسيبل للمشاهد شديدة الإضاءة` : null,
    s.smartDetection ? 'كشف ذكي للتسلل وعبور الخط يقلل الإنذارات الكاذبة' : null,
    s.mic ? 'ميكروفون مدمج' : null,
    s.sdGb ? `يدعم بطاقة Micro SD حتى ${s.sdGb} جيجابايت` : null,
    s.poe ? 'تعمل بتقنية PoE: الطاقة والبيانات عبر كابل واحد' : null,
    s.wifi ? 'اتصال لاسلكي Wi-Fi' : null,
    s.ipRating ? `مقاومة للماء والغبار ${s.ipRating}` : null,
    s.ik10 ? 'مقاومة للتخريب IK10' : null,
  ].filter(Boolean) as string[]
}

function recorderFeaturesAr(s: SurveillanceSpecs, text: string): string[] {
  return [
    s.channels ? `${channelsAr(s.channels)} لتوصيل الكاميرات` : null,
    s.recorderType === 'XVR' ? 'جهاز هجين يدعم كاميرات الأنالوج TVI/AHD/CVI/CVBS وكاميرات IP' : 'جهاز تسجيل شبكي لكاميرات IP',
    s.recording ? `دقة التسجيل: ${s.recording.replace(' live, ', ' مباشر، ').replace(' playback', ' تشغيل')}` : null,
    s.poePorts ? `${s.poePorts} منافذ PoE مدمجة لتغذية الكاميرات` : null,
    s.sataBays ? `${s.sataBays} × SATA${s.diskTb ? `، حتى ${s.diskTb} تيرابايت لكل قرص` : ''}` : null,
    s.hdmi4k ? 'مخرج HDMI حتى 4K ومخرج VGA' : null,
    /Ultra ?265|H\.265/i.test(text) ? 'ضغط Ultra 265 / H.265 لتوفير مساحة التخزين' : null,
    /cloud upgrade/i.test(text) ? 'تحديث البرنامج عبر السحابة' : null,
  ].filter(Boolean) as string[]
}

const OUTRO = {
  en: 'Charge+ supplies and installs Uniview cameras and recorders across Egypt, and can design the complete system for your site.',
  ar: 'توفر Charge+ كاميرات وأجهزة تسجيل Uniview وتركّبها في جميع أنحاء مصر، ويمكنها تصميم النظام الكامل لموقعك.',
}

export function surveillanceCopy(s: SurveillanceSpecs): ProductCopy {
  const title = surveillanceTitle(s)
  const text = s.features.join('\n')

  if (s.kind === 'camera') {
    const form = s.form ? FORM[s.form] : null
    const tech = s.tech === 'analog' ? { en: 'HD analog', ar: 'أنالوج عالية الدقة' } : { en: 'IP network', ar: 'شبكية IP' }
    const specs: SpecRow[] = [
      row('resolution', String(s.mp)),
      ...(s.irM ? [row('night-vision', String(s.irM))] : []),
      ...(s.ipRating || s.ik10 ? [row('protection', { en: [s.ipRating, s.ik10 ? 'IK10' : null].filter(Boolean).join(', '), ar: [s.ipRating, s.ik10 ? 'IK10' : null].filter(Boolean).join('، ') })] : []),
      ...(form ? [extra({ en: 'Camera type', ar: 'نوع الكاميرا' }, form)] : []),
      extra({ en: 'Technology', ar: 'التقنية' }, s.tech === 'analog' ? { en: 'HD analog (TVI/AHD/CVI/CVBS)', ar: 'أنالوج عالي الدقة (TVI/AHD/CVI/CVBS)' } : { en: 'IP (network)', ar: 'IP (شبكية)' }),
      ...(s.lens ? [extra({ en: 'Lens', ar: 'العدسة' }, { en: `${s.lens}${s.motorized ? ' motorized' : ''}`, ar: `${lensAr(s.lens)}${s.motorized ? ' بمحرك' : ''}` })] : []),
      ...(s.zoomX ? [extra({ en: 'Optical zoom', ar: 'الزووم البصري' }, `${s.zoomX}×`)] : []),
      ...(s.colorNight ? [extra({ en: 'Colour at night', ar: 'صورة ملونة ليلًا' }, { en: 'Yes (ColorHunter)', ar: 'نعم (ColorHunter)' })] : []),
      ...(s.wdrDb ? [extra({ en: 'WDR', ar: 'WDR' }, `${s.wdrDb} dB`)] : []),
      ...(s.mic ? [extra({ en: 'Audio', ar: 'الصوت' }, { en: 'Built-in microphone', ar: 'ميكروفون مدمج' })] : []),
      ...(s.sdGb ? [extra({ en: 'Local storage', ar: 'التخزين المحلي' }, { en: `Micro SD up to ${s.sdGb} GB`, ar: `Micro SD حتى ${s.sdGb} جيجابايت` })] : []),
      ...(s.poe ? [extra({ en: 'Power', ar: 'الطاقة' }, 'PoE')] : []),
      ...(s.smartDetection ? [extra({ en: 'Smart detection', ar: 'الكشف الذكي' }, { en: 'Intrusion and line crossing', ar: 'التسلل وعبور الخط' })] : []),
      ...(s.wifi ? [extra({ en: 'Wireless', ar: 'اللاسلكي' }, 'Wi-Fi')] : []),
    ]
    const formEn = form ? `${form.en.replace(' (pan & tilt)', '').toLowerCase().replace('ptz', 'PTZ').replace(/^pt$/, 'PT')} ` : ''
    const lensEn = s.lens ? ` with a ${s.lens}${s.motorized ? ' motorized' : ''} lens` : ''
    const irEn = s.irM ? `${lensEn ? ' and' : ' with'} up to ${s.irM} m of night vision` : ''
    const intro = {
      en: `The ${s.brand} ${s.model} is ${a(mpLabel(s))} ${tech.en} ${formEn}camera${lensEn}${irEn}.`,
      ar: `كاميرا ${s.brand} ${s.model} ${form ? `من نوع ${form.ar} ` : ''}${tech.ar} بدقة ${s.mp} ميجابكسل${s.lens ? `، بعدسة ${lensAr(s.lens)}` : ''}${s.irM ? ` ورؤية ليلية حتى ${s.irM} متر` : ''}.`,
    }
    const shortFacts = {
      en: [s.lens ? `${s.lens} lens` : null, s.zoomX ? `${s.zoomX}× zoom` : null, s.irM ? `${s.irM}m night vision` : null, s.colorNight ? '24/7 colour' : null, s.ipRating].filter(Boolean) as string[],
      ar: [s.lens ? `عدسة ${lensAr(s.lens)}` : null, s.zoomX ? `زووم ${s.zoomX}×` : null, s.irM ? `رؤية ليلية ${s.irM} متر` : null, s.colorNight ? 'صورة ملونة ليلًا' : null, s.ipRating].filter(Boolean) as string[],
    }
    const kindEn = `${mpLabel(s)} ${formEn}camera`.replace(/\s+/g, ' ')
    return {
      title,
      summary: {
        en: `New ${s.brand} ${kindEn}${shortFacts.en.length ? `: ${shortFacts.en.join(', ')}` : ''}. ${tech.en === 'HD analog' ? 'Works with XVR recorders over coaxial cable.' : 'Records to an NVR over the network.'}`,
        ar: `كاميرا ${s.brand} جديدة (${tech.ar}) بدقة ${s.mp} ميجابكسل${shortFacts.ar.length ? `: ${shortFacts.ar.join('، ')}` : ''}. ${s.tech === 'analog' ? 'تعمل مع أجهزة تسجيل XVR عبر الكابل المحوري.' : 'تسجل على جهاز NVR عبر الشبكة.'}`,
      },
      description: {
        en: rt('ltr', intro.en, ...(s.features.length ? [{ h3: 'Features' }, { ul: s.features.slice(0, 14) }] as RtNode[] : []), OUTRO.en),
        ar: rt('rtl', intro.ar, { h3: 'المميزات' }, { ul: cameraFeaturesAr(s, text) }, OUTRO.ar),
      },
      specs,
      alt: { en: `${s.brand} ${s.model} ${kindEn}`.replace(/\s+/g, ' '), ar: `كاميرا مراقبة ${s.brand} ${s.model} بدقة ${s.mp} ميجابكسل` },
      metaTitle: { en: metaTitle(title.en, []), ar: metaTitle(`كاميرا ${s.brand} ${s.model} ${s.mp} ميجابكسل`, []) },
      metaDescription: {
        en: metaDescription(
          `New ${s.brand} ${s.model} ${kindEn}${shortFacts.en.length ? `: ${shortFacts.en.join(', ')}` : ''}. Supplied and installed across Egypt by Charge+.`,
          `New ${s.brand} ${s.model} ${kindEn}${shortFacts.en.length ? `: ${shortFacts.en.join(', ')}` : ''}. Installed across Egypt by Charge+.`,
          `New ${s.brand} ${s.model} ${kindEn}${shortFacts.en.length ? `: ${shortFacts.en.join(', ')}` : ''}.`,
        ),
        ar: metaDescription(
          `كاميرا ${s.brand} ${s.model} جديدة بدقة ${s.mp} ميجابكسل${shortFacts.ar.length ? `: ${shortFacts.ar.join('، ')}` : ''}. توريد وتركيب في جميع أنحاء مصر من Charge+.`,
          `كاميرا ${s.brand} ${s.model} جديدة بدقة ${s.mp} ميجابكسل${shortFacts.ar.length ? `: ${shortFacts.ar.join('، ')}` : ''}. توريد وتركيب من Charge+.`,
          `كاميرا ${s.brand} ${s.model} جديدة بدقة ${s.mp} ميجابكسل${shortFacts.ar.length ? `: ${shortFacts.ar.join('، ')}` : ''}.`,
        ),
      },
    }
  }

  if (s.kind === 'recorder') {
    const type = s.recorderType === 'XVR'
      ? { en: 'XVR (hybrid: analog and IP cameras)', ar: 'XVR (هجين: كاميرات أنالوج وIP)' }
      : { en: 'NVR (IP cameras)', ar: 'NVR (كاميرات IP)' }
    const recAr = s.recording?.replace(' live, ', ' مباشر، ').replace(' playback', ' تشغيل') ?? null
    const specs: SpecRow[] = [
      row('channels', String(s.channels)),
      extra({ en: 'Type', ar: 'النوع' }, type),
      ...(s.recording && recAr ? [extra({ en: 'Recording resolution', ar: 'دقة التسجيل' }, { en: `Up to ${s.recording}`, ar: `حتى ${recAr}` })] : []),
      ...(s.poePorts ? [extra({ en: 'PoE ports', ar: 'منافذ PoE' }, String(s.poePorts))] : []),
      ...(s.sataBays ? [extra({ en: 'Hard drives', ar: 'الأقراص الصلبة' }, { en: `${s.sataBays} × SATA${s.diskTb ? `, up to ${s.diskTb} TB each` : ''}`, ar: `${s.sataBays} × SATA${s.diskTb ? `، حتى ${s.diskTb} تيرابايت لكل قرص` : ''}` })] : []),
      ...(s.hdmi4k ? [extra({ en: 'Video output', ar: 'مخرج الفيديو' }, { en: 'HDMI (up to 4K) and VGA', ar: 'HDMI (حتى 4K) وVGA' })] : []),
    ]
    const facts = {
      en: [s.recording ? `records up to ${s.recording}` : null, s.poePorts ? `${s.poePorts} built-in PoE ports` : null, s.sataBays ? `${s.sataBays} SATA bay${s.sataBays > 1 ? 's' : ''}${s.diskTb ? ` (up to ${s.diskTb} TB${s.sataBays > 1 ? ' each' : ''})` : ''}` : null].filter(Boolean) as string[],
      ar: [recAr ? `تسجيل حتى ${recAr}` : null, s.poePorts ? `${s.poePorts} منافذ PoE مدمجة` : null, s.sataBays ? `${s.sataBays} × SATA${s.diskTb ? ` حتى ${s.diskTb} تيرابايت` : ''}` : null].filter(Boolean) as string[],
    }
    const what = s.recorderType === 'XVR' ? { en: 'hybrid video recorder (XVR) for analog and IP cameras', ar: 'جهاز تسجيل هجين (XVR) لكاميرات الأنالوج وIP' } : { en: 'network video recorder (NVR) for IP cameras', ar: 'جهاز تسجيل شبكي (NVR) لكاميرات IP' }
    return {
      title,
      summary: {
        en: `New ${s.brand} ${s.channels}-channel ${what.en}${facts.en.length ? `: ${facts.en.join(', ')}` : ''}.`,
        ar: `${what.ar} جديد من ${s.brand} بعدد ${channelsAr(s.channels ?? 0)}${facts.ar.length ? `: ${facts.ar.join('، ')}` : ''}.`,
      },
      description: {
        en: rt('ltr', `The ${s.brand} ${s.model} is ${a(`${s.channels}-channel`)} ${what.en}${facts.en.length ? ` that ${facts.en[0]}` : ''}.`, ...(s.features.length ? [{ h3: 'Features' }, { ul: s.features.slice(0, 14) }] as RtNode[] : []), OUTRO.en),
        ar: rt('rtl', `${s.brand} ${s.model} ${what.ar} بعدد ${channelsAr(s.channels ?? 0)}${recAr ? `، يسجل حتى ${recAr}` : ''}.`, { h3: 'المميزات' }, { ul: recorderFeaturesAr(s, text) }, OUTRO.ar),
      },
      specs,
      alt: { en: `${s.brand} ${s.model} ${s.channels}-channel ${s.recorderType}`, ar: `جهاز تسجيل ${s.brand} ${s.model}` },
      metaTitle: { en: metaTitle(`${s.brand} ${s.model} ${s.channels}-Channel ${s.recorderType}`, []), ar: metaTitle(`جهاز تسجيل ${s.brand} ${s.model}`, []) },
      metaDescription: {
        en: metaDescription(
          `New ${s.brand} ${s.model}, ${a(`${s.channels}-channel`)} ${s.recorderType}${facts.en.length ? `: ${facts.en.join(', ')}` : ''}. Supplied and installed across Egypt by Charge+.`,
          `New ${s.brand} ${s.model}, ${a(`${s.channels}-channel`)} ${s.recorderType}${facts.en.length ? `: ${facts.en.join(', ')}` : ''}. Installed across Egypt by Charge+.`,
          `New ${s.brand} ${s.model}, ${a(`${s.channels}-channel`)} ${s.recorderType}${facts.en.length ? `: ${facts.en.join(', ')}` : ''}.`,
        ),
        ar: metaDescription(
          `جهاز تسجيل ${s.brand} ${s.model} جديد بعدد ${channelsAr(s.channels ?? 0)}${facts.ar.length ? `: ${facts.ar.join('، ')}` : ''}. توريد وتركيب في مصر من Charge+.`,
          `جهاز تسجيل ${s.brand} ${s.model} جديد بعدد ${channelsAr(s.channels ?? 0)}${facts.ar.length ? `: ${facts.ar.join('، ')}` : ''}.`,
        ),
      },
    }
  }

  // KB-1100 network keyboard.
  return {
    title,
    summary: {
      en: `New ${s.brand} ${s.model} network keyboard with a 4-axis joystick, for controlling PTZ cameras and recorders.`,
      ar: `لوحة تحكم شبكية ${s.brand} ${s.model} جديدة بعصا تحكم رباعية الاتجاهات، للتحكم في كاميرات PTZ وأجهزة التسجيل.`,
    },
    description: {
      en: rt('ltr', `The ${s.brand} ${s.model} is a network keyboard with a 4-axis joystick for controlling PTZ cameras and recorders from one desk.`, { h3: 'Features' }, { ul: s.features }, OUTRO.en),
      ar: rt('rtl', `${s.brand} ${s.model} لوحة تحكم شبكية بعصا تحكم رباعية الاتجاهات لتشغيل كاميرات PTZ وأجهزة التسجيل من مكتب واحد.`, { h3: 'المميزات' }, { ul: ['عصا تحكم رباعية الاتجاهات', 'منفذ شبكة RJ-45 ومنفذ USB 2.0', 'منافذ RS-232 وRS-485', 'تغذية 12 فولت DC'] }, OUTRO.ar),
    },
    specs: [],
    alt: { en: `${s.brand} ${s.model} network keyboard`, ar: `لوحة تحكم ${s.brand} ${s.model} للكاميرات` },
    metaTitle: { en: metaTitle(title.en, []), ar: metaTitle(`لوحة تحكم ${s.brand} ${s.model}`, []) },
    metaDescription: {
      en: metaDescription(`New ${s.brand} ${s.model} network keyboard with a 4-axis joystick for PTZ cameras and recorders. Supplied across Egypt by Charge+.`),
      ar: metaDescription(`لوحة تحكم ${s.brand} ${s.model} جديدة بعصا تحكم رباعية الاتجاهات لكاميرات PTZ وأجهزة التسجيل. متوفرة لدى Charge+ في مصر.`),
    },
  }
}

/** " – photo 2" on gallery images after the first. */
export const galleryAlt = (alt: Bi, i: number): Bi =>
  i === 0 ? alt : { en: `${alt.en} – photo ${i + 1}`, ar: `${alt.ar} – صورة ${i + 1}` }


type OwnProduct = { title: string; condition?: string | null; specs?: { key?: string | null; value?: string | null }[] | null }

/**
 * Meta texts for a product that was already in the new site (real stock), from its own title and
 * specs: the old site's listing of the same model may have had another processor or memory.
 */
export function ownProductMeta(en: OwnProduct, ar: OwnProduct): { title: Bi; description: Bi } {
  const spec = (p: OwnProduct, key: string) => p.specs?.find((r) => r.key === key)?.value?.trim() || null
  const cpu = spec(en, 'processor')
  const ram = spec(en, 'memory')
  const storage = { en: spec(en, 'storage'), ar: spec(ar, 'storage') ?? spec(en, 'storage') }
  const used = en.condition === 'used'
  const name = { en: en.title, ar: ar.title || en.title }
  const facts = {
    en: [cpu, ram ? `${ram}GB RAM` : null, storage.en].filter(Boolean).join(', '),
    ar: [cpu ? `معالج ${cpu}` : null, ram ? `ذاكرة ${ram} جيجابايت` : null, storage.ar ? `تخزين ${storage.ar}` : null].filter(Boolean).join('، '),
  }
  const cpuShort = cpu?.replace(/^Intel |^AMD /, '') ?? null
  return {
    title: {
      en: metaTitle(`${used ? 'Used ' : ''}${name.en}`, [cpuShort, ram ? `${ram}GB RAM` : null].filter(Boolean) as string[]),
      ar: metaTitle(`${name.ar}${used ? ' مستعمل' : ''}`, [cpuShort, ram ? `${ram}GB` : null].filter(Boolean) as string[], '، '),
    },
    description: {
      en: metaDescription(
        `${used ? 'Used ' : ''}${name.en} laptop${facts.en ? `: ${facts.en}` : ''}. From Charge+ in Egypt. Ask for a price.`,
        `${used ? 'Used ' : ''}${name.en} laptop${facts.en ? `: ${facts.en}` : ''}. From Charge+ in Egypt.`,
        `${used ? 'Used ' : ''}${name.en}${facts.en ? `: ${facts.en}` : ''}.`,
      ),
      ar: metaDescription(
        `لابتوب ${name.ar}${used ? ' مستعمل' : ''}${facts.ar ? `: ${facts.ar}` : ''}. متوفر لدى Charge+ في مصر. اطلب السعر.`,
        `لابتوب ${name.ar}${used ? ' مستعمل' : ''}${facts.ar ? `: ${facts.ar}` : ''}. من Charge+ في مصر.`,
        `لابتوب ${name.ar}${used ? ' مستعمل' : ''}${facts.ar ? `: ${facts.ar}` : ''}.`,
      ),
    },
  }
}
