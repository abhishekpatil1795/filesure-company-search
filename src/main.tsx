import { ArrowRight, ArrowUpLeft, History, SpellCheck, Hash, Info } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Check,
  CircleHelp,
  Copy,
  Link2,
  Search,
  X,
  MapPin,
  CircleCheck,
  CircleX,
  ChevronDown,
  Layers,
  TriangleAlert,
  Activity,
  SearchX,
  Building2,
} from 'lucide-react'
import { parseCompanies, capital, dateLabel, statuses } from './data.ts'
import { indexCompanies, queryLimit, search, type Hit } from './search.ts'
import './style.css'

const examples = [
  ['Misspelled name', 'Sahyadrya Foods', SpellCheck, 'purple'],
  ['Former name', 'Everline Foods Pvt Ltd', History, 'blue'],
  ['Company number', 'U77625KA1992PTC100548', Hash, 'green'],
] as const

function Start({
  enter,
  browse,
  count,
}: {
  enter: (q: string) => void
  browse: () => void
  count: number
}) {
  return (
    <section className="start">
      <h2>Try an example</h2>
      <div className="examples">
        {examples.map(([label, text, Icon, tone]) => (
          <button key={text} onClick={() => enter(text)}>
            <span className={'sample-icon ' + tone}>
              <Icon size={21} />
            </span>
            <span>
              {label}
              <strong>{text}</strong>
            </span>
            <ArrowUpLeft size={18} />
          </button>
        ))}
      </div>
      <div className="browse">
        <button onClick={browse}>
          <Building2 size={18} />
          Browse all {count} companies
          <ArrowRight size={16} />
        </button>
        <p>This demo uses fictional company records.</p>
      </div>
    </section>
  )
}

function CopyButton({ cin }: { cin?: string }) {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2500)
    return () => clearTimeout(timer)
  }, [message])
  async function copy() {
    try {
      await navigator.clipboard.writeText(cin ?? location.href)
      setMessage('Copied')
    } catch {
      setMessage(cin ? 'Select the CIN to copy it' : 'Copy the link from the address bar')
    }
  }
  const Icon = message === 'Copied' ? Check : cin ? Copy : Link2
  return (
    <button
      type="button"
      className={cin ? 'copy' : 'share'}
      aria-label={cin ? 'Copy CIN ' + cin : 'Share search by copying link'}
      title={cin ? 'Copy CIN' : 'Copy search link'}
      onClick={copy}
    >
      <Icon size={cin ? 19 : 17} />
      {!cin && <span>Share search</span>}
      <span className="feedback" role="status">
        {message}
      </span>
    </button>
  )
}

function Header({ showShare }: { showShare: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <header>
      <div className="wrap top">
        <div className="brand">
          <img src="./filesure.png" alt="FileSure" width="134" height="20" />
          <span>Demo data</span>
        </div>
        <nav aria-label="Search tools">
          <button aria-label="Search tips" onClick={() => dialog.current?.showModal()}>
            <CircleHelp size={17} />
            <span className="tips-label">Search tips</span>
          </button>
          {showShare && <CopyButton />}
        </nav>
        <dialog ref={dialog} aria-labelledby="tips">
          <div className="line">
            <h2 id="tips">Search tips</h2>
            <button aria-label="Close tips" onClick={() => dialog.current?.close()}>
              <X size={20} />
            </button>
          </div>
          <p>
            <b>Try a distinctive word.</b> Misspellings and reordered words are welcome. “Pvt Ltd”
            and “Private Limited” are equivalent.
          </p>
          <p>
            <b>Check former names.</b> Search “Everline Foods Pvt Ltd” to see its current name.
            Approximate matches are labelled.
          </p>
          <p>
            <b>Compare company numbers.</b> Two companies can share a name and state. Check the full
            Corporate Identity Number (CIN) and incorporation date. A partial number must include a
            digit.
          </p>
          <p>
            These 600 records are fictional. Share search copies the query and filters in a link.
          </p>
        </dialog>
      </div>
    </header>
  )
}

