/**
 * Old-site cameras and recorders (all Uniview) → structured specs. The model code is read from
 * the messy old names ("CAMERA UNVUAC-T115-AF282.8MM"); the specs come from the free-text
 * feature lines and the model code (F28 = 2.8 mm lens, -P8 = 8 PoE ports, …). Nothing is guessed:
 * a value that isn't found stays empty.
 */
import { htmlToLines, num } from './text'
import type { OldProduct } from './types'

export type CameraForm = 'turret' | 'bullet' | 'dome' | 'eyeball' | 'ptz' | 'pt' | 'fisheye'

export type SurveillanceSpecs = {
  kind: 'camera' | 'recorder' | 'accessory'
  brand: 'Uniview'
  model: string
  /** First feature line when it names the product ("2MP Fixed IR Turret Analog Camera"). */
  headline: string | null
  /** The old feature lines, cleaned (English). */
  features: string[]
  notes: string[]
  // Cameras
  tech: 'analog' | 'ip' | null
  form: CameraForm | null
  dualLens: boolean
  mp: number | null
  /** "2.8 mm", "2.8 or 4 mm", "2.8–12 mm" */
  lens: string | null
  motorized: boolean
  irM: number | null
  colorNight: boolean
  ipRating: string | null
  ik10: boolean
  mic: boolean
  poe: boolean
  wdrDb: number | null
  sdGb: number | null
  zoomX: number | null
  smartDetection: boolean
  wifi: boolean
  // Recorders
  recorderType: 'NVR' | 'XVR' | null
  channels: number | null
  poePorts: number | null
  /** "4K", "8MP", "Live 8MP / playback 5MP" */
  recording: string | null
  sataBays: number | null
  diskTb: number | null
  hdmi4k: boolean
}

const lensMm = (code: string): string => {
  const n = Number(code) / 10
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

/** Model code from an old camera name: "CAMERA UNV UAC-T122-AF28LM2.8MM" → "UAC-T122-AF28LM". */
export function cameraModel(name: string): string | null {
  const s = name
    .toUpperCase()
    .replace(/^\s*CA[MN]ERA\s*/, '')
    .replace(/\bUNV\s*|UNV(?=UAC|IPC)/g, '')
    .replace(/-\s+(?=[A-Z0-9])/g, '-')
  const m = s.match(/((?:UAC|IPC)[A-Z0-9().-]+)/)
  if (!m) return null
  let model = m[1]!
    .replace(/(?<=F\d\d)(\d+\.\d+|\d)MM?$/, '') // "…AF282.8MM" (before the next rule)
    .replace(/(?<=[A-Z)])(\d+\.\d+|\d)MM?$/, '') // "…LM2.8MM", "…-W2.8MM"
    .replace(/(?<=F\d\d)MM$/, '') // "…AF40MM"
    .replace(/\(PT\)$/, '')
    .replace(/-$/, '')
  if (/^\s*I0\b/.test(s.slice(m.index! + m[1]!.length)) && !model.endsWith('-I0')) model += '-I0'
  return model
}

/** "XVR UNV (301-04F) Live 2MP…" → { type: XVR, model: XVR301-04F }. */
export function recorderModel(name: string): { type: 'NVR' | 'XVR'; model: string } | null {
  const type = name.toUpperCase().match(/\b(NVR|XVR)|(NVR|XVR)(?=\d|UNV)/)
  const code = name.match(/(\d{3}-\d{2}[A-Z0-9]*(?:-[A-Z0-9]+)*)/i)
  if (!type || !code) return null
  const t = (type[1] ?? type[2]) as 'NVR' | 'XVR'
  return { type: t, model: `${t}${code[1]!.toUpperCase()}` }
}

const FORMS: [RegExp, CameraForm][] = [
  [/fisheye/i, 'fisheye'],
  [/\bPTZ\b/i, 'ptz'],
  [/\bPT\b/i, 'pt'],
  [/eyeball/i, 'eyeball'],
  [/turret/i, 'turret'],
  [/bullet/i, 'bullet'],
  [/dome/i, 'dome'],
]

/** Form from the model code when the text doesn't say: UAC-T = turret, UAC-B = bullet, … */
function formFromCode(model: string): CameraForm | null {
  const uac = model.match(/^UAC-([TBDP])/)
  if (uac) return ({ T: 'turret', B: 'bullet', D: 'dome', P: 'pt' } as const)[uac[1] as 'T' | 'B' | 'D' | 'P']
  if (/^IPC2\d/.test(model)) return 'bullet'
  if (/^IPC8\d\d/.test(model)) return 'fisheye'
  if (/^IPC6\d/.test(model) || /^IPC9\d/.test(model)) return 'ptz'
  return null
}

