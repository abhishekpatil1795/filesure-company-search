import type { Company } from './data.ts'

export const queryLimit = 120
type Span = [number, number]
type Field = 'name' | 'old_name' | 'company_number'
export type Hit = {
  row: Company
  field: Field
  marks: Span[]
  score: number
  fuzzy: boolean
  ignored?: { text: string; state?: string }
}

function normalize(text: string) {
  const tokens = Array.from(text.matchAll(/[\p{L}\p{N}]+/gu), (m) => {
    const word = m[0].toLowerCase()
    return {
      word: word === 'pvt' ? 'private' : word === 'ltd' ? 'limited' : word,
      start: m.index,
      end: m.index + m[0].length,
    }
  })
  const legal = tokens.filter((t) => ['private', 'limited'].includes(t.word))
  const core = tokens.filter((t) => !legal.includes(t))
  return {
    core,
    legal,
    joined: core.map((t) => t.word).join(''),
    brackets: /[([{]\s*india\s*[)\]}]/i.test(text),
  }
}
type Name = ReturnType<typeof normalize>
type Token = Name['core'][number]
export const indexCompanies = (rows: Company[]) =>
  rows.map((row) => ({ row, name: normalize(row.name), old_name: normalize(row.old_name) }))

// Optimal string alignment. A transposition of adjacent letters costs one edit.
export function editDistance(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  let prior = prev
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      next[j] = Math.min(
        prev[j] + 1,
        next[j - 1] + 1,
        prev[j - 1] + Number(a[i - 1] !== b[j - 1]),
        swap ? prior[j - 2] + 1 : Infinity,
      )
    }
    prior = prev
    prev = next
  }
  return prev[b.length]
}

function typoCost(a: string, b: string) {
  const max = Math.min(2, Math.floor(Math.max(a.length, b.length) / 4))
  if (!max || a.length < 3 || Math.abs(a.length - b.length) > max) return Infinity
  const edits = editDistance(a, b)
  return edits <= max ? edits : Infinity
}
const span = (t: Token): Span => [t.start, t.end]
type Quality = { rank: number; marks: Span[]; cost: number }

// Assign different target words to each query word. The sample has at most
// three meaningful words per name, so trying the alternatives is inexpensive.
function matchWords(need: Token[], available: Token[]): Quality | null {
  if (!need.length) return { rank: 2, marks: [], cost: 0 }
  if (need.length > available.length) return null
  const [first, ...rest] = need
  let best: Quality | null = null
  for (const candidate of available) {
    const prefix = candidate.word.startsWith(first.word)
    const edits = prefix ? 0 : typoCost(first.word, candidate.word)
    if (!Number.isFinite(edits)) continue
    const tail = matchWords(
      rest,
      available.filter((t) => t !== candidate),
    )
    if (!tail) continue
    const cost = edits + tail.cost
    const end = prefix ? candidate.start + first.word.length : candidate.end
    if (!best || cost < best.cost)
      best = { rank: cost ? 1 : 2, cost, marks: [[candidate.start, end], ...tail.marks] }
  }
  return best
}

function joinedWords(text: string, available: Token[]): Span[] | null {
  if (!text) return []
  for (const t of available) {
    if (!text.startsWith(t.word)) continue
    const rest = joinedWords(
      text.slice(t.word.length),
      available.filter((other) => other !== t),
    )
    if (rest) return [span(t), ...rest]
  }
  return null
}

function quality(q: Name, n: Name): Quality | null {
  if (!n.joined) return null
  if (q.joined === n.joined) return { rank: 4, marks: n.core.map(span), cost: 0 }
  if (n.joined.startsWith(q.joined)) {
    let remaining = q.joined.length
    const marks: Span[] = []
    for (const t of n.core) {
      if (remaining <= 0) break
      marks.push([t.start, Math.min(t.start + remaining, t.end)])
      remaining -= t.word.length
    }
    return { rank: 3, marks, cost: 0 }
  }
  const words = matchWords(q.core, n.core)
  if (words) return words
  const reordered = joinedWords(q.joined, n.core)
  if (reordered) return { rank: 2, cost: 0, marks: reordered }
  // A joined query may contain a typo across a word boundary.
  if (q.core.length === 1 && n.core.length > 1) {
    const cost = typoCost(q.joined, n.joined)
    if (Number.isFinite(cost)) return { rank: 1, cost, marks: n.core.map(span) }
  }
  return null
}

