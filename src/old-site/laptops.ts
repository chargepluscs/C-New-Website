/**
 * Old-site laptops → structured specs. The old texts are a spec table copied from another shop
 * (sometimes with values in the wrong row) plus a one-line headline Charge+ wrote (`intro_text`).
 * The headline wins where both say something; every disagreement is reported, nothing is guessed.
 */
import { decode, num, plain } from './text'
import type { OldProduct } from './types'

export type LaptopSpecs = {
  brand: string
  model: string
  /** "Intel Core i5-10310U" */
  cpu: string | null
  cpuFamily: string
  /** Intel generation (10 for i5-10310U), null if unknown. */
  gen: number | null
  cores: number | null
  threads: number | null
  baseGhz: number | null
  boostGhz: number | null
  cacheMb: number | null
  ramGb: number | null
  ramType: string | null
  ramMhz: number | null
  ramMaxGb: number | null
  storageGb: number | null
  storageType: string | null
  /** "NVIDIA Quadro T2000", "Intel UHD Graphics 620", null if unknown */
  gpu: string | null
  gpuDedicated: boolean
  gpuMemGb: number | null
  screenInch: number | null
  /** "FHD", "4K UHD", … */
  resLabel: string | null
  /** "1920×1080" */
  resDims: string | null
  touch: boolean
  batteryHours: number | null
  /** Things the old data disagreed on, for the dry-run report. */
  notes: string[]
}

/** Two-cell rows of the old spec table (both <th>/<td> and <td>/<td> layouts). */
export function parseSpecTable(html: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const row of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1]!.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => plain(c[1]))
    if (cells.length === 2 && cells[0]) out[cells[0].toLowerCase()] = cells[1]!
  }
  return out
}

const BRANDS: Record<string, string> = { dell: 'Dell', hp: 'HP', lenovo: 'Lenovo', microsoft: 'Microsoft' }

const WORDS: Record<string, string> = {
  latitude: 'Latitude',
  precision: 'Precision',
  xps: 'XPS',
  zbook: 'ZBook',
  elitebook: 'EliteBook',
  probook: 'ProBook',
  elite: 'Elite',
  dragonfly: 'Dragonfly',
  firefly: 'Firefly',
  studio: 'Studio',
  power: 'Power',
  fury: 'Fury',
  thinkpad: 'ThinkPad',
  surface: 'Surface',
  laptop: 'Laptop',
}

/** "Dell latitude 5400" → Dell / "Latitude 5400"; "HP ZBook POWER 15G7" → HP / "ZBook Power 15 G7". */
export function splitName(name: string): { brand: string; model: string } {
  const words = name.trim().split(/\s+/)
  const brand = BRANDS[words[0]!.toLowerCase()] ?? words[0]!
  const model = words
    .slice(1)
    .map((w) => WORDS[w.toLowerCase()] ?? w)
    .join(' ')
    .replace(/\b(\d{2})G(\d{1,2})\b/g, '$1 G$2') // "15G7" → "15 G7"
  return { brand, model }
}

/** Intel generation from the model number: 10310U → 10, 1135G7 → 11, 8365U → 8, 1245U → 12. */
export function intelGen(modelNo: string): number | null {
  const digits = modelNo.match(/^(\d{4,5})/)?.[1]
  if (!digits) return null
  if (digits.length === 5) return Number(digits.slice(0, 2))
  if (digits.startsWith('1')) return Number(digits.slice(0, 2))
  return Number(digits[0])
}