function readParams() {
  const url = new URLSearchParams(location.search)
  return {
    q: url.get('q') ?? '',
    state: url.get('state') ?? '',
    status: url.get('status') ?? '',
    browse: url.get('browse') === 'all' ? 'all' : '',
  }
}
type Params = ReturnType<typeof readParams>
const statusInfo = {
  Active: [CircleCheck, 'green'],
  'Strike Off': [CircleX, 'red'],
  Amalgamated: [Layers, 'blue'],
  'Under Liquidation': [TriangleAlert, 'orange'],
} as const

function highlight(hit: Hit, field: Hit['field']) {
  const text = hit.row[field]
  if (field !== hit.field) return text
  let pos = 0
  const pieces = hit.marks.map(([start, end]) => {
    const before = text.slice(pos, start)
    pos = end
    return (
      <span key={start}>
        {before}
        <mark>{text.slice(start, end)}</mark>
      </span>
    )
  })
  return (
    <>
      {pieces}
      {text.slice(pos)}
    </>
  )
}
function RecordRow({ hit, grouped = false }: { hit: Hit; grouped?: boolean }) {
  const r = hit.row
  const date = dateLabel(r.incorporated)
  const [Status, tone] = statusInfo[r.status]
  return (
    <li className="record">
      <div className="identity">
        <div>
          {!grouped && <h3>{highlight(hit, 'name')}</h3>}
          <div className="cin">
            <span>{highlight(hit, 'company_number')}</span>
            <CopyButton cin={r.company_number} />
          </div>
          {r.old_name && <div className="former">Formerly {highlight(hit, 'old_name')}</div>}
          {hit.fuzzy && (
            <small>Approximate {hit.field === 'old_name' ? 'former ' : ''}name match</small>
          )}
        </div>
      </div>
      <span className={'badge ' + tone}>
        <Status size={14} />
        {r.status}
      </span>
      <div className="datum">
        <span>State</span>
        {r.state}
      </div>
      <div className="datum">
        <span>Incorporated</span>
        <time dateTime={r.incorporated}>
          {date.slice(0, -4)}
          <strong>{date.slice(-4)}</strong>
        </time>
      </div>
      <div className="datum">
        <span>Paid-up capital</span>
        {capital(r.paid_up_capital_inr)}
      </div>
    </li>
  )
}

// Keep the first occurrence of each registered name in result order.
// Batch by company, so loading more can extend a group without duplicating it.
function CompanyGroups({ hits, limit }: { hits: Hit[]; limit: number }) {
  const groups = new Map<string, Hit[]>()
  for (const hit of hits) {
    const group = groups.get(hit.row.name)
    if (group) group.push(hit)
    else groups.set(hit.row.name, [hit])
  }
  const items = []
  let remaining = limit
  for (const [name, group] of groups) {
    if (remaining <= 0) break
    const shown = group.slice(0, remaining)
    remaining -= shown.length
    if (group.length === 1) {
      items.push(<RecordRow hit={group[0]} key={name} />)
      continue
    }
    items.push(
      <li key={name} className="namesakes">
        <div className="group-title">
          <h3>{highlight(group[0], 'name')}</h3>
          <span>
            {shown.length < group.length && shown.length + ' of '}
            {countLabel(group.length)}
          </span>
        </div>
        <ul aria-label={name}>
          {shown.map((hit) => (
            <RecordRow key={hit.row.company_number} hit={hit} grouped />
          ))}
        </ul>
      </li>,
    )
  }
  return <ul>{items}</ul>
}

