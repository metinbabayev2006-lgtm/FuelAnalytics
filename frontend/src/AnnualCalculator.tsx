import { useRef, useState } from 'react'
import './AnnualCalculator.css'

export type FuelId = 'e10' | 'diesel' | 'lpg' | 'electric'
export type AnnualResult = { fuel: FuelId; total: number; quantity: number }

const fuels: Record<FuelId, { name: string; unit: string; priceUnit: string; amountExample: string; priceExample: string }> = {
  e10: { name: 'Super E10', unit: 'Liter', priceUnit: '€/Liter', amountExample: '40', priceExample: '1,75' },
  diesel: { name: 'Diesel', unit: 'Liter', priceUnit: '€/Liter', amountExample: '45', priceExample: '1,65' },
  lpg: { name: 'Autogas (LPG)', unit: 'Liter', priceUnit: '€/Liter', amountExample: '40', priceExample: '0,85' },
  electric: { name: 'Elektro (Strom)', unit: 'kWh', priceUnit: '€/kWh', amountExample: '40', priceExample: '0,45' },
}
const monthNames = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
const regions = ['Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern', 'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Sachsen', 'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen']

type Entry = { id: number; amount: string; price: string }
type Field = 'amount' | 'price'

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const plain = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const priceFormat = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })

function parse(value: string, max: number): number | null {
  const text = value.trim().replace(',', '.')
  const n = Number(text)
  return /^\d+(\.\d+)?$/.test(text) && Number.isFinite(n) && n > 0 && n <= max ? n : null
}