/** "Intel Core i5-10310U" etc. from free text; null if none. */
export function findCpu(text: string): string | null {
  const t = decode(text)
  const core = t.match(/Core\s*i\s?([3579])\s*[-\s]?\s*(\d{4,5}\s?[A-Z]{0,2}\d?)\b/i)
  if (core) return `Intel Core i${core[1]}-${core[2]!.replace(/\s/g, '').toUpperCase()}`
  const ryzen = t.match(/Ryzen\s*(\d)\s*(Pro\s*)?(\d{4}[A-Z]{0,2})/i)
  if (ryzen) return `AMD Ryzen ${ryzen[1]}${ryzen[2] ? ' PRO' : ''} ${ryzen[3]!.toUpperCase()}`
  const xeon = t.match(/Xeon\s*([A-Z]-?\d{4}[A-Z]?)/i)
  if (xeon) return `Intel Xeon ${xeon[1]!.toUpperCase()}`
  return null
}

export function cpuFamily(cpu: string | null): string {
  if (!cpu) return 'other'
  const i = cpu.match(/Core i([3579])/)
  if (i) return `core-i${i[1]}`
  const u = cpu.match(/Core Ultra ([579])/)
  if (u) return `core-ultra-${u[1]}`
  const r = cpu.match(/Ryzen ([3579])/)
  if (r) return `ryzen-${r[1]}`
  return 'other'
}

/** Graphics names as their makers write them. */
export function normalizeGpu(raw: string): string | null {
  const g = decode(raw)
    .replace(/\((R|TM)\)|®|™/gi, '')
    .replace(/\bNi?vi?d?i?a\b/gi, 'NVIDIA')
    .replace(/Quadro\s*([A-Z])\s?(\d{3,4})/i, 'Quadro $1$2')
    .replace(/\bRTX\s*A\s?(\d{3,4})/i, 'RTX A$1')
    .replace(/\biris\b/gi, 'Iris')
    .replace(/\bIntel HD Graphics 620\b/i, 'Intel UHD Graphics 620')
    .replace(/\s+\d+\s*GB?$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!g || /^integrated (gpu|cpu)$/i.test(g)) return null
  return g
}

/** Graphics named in the headline, with its memory: "Nvidia Quadro P620 4GB" → name + 4. */
function gpuFromIntro(intro: string): { name: string; mem: number | null } | null {
  const ded = intro.match(/((?:NVIDIA|Nvidia|AMD Radeon)\b.*?)\s+(\d+)\s*GB?\b/i)
  if (ded) return { name: normalizeGpu(ded[1]!)!, mem: Number(ded[2]) }
  const intel = intro.match(/Intel\s+(?:UHD|Iris|HD)[\w\s]*?Graphics(?:\s+\d{3})?/i)
  if (intel) return { name: normalizeGpu(intel[0])!, mem: null }
  return null
}

const RES: [RegExp, string, string | null][] = [
  [/\b4K\b|\bUHD\b|3840/i, '4K UHD', '3840×2160'],
  [/QHD|2560/i, 'QHD', '2560×1440'],
  [/F\s?HD|1920/i, 'FHD', '1920×1080'],
  [/HD\+|1600/i, 'HD+', '1600×900'],
  [/\bHD\b|1366/i, 'HD', '1366×768'],
]

function resolution(text: string): { label: string; dims: string | null } | null {
  const dims = text.match(/(\d{3,4})\s*[*x×]\s*(\d{3,4})/)
  if (dims && Number(dims[1]) >= 720 && Number(dims[2]) >= 720) {
    const [a, b] = [Number(dims[1]), Number(dims[2])].sort((x, y) => y - x)
    const hit = RES.find(([re]) => re.test(String(a)))
    return { label: hit?.[1] ?? `${a}×${b}`, dims: `${a}×${b}` }
  }
  const hit = RES.find(([re]) => re.test(text))
  return hit ? { label: hit[1], dims: hit[2] } : null
}

/** Base and boost clock: "1.70 GHz Up to 4.40 GHz", "Up To 4.60 GHz", "2700 MHz". */
function clocks(raw: string): { base: number | null; boost: number | null } {
  const vals = [...raw.matchAll(/(\d+(?:\.\d+)?)\s*(GHz|MHz)?/gi)].map((m) =>
    m[2]?.toLowerCase() === 'mhz' || Number(m[1]) > 100 ? Number(m[1]) / 1000 : Number(m[1]),
  )
  if (/^\s*up\s*to/i.test(raw)) return { base: null, boost: vals[0] ?? null }
  return { base: vals[0] ?? null, boost: vals[1] ?? null }
}