function nameHit(q: Name, n: Name, row: Company, field: 'name' | 'old_name'): Hit | null {
  const result = quality(q, n)
  if (!result) return null
  const sameLegal =
    q.legal.length && q.legal.map((t) => t.word).join() === n.legal.map((t) => t.word).join()
  const hasIndia = (name: Name) => name.core.some((t) => t.word === 'india')
  const sameVariant = hasIndia(q) === hasIndia(n) && q.brackets === n.brackets
  const score =
    result.rank * 1000 -
    result.cost * 100 +
    (sameLegal ? 30 : 0) +
    (sameVariant ? 20 : 0) +
    (field === 'name' ? 10 : 0)
  const legal = n.legal.filter((t) => q.legal.some((other) => other.word === t.word)).map(span)
  return {
    row,
    field,
    score,
    fuzzy: result.rank === 1,
    marks: [...result.marks, ...legal].sort((a, b) => a[0] - b[0]),
  }
}

// Only correct legal words in the suffix, keeping the registered text and offsets intact.
function normalizeQuery(input: string) {
  const words = input.replace(/(private|pvt)?(limited|ltd)\b/gi, ' $1 $2')
  const parts = words.toLowerCase().split(/([^\p{L}\p{N}]+)/u)
  for (let i = parts.length - 1; i >= 0; i -= 2) {
    const word = parts[i]
    if (!word || word === 'ltd' || word === 'pvt') continue
    if (word.length >= 6 && editDistance(word, 'limited') <= 1) parts[i] = 'limited'
    else if (word.length >= 6 && editDistance(word, 'private') <= 1) parts[i] = 'private'
    else if (word.length >= 3 && 'private'.startsWith(word)) parts[i] = 'private'
    else if (word === 'p' && ['limited', 'ltd'].includes(parts[i + 2])) parts[i] = 'private'
    else if (i > 0 && (word === 'co' || word === 'company')) parts[i] = ''
    else break
  }
  return normalize(parts.join(''))
}

export function search(index: ReturnType<typeof indexCompanies>, input: string): Hit[] {
  if (input.length > queryLimit) return []
  const hits = match(index, input)
  if (hits.length) return hits

  // Only relax a failed name query for an explicit state or a trailing year.
  const text = input.trim().replace(/\s+/g, ' ')
  const lower = text.toLowerCase()
  const year = text.match(/\s(\d{4})$/)?.[1]
  const state = year
    ? undefined
    : index.find(({ row }) => lower.endsWith(' ' + row.state.toLowerCase()))?.row.state
  const extra = year ?? state
  if (!extra) return []
  const name = text.slice(0, -extra.length).trim()
  if (!/\p{L}/u.test(name) || /\d/.test(name)) return []
  const ignored = { text: text.slice(-extra.length), state }
  return match(index, name).map((hit) => ({ ...hit, ignored }))
}

function match(index: ReturnType<typeof indexCompanies>, input: string): Hit[] {
  if (!input.trim())
    return index.map(({ row }) => ({ row, score: 0, field: 'name', marks: [], fuzzy: false }))
  const q = normalizeQuery(input)
  if (!q.joined) return []
  const id = input
    .toUpperCase()
    .replace(/^\s*CIN\s*:\s*/, '')
    .replace(/[\s-]/g, '')
    .replace(/\.$/, '')
  const tryNumber = /^[A-Z0-9]+$/.test(id) && /\d/.test(id)
  const hits: Hit[] = []
  for (const { row, name, old_name } of index) {
    const at = tryNumber ? row.company_number.indexOf(id) : -1
    if (at >= 0) {
      hits.push({
        row,
        field: 'company_number',
        score: id.length === 21 ? 6000 : 3500,
        marks: [[at, at + id.length]],
        fuzzy: false,
      })
      continue
    }
    if (/\d/.test(id)) continue
    const current = nameHit(q, name, row, 'name')
    const old = nameHit(q, old_name, row, 'old_name')
    const hit = current && (!old || current.score >= old.score) ? current : old
    if (hit) hits.push(hit)
  }
  return hits.sort(
    (a, b) =>
      b.score - a.score ||
      a.row.name.localeCompare(b.row.name) ||
      a.row.state.localeCompare(b.row.state) ||
      a.row.company_number.localeCompare(b.row.company_number),
  )
}