/** Lines broken mid-sentence ("…design," / "high reliability") joined back together. */
function joinBroken(lines: string[]): string[] {
  const out: string[] = []
  for (const l of lines) {
    const prev = out[out.length - 1]
    if (prev && (/[,/&-]$/.test(prev) || /^[a-z]/.test(l))) out[out.length - 1] = `${prev} ${l}`
    else out.push(l)
  }
  return out
}

/** The lines of the old feature text, cleaned; lines about another model are dropped. */
function featureLines(p: OldProduct, model: string): string[] {
  const seen = new Set<string>()
  return joinBroken(htmlToLines(p.description))
    .filter((l) => !/^\d-Axis$/i.test(l))
    .map((l) => l.replace(/^Support_\s*/i, 'Support ').replace(/\s+([,.;:])/g, '$1').trim())
    .filter((l) => l.length > 3)
    .filter((l) => {
      const other = l.match(/^(UAC|IPC|NVR|XVR)[\w-]+/i)
      return !other || model.toUpperCase().startsWith(other[0].toUpperCase().slice(0, 8))
    })
    .map((l) => l.charAt(0).toUpperCase() + l.slice(1))
    .filter((l) => (seen.has(l.toLowerCase()) ? false : (seen.add(l.toLowerCase()), true)))
}

