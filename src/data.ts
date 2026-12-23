import Papa from 'papaparse'

export const statuses = ['Active', 'Strike Off', 'Amalgamated', 'Under Liquidation'] as const
export interface Company {
  company_number: string
  name: string
  old_name: string
  state: string
  incorporated: string
  status: (typeof statuses)[number]
  paid_up_capital_inr: number
}

export function parseCompanies(csv: string): Company[] {
  const { data, errors, meta } = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: 'greedy',
    transform: (v) => v.trim(),
  })
  const fields = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr',
  ]
  if (errors.length || !data.length || fields.some((k) => !meta.fields?.includes(k)))
    throw Error('Invalid company file')
  const seen = new Set<string>()
  return data.map((r, i) => {
    const { name, company_number, old_name, state, incorporated } = r
    const status = statuses.find((s) => s === r.status)
    const paid_up_capital_inr = Number(r.paid_up_capital_inr)
    if (
      !name ||
      !state ||
      !status ||
      !/^[A-Z0-9]{21}$/.test(company_number) ||
      seen.has(company_number) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(incorporated) ||
      !Number.isFinite(Date.parse(incorporated)) ||
      new Date(incorporated).toISOString().slice(0, 10) !== incorporated ||
      !/^\d+$/.test(r.paid_up_capital_inr) ||
      !Number.isSafeInteger(paid_up_capital_inr)
    )
      throw Error('Invalid record at line ' + (i + 2))
    seen.add(company_number)
    return { company_number, name, old_name, state, incorporated, status, paid_up_capital_inr }
  })
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const dateLabel = (date: string) => dateFormat.format(new Date(date))
export function capital(n: number) {
  const crore = n >= 10000000
  return (
    '₹' +
    (n / (crore ? 10000000 : 100000)).toLocaleString('en-IN', { maximumFractionDigits: 2 }) +
    (crore ? ' crore' : ' lakh')
  )
}