export function parseLaptop(p: OldProduct): LaptopSpecs {
  const t = parseSpecTable(p.description)
  const intro = plain(p.intro_text)
  const notes: string[] = []
  const { brand, model } = splitName(p.name)

  if (t.brand && BRANDS[t.brand.toLowerCase()] && BRANDS[t.brand.toLowerCase()] !== brand) {
    notes.push(`spec table says brand ${t.brand}; using ${brand} from the name`)
  }

  // CPU: headline first, table second. Table clock/cores/cache only describe the table's CPU.
  const tableCpu = findCpu(`${(t.processor ?? '').replace(/\bi\s+(\d)/i, 'i$1')} ${t['processor generation'] ?? ''}`)
    ?? (t.processor && t['processor generation'] ? `${t.processor} ${t['processor generation']}` : null)
  const introCpu = intro ? findCpu(intro) : null
  const cpu = introCpu ?? tableCpu
  if (introCpu && tableCpu && introCpu !== tableCpu) notes.push(`CPU: headline ${introCpu}, spec table ${tableCpu}; using the headline`)
  const sameChip = !introCpu || introCpu === tableCpu
  const modelNo = cpu?.match(/-(\d{4,5}[A-Z0-9]*)$/)?.[1] ?? ''
  const gen = cpu?.startsWith('Intel Core') ? intelGen(modelNo) : null
  const clk = sameChip ? clocks(t['clock speed'] ?? '') : { base: null, boost: null }
  const cacheMb = sameChip && /MB/i.test(t['cache memory'] ?? '') ? num(t['cache memory']) : null

  // Memory: headline "RAM 16GB" wins. Some rows put the graphics memory ("4.0 GB") in "Memory
  // Size" and the real RAM in "Memory Max Expand To".
  const introRam = intro.match(/RAM\s*(\d+)\s*GB/i)
  const tableRam = num(t['memory size'])
  const tableMax = num(t['memory max expand to'])
  let ramGb = introRam ? Number(introRam[1]) : tableRam
  let ramMaxGb = tableMax
  let shifted = false
  if (!introRam && tableRam !== null && tableRam < 8 && /\.0/.test(t['memory size'] ?? '') && tableMax && tableMax >= 8) {
    ramGb = tableMax
    ramMaxGb = null
    shifted = true
    notes.push(`memory: spec table says ${t['memory size']}, using ${tableMax} GB from the "max" row (rows look shifted)`)
  }
  if (introRam && tableRam !== null && Number(introRam[1]) !== tableRam) notes.push(`memory: headline ${introRam[1]} GB, spec table ${tableRam} GB; using the headline`)
  if (ramMaxGb !== null && ramGb !== null && ramMaxGb <= ramGb) ramMaxGb = null
  const ramMhz = num(t['memory clocking'])

  // Graphics: headline first.
  const introGpu = intro ? gpuFromIntro(intro) : null
  const tableGpuRaw = t['graphic card'] ?? ''
  const tableGpu = normalizeGpu(tableGpuRaw)
  const tableGpuMem = num(t['graphic memory']) ?? num(tableGpuRaw.match(/(\d+)\s*GB?$/i)?.[1]) ?? (shifted ? num(t['memory size']) : null)
  let gpu = introGpu?.name ?? tableGpu
  let gpuMemGb = introGpu ? introGpu.mem : tableGpuMem
  const gpuKey = (g: string) => g.toLowerCase().replace(/quadro|max-q|\s/g, '')
  if (introGpu && tableGpu && gpuKey(introGpu.name) !== gpuKey(tableGpu)) {
    notes.push(`graphics: headline ${introGpu.name}, spec table ${tableGpu}; using the headline`)
  }
  if (introGpu?.mem && tableGpuMem && introGpu.mem !== tableGpuMem && introGpu.name === tableGpu) {
    notes.push(`graphics memory: headline ${introGpu.mem} GB, spec table ${tableGpuMem} GB; using the headline`)
  }
  if (gpu && /^AMD Graphics$/i.test(gpu)) {
    gpu = 'AMD Radeon graphics'
    gpuMemGb = 2
  }
  const gpuDedicated = Boolean(gpu && /NVIDIA|Radeon Pro|RTX|Quadro|GeForce/i.test(gpu)) || Boolean(gpuMemGb && gpu && !/Intel/i.test(gpu))

  // Screen: headline first.
  const introInch = num(intro.match(/(\d+(?:\.\d)?)\s*Inch/i)?.[1])
  const tableInch = num(t['display size'])
  // Headline first, but "13" vs "13.3" is the same screen: keep the precise one.
  let screenInch = introInch && tableInch && Math.abs(introInch - tableInch) < 0.5 ? Math.max(introInch, tableInch) : (introInch ?? tableInch)
  if (introInch && tableInch && Math.abs(introInch - tableInch) >= 0.5) notes.push(`screen: headline ${introInch}", spec table ${tableInch}"; using the headline`)
  // A size in the model name ("ZBook Fury 15 G7") that the data contradicts: leave it empty.
  const nameSize = num(model.match(/\b(1[2-7])\b/)?.[1])
  if (nameSize && screenInch && Math.abs(nameSize - screenInch) >= 1) {
    notes.push(`screen: data says ${screenInch}" but the model name says ${nameSize}"; left empty`)
    screenInch = null
  }
  const tableRes = resolution(t['display resolution'] ?? '')
  // The headline's resolution word, with the graphics name ("Intel UHD Graphics") and the model
  // name ("3310 x360") taken out first.
  const introRes = intro
    ? resolution(intro.replace(/\d+(\.\d)?\s*Inch/i, '').replace(/Intel\s+\w+\s+Graphics\s*\d*/i, '').replace(p.name, ''))
    : null
  let res = tableRes
  const sameFamily = (x: string, y: string) => x.replace('+', '') === y.replace('+', '')
  if (introRes && (!tableRes || !sameFamily(introRes.label, tableRes.label))) {
    if (tableRes) notes.push(`resolution: headline ${introRes.label}, spec table ${tableRes.label}; using the headline`)
    res = { label: introRes.label, dims: introRes.dims }
  }
  const touch = /touch|x360|2-in-1/i.test(`${p.name} ${intro} ${t['display resolution'] ?? ''}`)

  // Storage.
  const storageGb = num(t['hard disk capacity']) ?? num(intro.match(/Hard\s*(\d+)/i)?.[1])
  const storageType = (t['hard disk type'] || intro.match(/\b(SSD|HDD)\b/i)?.[1] || '').toUpperCase() || null

  const batteryHours = num(t['battery life'])

  // Core/thread counts that can't be right (fewer threads than cores, a single core) are dropped.
  let cores = sameChip ? num(t['total cores']) : null
  let threads = sameChip ? num(t['total threads']) : null
  if ((cores !== null && cores < 2) || (cores !== null && threads !== null && threads < cores)) {
    notes.push(`cores/threads: spec table says ${cores}/${threads}; left out`)
    cores = null
    threads = null
  }

  return {
    brand,
    model,
    cpu,
    cpuFamily: cpuFamily(cpu),
    gen,
    cores,
    threads,
    baseGhz: clk.base,
    boostGhz: clk.boost,
    cacheMb,
    ramGb,
    ramType: t['memory technology'] || null,
    ramMhz,
    ramMaxGb,
    storageGb,
    storageType,
    gpu,
    gpuDedicated,
    gpuMemGb: gpuDedicated ? gpuMemGb : null,
    screenInch,
    resLabel: res?.label ?? null,
    resDims: res?.dims ?? null,
    touch,
    batteryHours,
    notes,
  }
}
