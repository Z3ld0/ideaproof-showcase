import { writeFile } from 'node:fs/promises'
import { XMLParser } from 'fast-xml-parser'

const source =
  'https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml'
const response = await fetch(source)
if (!response.ok) throw new Error(response.statusText)
const { ISO_4217: list } = new XMLParser({ ignoreAttributes: false }).parse(
  await response.text(),
)
const active = list.CcyTbl.CcyNtry.filter(
  (row) =>
    row.Ccy &&
    row.CcyNm?.['@_IsFund'] !== 'true' &&
    Number.isInteger(row.CcyMnrUnts),
)
const currencies = Object.fromEntries(
  active.map((row) => [row.Ccy, row.CcyMnrUnts]).sort(),
)
const snapshot = { source, published: list['@_Pblshd'], currencies }
if (!snapshot.published || !currencies.CAD) throw new Error('Invalid SIX list')
await writeFile('src/iso4217.json', JSON.stringify(snapshot, null, 2) + '\n')
console.log(snapshot.published, Object.keys(currencies).length)