type Update = (change: Partial<Params>, push?: boolean) => void
function Filter({
  field,
  values,
  params,
  hits,
  update,
}: {
  field: 'state' | 'status'
  values: readonly string[]
  params: Params
  hits: Hit[]
  update: Update
}) {
  const other = field === 'state' ? 'status' : 'state'
  const eligible = hits.filter(({ row }) => !params[other] || row[other] === params[other])
  const label = field === 'state' ? 'All states' : 'All statuses'
  const Icon = field === 'state' ? MapPin : Activity
  return (
    <label className={'filter ' + (params[field] ? 'chosen' : '')}>
      <Icon size={16} />
      <span>{params[field] || label}</span>
      <ChevronDown size={15} />
      <select
        aria-label={'Filter by ' + field}
        value={params[field]}
        onChange={(e) => update({ [field]: e.target.value }, true)}
      >
        <option value="">
          {label} ({eligible.length})
        </option>
        {values.map((value) => (
          <option value={value} key={value}>
            {value} ({eligible.filter((h) => h.row[field] === value).length})
          </option>
        ))}
      </select>
    </label>
  )
}
const countLabel = (n: number) => n + (n === 1 ? ' company' : ' companies')
const batch = 20
function NoMatches({ query, update }: { query: string; update: Update }) {
  const words = query.trim().split(/\s+/)
  const digits = query.match(/\d+/g)?.at(-1)
  let advice = 'Enter a name or a company number containing digits.'
  let retry = ''
  if (digits) {
    advice = 'Check the digits against the registration document or try the last few digits.'
    retry = digits.slice(-6)
    if (retry === query.trim()) retry = digits.length > 4 ? digits.slice(-4) : ''
  } else if (words.length > 1) {
    advice = 'Try the company name without the last word. You can filter by state afterwards.'
    retry = words.slice(0, -1).join(' ')
  } else if (/[a-z]/i.test(query)) {
    advice = 'Check the spelling or try the first few letters of the name.'
    if (words[0].length > 2) retry = words[0].slice(0, Math.min(4, words[0].length - 1))
  }
  return (
    <>
      <h2>No companies found</h2>
      <p>{advice}</p>
      {retry && <button onClick={() => update({ q: retry }, true)}>Search for {retry}</button>}
      <button onClick={() => update({ q: '', state: '', status: '' }, true)}>
        Try another search
      </button>
    </>
  )
}

