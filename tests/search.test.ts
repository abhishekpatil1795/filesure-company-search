import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseCompanies, capital } from '../src/data.ts'
import { search, indexCompanies, editDistance } from '../src/search.ts'
const raw = readFileSync('public/companies.csv', 'utf8')
const rows = parseCompanies(raw)
const index = indexCompanies(rows)
const find = (q: string) => search(index, q)
const twin = 'Parvatiya Trading Private Limited'
const cin = 'U77625KA1992PTC100548'
test('validate the snapshot', () => {
  assert.equal(rows.length, 600)
  assert.equal(new Set(rows.map((r) => r.name)).size, 424)
  assert.equal(rows.filter((r) => r.old_name).length, 90)
  assert.equal(find('').length, 600)
  assert.equal(find('   ').length, 600)
})
test('invalid data rejects the whole load', () => {
  for (const input of [
    '',
    '<html>offline</html>',
    raw.replace(cin, '0'),
    raw.replace('2023-07-22', '2023-02-29'),
    raw.replace('14200000', '-100'),
    raw + '\n' + raw.split('\n')[1],
  ])
    assert.throws(() => parseCompanies(input))
})
test('identical names and same-state twins survive', () => {
  const list = find('  PARVATIYA,  (Trading) PVT. ltd. ')
  assert.equal(list.filter((h) => h.row.name === twin).length, 4)
  assert.equal(list.filter((h) => h.row.name === twin && h.row.state === 'Karnataka').length, 2)
  assert.deepEqual(
    list.slice(0, 4).map((h) => h.row.name),
    Array(4).fill(twin),
  )
})
test('current match before equal former, even when suffixes differ', () => {
  const list = find('indrayani steels ltd')
  assert.equal(list[0].row.name, 'Indrayani Steels Limited')
  assert.equal(list[1].row.name, 'Girnar Trading Limited')
  assert.equal(list[1].field, 'old_name')
  assert.equal(find('Everline Foods Private Limited')[0].field, 'old_name')
})
test('every current name and CIN finds every namesake and only one copy of each record', () => {
  for (const row of rows) {
    const hits = find(row.name)
    assert.equal(hits[0].row.name, row.name)
    assert.equal(hits.filter((h) => h.row.company_number === row.company_number).length, 1)
    assert.deepEqual(
      find(row.company_number).map((h) => h.row),
      [row],
    )
    if (row.old_name)
      assert.ok(find(row.old_name).some((h) => h.row === row && h.field === 'old_name'))
  }
})
test('bracketed, plain and absent India rank independently', () => {
  for (const suffix of ['', ' India', ' (India)']) {
    const name = 'Jaldhara Infra' + suffix
    assert.equal(find(name)[0].row.name, name + ' Private Limited')
  }
})
test('CIN substring is literal, space and case insensitive', () => {
  for (const q of ['u77625 ka1992 ptc 100548', 'KA19', '100 548', '77625']) {
    assert.ok(find(q).some((h) => h.row.company_number === cin && h.field === 'company_number'))
  }
  assert.equal(find('U77625KA1992PTC100549').length, 0)
})
for (const query of [
  'parvtiya',
  'parvattiya',
  'parvatxya',
  'parvatiay',
  'trading parvatiya',
  'parvatiyatrading',
  'parvatiya tra',
  'parvatiya trading private limited',
]) {
  test('recover ' + query, () => assert.ok(find(query).some((h) => h.row.name === twin)))
}
test('joined words still work with suffixes or in reverse order', () => {
  for (const query of [
    'parvatiyatradingpvtltd',
    'ParvatiyaTradingPrivateLimited',
    'tradingparvatiya',
    'parvatiya-trading pvtltd',
  ]) {
    assert.equal(find(query)[0]?.row.name, twin, query)
  }
})
test('unusual spellings, swapped letters and fuzzy labels', () => {
  assert.equal(editDistance('abc', 'acb'), 1)
  assert.equal(find('Sahyadrya Foods')[0].fuzzy, true)
  assert.equal(find('Kaveria Trading')[0].row.name, 'Kaveriya Trading Private Limited')
})
test('weak or malformed queries do not return spurious matches', () => {
  for (const q of [
    '.?![]',
    'परीक्षण',
    'private ltd',
    'Pvt.',
    'xyzzy',
    'sahyadriya bananas',
    'agro agro',
    'q'.repeat(500),
    '⭐',
  ])
    assert.equal(find(q).length, 0, q)
})
test('capital units', () => {
  assert.equal(capital(4000000), '₹40 lakh')
  assert.equal(capital(46700000), '₹4.67 crore')
})

const foods = 'Sahyadriya Foods'
function sameResults(query: string, clean: string) {
  test('same results for ' + query, () => {
    const ids = (text: string) => find(text).map((hit) => hit.row.company_number)
    assert.ok(ids(clean).length)
    assert.deepEqual(ids(query), ids(clean))
  })
}
sameResults(foods + ' Private Limted', foods + ' Private Limited')
sameResults(foods + ' Privte Limted', foods + ' Private Limited')
sameResults(foods + ' Priv', foods + ' Private')
sameResults(foods + ' (P) Ltd', foods + ' Private Limited')
sameResults(foods + ' P Ltd', foods + ' Private Limited')
sameResults('U77625-KA1992-PTC100548', cin)
sameResults('CIN: ' + cin, cin)
sameResults(cin + '.', cin)
for (const extra of ['Gujarat', '2001', 'Uttar Pradesh']) {
  sameResults(foods + ' ' + extra, foods)
}
test('a state or year alone never triggers a fallback to all names', () => {
  assert.equal(find('Gujarat').length, 0)
  assert.ok(find('2001').every((h) => h.field === 'company_number'))
  assert.equal(find(foods + ' bananas').length, 0)
})
sameResults('Parvatiya Trading Co', 'Parvatiya Trading')
sameResults('Sahyadriya Food Company', 'Sahyadriya Foods')
test('CIN fragments require a digit even if they match many identifiers', () => {
  assert.equal(find('ptc').length, 0)
  assert.equal(find('PLC').length, 0)
  assert.ok(find('PTC100').some((hit) => hit.row.company_number === cin))
})