export function parseSurveillance(p: OldProduct): SurveillanceSpecs {
  const notes: string[] = []
  const name = p.name.replace(/\s+/g, ' ').trim()
  const lines = htmlToLines(p.description)
  const text = lines.join('\n')
  const base: SurveillanceSpecs = {
    kind: 'accessory',
    brand: 'Uniview',
    model: name,
    headline: null,
    features: [],
    notes,
    tech: null,
    form: null,
    dualLens: false,
    mp: null,
    lens: null,
    motorized: false,
    irM: null,
    colorNight: false,
    ipRating: null,
    ik10: false,
    mic: false,
    poe: false,
    wdrDb: null,
    sdGb: null,
    zoomX: null,
    smartDetection: false,
    wifi: false,
    recorderType: null,
    channels: null,
    poePorts: null,
    recording: null,
    sataBays: null,
    diskTb: null,
    hdmi4k: false,
  }

  const rec = /NVR|XVR/i.test(name) ? recorderModel(name) : null
  const cam = !rec && /CA[MN]ERA|^\s*(UAC|IPC)/i.test(name) ? cameraModel(name) : null

  if (rec) {
    const code = rec.model.slice(3)
    const ch = num(code.split('-')[1])
    const poe = code.match(/-P(\d+)/)
    const live = name.match(/Live\s*(\d+)\s*MP,\s*playback\s*(\d+)\s*MP/i)
    const upTo = text.match(/Up to\s*(\d+)\s*(?:MP|Megapixels?)\s*resolution recording/i)
    const resList = text.match(/Recording Resolution\/Playback:\s*([\w]+)/i)
    const sata = text.match(/(\d+)\s*SATA/i)
    const tb = text.match(/up to\s*(\d+)\s*TB/i)
    return {
      ...base,
      kind: 'recorder',
      model: rec.model,
      recorderType: rec.type,
      features: featureLines(p, rec.model),
      channels: ch,
      poePorts: poe ? Number(poe[1]) : null,
      poe: Boolean(poe),
      recording: live
        ? live[1] === live[2]
          ? `${live[1]}MP`
          : `${live[1]}MP live, ${live[2]}MP playback`
        : upTo
          ? `${upTo[1]}MP`
          : resList
            ? resList[1]!.toUpperCase()
            : /\b4k\b/i.test(name)
              ? '4K'
              : null,
      sataBays: sata ? Number(sata[1]) : null,
      diskTb: tb ? Number(tb[1]) : null,
      hdmi4k: /HDMI[^\n]*4K/i.test(text),
    }
  }

  if (!cam) {
    // KB-1100: a network keyboard for controlling PTZ cameras.
    return { ...base, model: name.toUpperCase(), features: featureLines(p, name) }
  }

  // The product line ("2MP Fixed IR Turret Analog Camera"), cut out of whatever is glued to it.
  const headLine = lines.slice(0, 3).find((l) => /camera/i.test(l))
  const head =
    headLine?.match(/((?:\d\s*\*\s*)?\d+\s*MP(?:\s*\+\s*\d+\s*MP)?|4K)\b.*?camera/i)?.[0].replace(/\s+/g, ' ').trim() ?? null
  const mpText = (head ?? '') + '\n' + name + '\n' + text
  const mp = mpText.match(/(?:(\d)\s*\*\s*)?(\d+(?:\.\d+)?)\s*MP\b/i)
  const lensCode = cam.match(/F(\d{2})(?:\((\d{2})\))?/)
  const range =
    name.match(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*(?:~|-|:)\s*(\d+(?:\.\d+)?)\s*mm/i) ??
    text.match(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*(?:~|-)\s*(\d+(?:\.\d+)?)\s*mm/i)
  const motorized = /motori[sz]ed|\bZK\b|-A?DZK|-DZK/i.test(`${name} ${cam}`)
  let lens: string | null = null
  if (lensCode) lens = lensCode[2] ? `${lensMm(lensCode[1]!)} or ${lensMm(lensCode[2])} mm` : `${lensMm(lensCode[1]!)} mm`
  else if (range) lens = `${range[1]}–${range[2]} mm`
  // The old name sometimes states a different lens than the model code: the code wins.
  const nameLens = name.match(/\s(\d+(?:\.\d+)?)\s*MM?\b(?!\s*:)/i)
  if (lensCode && !lensCode[2] && nameLens && Number(nameLens[1]) !== Number(lensMm(lensCode[1]!)) && !range) {
    notes.push(`lens: name says ${nameLens[1]} mm, model code says ${lensMm(lensCode[1]!)} mm; using the model code`)
  }
  const ir = text.match(/up to\s*(\d+)\s*m\b|(\d+)\s*m\s*IR\b|IR[^\n]*?(\d+)\s*m\b/i)
  const formText = FORMS.find(([re]) => re.test(head ?? ''))?.[1] ?? null
  const form = formText ?? formFromCode(cam)
  if (!formText && form) notes.push(`camera type "${form}" taken from the model code`)
  const sd = text.match(/(\d+)\s*G\s*B?\s*Micro\s*SD|Micro\s*SD[^\n]*?up to\s*(\d+)\s*GB/i)
  const zoom = text.match(/(\d+)\s*X\s*optical zoom/i) ?? name.match(/\b(\d+)X\b/i)
  const wdr = text.match(/(\d+)\s*dB[^\n]*WDR/i)

  const out: SurveillanceSpecs = {
    ...base,
    kind: 'camera',
    model: cam,
    headline: head,
    features: featureLines(p, cam).filter((l) => !head || !l.includes(head)),
    tech: /^UAC/.test(cam) || /analog|TVI|AHD|CVI/i.test(head ?? '') ? 'analog' : 'ip',
    form,
    dualLens: Boolean(mp?.[1]) || /dual-lens/i.test(text),
    mp: mp ? Number(mp[2]) : null,
    lens: motorized && range ? `${range[1]}–${range[2]} mm` : lens,
    motorized,
    irM: ir ? Number(ir[1] ?? ir[2] ?? ir[3]) : null,
    colorNight: /colou?r\s*hunter|white light|warm light|full-colou?r/i.test(`${text} ${name}`),
    ipRating: text.match(/\bIP6[5-8]\b/i)?.[0].toUpperCase() ?? null,
    ik10: /\bIK10\b/i.test(text),
    mic: /\bmic\b|microphone/i.test(`${text} ${name}`),
    poe: /\bPoE\b/i.test(text),
    wdrDb: wdr ? Number(wdr[1]) : null,
    sdGb: sd ? Number(sd[1] ?? sd[2]) : null,
    zoomX: zoom ? Number(zoom[1]) : null,
    smartDetection: /intrusion|cross line|perimeter/i.test(text),
    wifi: /wireless|wi-?fi/i.test(`${name} ${text}`),
  }
  if (out.mp === null) notes.push('resolution (MP) not found in the old text')
  return out
}

/**
 * Parse every old camera/recorder. A camera whose text never names its type takes it from another
 * camera of the same series (IPC3612…), and the report says so.
 */
export function parseAllSurveillance(products: OldProduct[]): Map<number, SurveillanceSpecs> {
  const out = new Map(products.map((p) => [p.id, parseSurveillance(p)]))
  const bySeries = new Map<string, CameraForm>()
  for (const s of out.values()) if (s.kind === 'camera' && s.form && s.headline) bySeries.set(s.model.slice(0, 7), s.form)
  for (const s of out.values()) {
    if (s.kind !== 'camera' || s.headline) continue
    const sibling = bySeries.get(s.model.slice(0, 7))
    if (sibling && sibling !== s.form) {
      s.notes.push(`camera type "${sibling}" taken from other ${s.model.slice(0, 7)} cameras`)
      s.form = sibling
    }
  }
  return out
}