export function AnnualCalculator({ onResult, onShowTaxes }: { onResult: (result: AnnualResult | null) => void; onShowTaxes: () => void }) {
  const nextId = useRef(monthNames.length)
  const [fuel, setFuel] = useState<FuelId>('e10')
  const [region, setRegion] = useState('')
  const [city, setCity] = useState('')
  const [months, setMonths] = useState<Entry[][]>(() => monthNames.map((_, index) => [{ id: index, amount: '', price: '' }]))
  const [submitted, setSubmitted] = useState(false)
  const [showResult, setShowResult] = useState(false)
  const info = fuels[fuel]

  function changed() {
    setShowResult(false)
    onResult(null)
  }
  function updateEntry(month: number, id: number, field: Field, value: string) {
    changed()
    setMonths(current => current.map((entries, index) => index !== month ? entries : entries.map(entry => entry.id === id ? { ...entry, [field]: value } : entry)))
  }
  function addEntry(month: number) {
    changed()
    const id = nextId.current++
    setMonths(current => current.map((entries, index) => index !== month ? entries : [...entries, { id, amount: '', price: '' }]))
  }
  function removeEntry(month: number, id: number) {
    changed()
    setMonths(current => current.map((entries, index) => {
      if (index !== month) return entries
      return entries.length > 1 ? entries.filter(entry => entry.id !== id) : [{ ...entries[0], amount: '', price: '' }]
    }))
  }

  // Auswertung jeder Zeile: leer, gültig oder fehlerhaft
  const rows = months.map(entries => entries.map(entry => {
    const blank = entry.amount.trim() === '' && entry.price.trim() === ''
    const amount = parse(entry.amount, 1000)
    const price = parse(entry.price, 10)
    return { entry, blank, amount, price, valid: amount !== null && price !== null }
  }))
  const monthTotals = rows.map(entries => entries.reduce((sum, row) => row.valid ? sum + row.amount! * row.price! : sum, 0))
  const validRows = rows.flat().filter(row => row.valid)
  const badRows = rows.flat().filter(row => !row.blank && !row.valid).length
  const total = validRows.reduce((sum, row) => sum + row.amount! * row.price!, 0)
  const quantity = validRows.reduce((sum, row) => sum + row.amount!, 0)
  const problem = !region || city.trim() === '' || badRows > 0 || validRows.length === 0

  function calculate() {
    setSubmitted(true)
    if (problem) {
      setShowResult(false)
      onResult(null)
      return
    }
    setShowResult(true)
    onResult({ fuel, total, quantity })
  }
  function changeFuel(next: FuelId) {
    changed()
    setFuel(next)
  }

  return <section id="annual-calculator" className="annual-calculator" aria-label="Jahresrechner">
    <section className="secondary-panel" aria-labelledby="annual-basics">
      <p className="section-kicker">01 · DEINE ANGABEN</p>
      <h2 id="annual-basics">Was fährst du, und wo tankst du?</h2>
      <p>Wähle Kraftstoff und Ort. Die Preise trägst du unten pro Tankung ein.</p>
      <div className="annual-fields">
        <label>Kraftstoff
          <select value={fuel} onChange={event => changeFuel(event.target.value as FuelId)}>
            {(Object.keys(fuels) as FuelId[]).map(id => <option key={id} value={id}>{fuels[id].name}</option>)}
          </select>
        </label>
        <label>Bundesland
          <select value={region} onChange={event => { changed(); setRegion(event.target.value) }} aria-invalid={submitted && !region}>
            <option value="">Bitte wählen</option>
            {regions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label>Stadt oder Kreis
          <input value={city} placeholder="z. B. Bielefeld" onChange={event => { changed(); setCity(event.target.value) }} aria-invalid={submitted && city.trim() === ''} />
        </label>
      </div>
    </section>

    <section className="secondary-panel" aria-labelledby="annual-history">
      <p className="section-kicker">02 · TANKHISTORIE</p>
      <h2 id="annual-history">Was hast du getankt, und was hat es gekostet?</h2>
      <p>Pro Tankung eine Zeile. Der Preis ist nicht jedes Mal gleich, deshalb trägst du ihn für jede Tankung einzeln ein. Monate ohne Tankung lässt du leer.</p>
      <div className="annual-months">
        {monthNames.map((name, month) => <div className="annual-month" key={name}>
          <div className="annual-month-head"><strong>{name}</strong><span>{euro.format(monthTotals[month])}</span></div>
          <div className="annual-cols" aria-hidden="true"><span>Menge ({info.unit})</span><span>Preis ({info.priceUnit})</span><span className="annual-right">Summe</span><span /></div>
          {rows[month].map(row => <div className="annual-entry" key={row.entry.id}>
            <input inputMode="decimal" placeholder={info.amountExample} aria-label={`${name}: Menge in ${info.unit}`} value={row.entry.amount} onChange={event => updateEntry(month, row.entry.id, 'amount', event.target.value)} aria-invalid={!row.blank && row.amount === null && (submitted || row.entry.amount.trim() !== '')} />
            <input inputMode="decimal" placeholder={info.priceExample} aria-label={`${name}: Preis in ${info.priceUnit}`} value={row.entry.price} onChange={event => updateEntry(month, row.entry.id, 'price', event.target.value)} aria-invalid={!row.blank && row.price === null && (submitted || row.entry.price.trim() !== '')} />
            <span className="annual-right annual-sum">{row.valid ? euro.format(row.amount! * row.price!) : '–'}</span>
            <button type="button" className="annual-remove" aria-label={`${name}: Zeile entfernen`} onClick={() => removeEntry(month, row.entry.id)}>×</button>
          </div>)}
          <button type="button" className="annual-add" onClick={() => addEntry(month)}>+ Tankung hinzufügen</button>
        </div>)}
      </div>
      <p className="field-help">Menge: mehr als 0 bis 1.000 {info.unit}. Preis: mehr als 0 bis 10 {info.priceUnit}.</p>
      {submitted && problem && <p className="error" role="status">
        {!region || city.trim() === '' ? 'Bitte wähle Bundesland und Stadt. ' : ''}
        {badRows > 0 ? 'Bei markierten Zeilen fehlt Menge oder Preis. ' : ''}
        {validRows.length === 0 && badRows === 0 ? 'Trage mindestens eine Tankung mit Menge und Preis ein.' : ''}
      </p>}
      <button type="button" className="annual-calculate" onClick={calculate}>Jahresspritpreis berechnen</button>

      {showResult && <div className="annual-result" role="status">
        <p className="section-kicker">DEIN ERGEBNIS</p>
        <strong className="annual-total">{euro.format(total)}</strong>
        <p>hast du in diesem Jahr fürs Tanken oder Laden ausgegeben.</p>
        <dl>
          <div><dt>Pro Monat (Ø)</dt><dd>{euro.format(total / 12)}</dd></div>
          <div><dt>Ø Preis pro {info.unit}</dt><dd>{priceFormat.format(total / quantity)} €</dd></div>
          <div><dt>Gesamtmenge</dt><dd>{plain.format(quantity)} {info.unit}</dd></div>
          <div><dt>Tankungen</dt><dd>{validRows.length}</dd></div>
        </dl>
        <a className="annual-link" href="#taxes" onClick={event => { event.preventDefault(); onShowTaxes() }}>Wie viel davon sind Steuern und Abgaben? →</a>
      </div>}
      <p className="calculation-note">Hinweis: Bundesland und Stadt werden später genutzt, um Preise aus der Datenbank vorzuschlagen. Aktuell rechnet der Jahresrechner mit den Preisen, die du einträgst.</p>
    </section>
  </section>
}