function Results({
  hits,
  visible,
  params,
  states,
  update,
}: {
  hits: Hit[]
  visible: Hit[]
  params: Params
  states: string[]
  update: Update
}) {
  const [limit, setLimit] = useState(batch)
  const { q, state, status } = params
  useEffect(() => setLimit(batch), [q, state, status])
  const n = visible.length
  const ignored = hits[0]?.ignored
  const reset = () => update({ state: '', status: '' }, true)
  return (
    <section aria-label="Company results">
      <div className="toolbar line">
        <h2 id="count" tabIndex={-1}>
          {q.trim() ? countLabel(n) + ' found' : countLabel(n)}
        </h2>
        <div className="filters">
          {(state || status) && (
            <button className="reset" onClick={reset}>
              Clear filters
            </button>
          )}
          <Filter field="state" values={states} {...{ params, update, hits }} />
          <Filter field="status" values={statuses} {...{ params, update, hits }} />
        </div>
      </div>
      {ignored && (
        <div className="hint" role="status">
          <Info size={16} />
          <span>
            Ignoring “{ignored.text}” in the company name.
            {ignored.state && ignored.state !== state && (
              <button className="reset" onClick={() => update({ state: ignored.state }, true)}>
                Filter by {ignored.state}
              </button>
            )}
          </span>
        </div>
      )}
      {n ? (
        <>
          <div className="directory">
            <div className="columns" aria-hidden="true">
              <span>Company name</span>
              <span>Status</span>
              <span>State</span>
              <span>Incorporated</span>
              <span>Paid-up capital</span>
            </div>
            <CompanyGroups hits={visible} limit={limit} />
          </div>
          <div className="more">
            <span aria-live="polite">
              Showing {Math.min(n, limit)} of {n}
            </span>
            {limit < n && (
              <button onClick={() => setLimit(limit + batch)}>
                Show {Math.min(n - limit, batch)} more <ChevronDown size={16} />
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="notice">
          <SearchX size={30} />
          {hits.length ? (
            <>
              <h2>Filters hide all matches</h2>
              <p>{countLabel(hits.length)} found before filtering.</p>
              <button onClick={reset}>Remove filters</button>
            </>
          ) : (
            <NoMatches query={q} update={update} />
          )}
        </div>
      )}
      <footer>Demo data from FileSure. These company records are fictional.</footer>
    </section>
  )
}
function App() {
  const [params, setParams] = useState(readParams)
  const [index, setIndex] = useState<ReturnType<typeof indexCompanies>>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const { q } = params
  const tooLong = q.length > queryLimit
  useEffect(() => {
    if (matchMedia('(min-width: 800px) and (pointer:fine)').matches) input.current?.focus()
    const restore = () => setParams(readParams())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    let active = true
    fetch('./companies.csv', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error('Registry unavailable')
        const data = indexCompanies(parseCompanies(await response.text()))
        if (active) setIndex(data)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt])

  function update(change: Partial<Params>, push = false) {
    const next = { ...params, ...change }
    if (change.q !== undefined) next.browse = ''
    const url = new URL(location.href)
    for (const [k, v] of Object.entries(next)) {
      if (v && (k !== 'q' || v.length <= 512)) url.searchParams.set(k, v)
      else url.searchParams.delete(k)
    }
    if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null, '', url)
    setParams(next)
  }
  function enter(text: string) {
    update({ q: text }, true)
    input.current?.focus()
  }
  const hits = useMemo(() => (index ? search(index, q) : []), [index, q])
  const states = useMemo(
    () => Array.from(new Set(index?.map(({ row }) => row.state))).sort(),
    [index],
  )
  const active = {
    q,
    browse: params.browse,
    state: states.includes(params.state) ? params.state : '',
    status: statuses.find((s) => s === params.status) ?? '',
  }
  const started = Boolean(q.trim() || active.state || active.status || active.browse)
  const visible = hits.filter(
    ({ row }) =>
      (!active.state || row.state === active.state) &&
      (!active.status || row.status === active.status),
  )
  const browse = () => update({ browse: 'all' }, true)
  return (
    <>
      <Header showShare={started && !tooLong} />
      <main className={started ? 'wrap searching' : 'wrap'}>
        <section className="intro">
          <h1>Find a company</h1>
          <p>Search by current name, former name or company number (CIN).</p>
        </section>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (!started) {
              browse()
              return
            }
            if (tooLong) {
              input.current?.focus()
              return
            }
            const count = document.getElementById('count')
            count?.focus({ preventScroll: true })
            count?.scrollIntoView({ block: 'nearest' })
          }}
        >
          <Search aria-hidden="true" size={23} />
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={q}
            onChange={(e) => update({ q: e.target.value })}
            aria-label="Company name, former name or CIN"
            placeholder="Company name or CIN"
            aria-invalid={tooLong}
          />
          {started && (
            <button
              className="clear"
              type="button"
              aria-label="Clear search"
              onClick={() => {
                update({ q: '', state: '', status: '' }, true)
                input.current?.focus()
              }}
            >
              <X size={18} />
            </button>
          )}
          <button className="primary">Search</button>
        </form>
        <div className="sr" role="status" aria-live="polite" aria-atomic="true">
          {index && started && !tooLong ? countLabel(visible.length) + ' found' : ''}
        </div>
        {failed ? (
          <section className="notice" role="alert">
            <h2>Couldn’t load company records</h2>
            <p>Check your connection and try again.</p>
            <button
              onClick={() => {
                setFailed(false)
                setAttempt(attempt + 1)
              }}
            >
              Retry
            </button>
          </section>
        ) : !index ? (
          <p className="notice" role="status">
            Loading company records…
          </p>
        ) : tooLong ? (
          <section className="notice" role="alert">
            <h2>Search is too long</h2>
            <p>Use up to {queryLimit} characters. Try just the distinctive words or a CIN.</p>
            <button onClick={() => enter('')}>Clear search</button>
          </section>
        ) : !started ? (
          <Start count={index.length} enter={enter} browse={browse} />
        ) : (
          <Results hits={hits} visible={visible} params={active} states={states} update={update} />
        )}
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
