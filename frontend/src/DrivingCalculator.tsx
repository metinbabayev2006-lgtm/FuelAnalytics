import { useState } from 'react'
import { TankCalculator } from './TankCalculator'
import { euroFormat, litreFormat, parseTankVolume } from './tankCosts'
export type PriceContext = { min: number; max: number; fuel: string; demo: boolean; observedAt: string }
function decimal(value: string, max: number, zero = false): number | null {
  const text = value.trim().replace(',', '.')
  const n = Number(text)
  return /^\d+(\.\d{1,3})?$/.test(text) && Number.isFinite(n) && (zero ? n >= 0 : n > 0) && n <= max ? n : null
}
export function DrivingCalculator({ prices }: { prices: PriceContext | null }) {
  const [amount, setAmount] = useState('40')
  const [consumption, setConsumption] = useState('6,5')
  const [remaining, setRemaining] = useState('')
  const [distance, setDistance] = useState('')
  const [manualPrice, setManualPrice] = useState('')
  const [roundTrip, setRoundTrip] = useState(false)
  const [source, setSource] = useState('manual')
  const volume = parseTankVolume(amount)
  const rate = decimal(consumption, 100)
  const rest = decimal(remaining, 200, true)
  const km = decimal(distance, 10000, true)
  const price = source === 'search' ? prices?.min ?? null : decimal(manualPrice, 10)
  const max = source === 'search' ? prices?.max ?? null : price
  const totalKm = km === null ? null : km * (roundTrip ? 2 : 1)
  const needed = rate !== null && totalKm !== null ? rate * totalKm / 100 : null
  const range = (litres: number | null) => rate !== null && litres !== null ? `ca. ${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(litres / rate * 100)} km` : '—'
  return <section id="calculator" className="driving-calculator" aria-label="Tankkosten und Reichweite">
    <div className="secondary-panel calculator-price">
      <div><p className="section-kicker">FÜR BEIDE RECHNER · PREISGRUNDLAGE</p><h2>Mit welchem Preis möchtest du rechnen?</h2><p>Trage deinen Literpreis ein oder übernimm den Vergleich aus deiner Tankstellensuche.</p></div>
      <div className="calculator-price-fields"><label>Preisquelle<select value={source} onChange={e => setSource(e.target.value)}><option value="manual">Eigenen Literpreis eingeben</option><option value="search">Preise aus der Tankstellensuche</option></select></label>
      {source === 'manual' ? <label>Preis pro Liter (€/l)<input inputMode="decimal" placeholder="z. B. 2,019" value={manualPrice} onChange={e => setManualPrice(e.target.value)} aria-invalid={price === null} /><span className="field-help">Mehr als 0 bis 10 €/l · bis zu drei Nachkommastellen.</span></label> : <p>{prices ? <>{prices.demo ? 'Fiktive Beispielpreise' : 'Letzter Suchabruf'} · {prices.fuel}<br />{new Date(prices.observedAt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}<br />Verfügbare Preise geöffneter Tankstellen.</> : <>Noch keine Preise vorhanden. <a href="#search-panel">Tankstellen suchen</a> oder eigenen Preis eingeben.</>}</p>}</div>
    </div>
    <div className="secondary-panel calculator-vehicle"><label>Durchschnittsverbrauch (l/100 km)<input inputMode="decimal" value={consumption} onChange={e => setConsumption(e.target.value)} aria-invalid={rate === null} /><span className="field-help">6,5 ist ein Beispielwert. Trage deinen eigenen Verbrauch ein, etwa aus dem Bordcomputer. Mehr als 0 bis 100 l/100 km.</span></label></div>
    <section className="secondary-panel" aria-labelledby="range-title"><p className="section-kicker">01 · TANKEN</p><h2 id="range-title">Tankkosten & Reichweite</h2><p>Wie viel möchtest du tanken und wie weit reicht diese Menge?</p>
      <TankCalculator value={amount} onChange={setAmount} minimumPrice={price} maximumPrice={max} compare={source === 'search'} />
      <div className="optional-rest"><label>Aktuell noch im Tank (Liter, optional)<input inputMode="decimal" placeholder="Falls bekannt, z. B. 10" value={remaining} onChange={e => setRemaining(e.target.value)} aria-invalid={remaining.trim() !== '' && rest === null} /><span className="field-help">Leer lassen, wenn unbekannt. 0 bis 200 Liter, vor dem Nachtanken.</span></label></div>
      <div className="range-results" aria-live="polite">
        
        <article className="range-result featured"><span>Durch die Tankmenge zusätzlich</span><strong>{range(volume === null ? null : volume / 10)}</strong><p>{volume === null ? 'Tankmenge oben prüfen' : `${litreFormat.format(volume / 10)} Liter nachtanken`}</p></article>
        {rest !== null && <><article className="range-result"><span>Mit dem aktuellen Tankinhalt</span><strong>{range(rest)}</strong><p>Geschätzte Restreichweite</p></article>
        <article className="range-result"><span>Nach dem Nachtanken insgesamt</span><strong>{range(rest !== null && volume !== null ? rest + volume / 10 : null)}</strong><p>Aktueller Inhalt plus Tankmenge; Tankkapazität beachten.</p></article></>}
      </div>
      {remaining.trim() !== '' && rest === null && <p className="error" role="status">Bitte gib für den Tankinhalt 0 bis 200 Liter ein oder lasse das Feld leer.</p>}
    </section>
    <section className="secondary-panel" aria-labelledby="trip-title"><p className="section-kicker">02 · UNTERWEGS</p><h2 id="trip-title">Fahrtkosten</h2><p>Berechne deine Fahrt mit dem Verbrauch und Literpreis von oben. Tankmenge und Restliter werden dafür nicht benötigt.</p>
      <div className="driving-inputs trip-inputs"><label>Entfernung für die Hinfahrt (km)<input inputMode="decimal" placeholder="z. B. 200" value={distance} onChange={e => setDistance(e.target.value)} aria-invalid={distance.trim() !== '' && km === null} /><span className="field-help">0 bis 10.000 km für eine Richtung.</span></label>
      <label>Fahrt auswählen<select value={roundTrip ? 'return' : 'oneway'} onChange={e => setRoundTrip(e.target.value === 'return')}><option value="oneway">Nur Hinfahrt</option><option value="return">Hin und zurück</option></select><span className="field-help">Hin und zurück verdoppelt die eingegebene Strecke.</span></label></div>
      <div className="trip-summary"><div><h3>Deine geplante Fahrt</h3><p>{totalKm !== null ? `${litreFormat.format(totalKm)} km Gesamtstrecke` : 'Trage die Entfernung deiner Fahrt ein.'}</p></div><dl>
        <div><dt>Benötigter Kraftstoff</dt><dd>{needed !== null ? `${litreFormat.format(needed)} Liter` : '—'}</dd></div>
        <div><dt>Geschätzte Fahrtkosten</dt><dd>{needed !== null && price !== null ? euroFormat.format(needed * price) : '—'}</dd></div>
        <div><dt>Kosten pro 100 km</dt><dd>{rate !== null && price !== null ? euroFormat.format(rate * price) : '—'}</dd></div>
      </dl></div>
      {(rate === null || (distance.trim() !== '' && km === null)) && <p className="error" role="status">Bitte prüfe die markierten Eingaben und ihre Grenzen.</p>}
      {price === null && <p className="last-checked">Für Euro-Beträge oben einen gültigen Literpreis wählen. Reichweite und Kraftstoffbedarf werden unabhängig davon berechnet.</p>}
      <p className="calculation-note">Rechnerische Schätzung ohne Sicherheitsreserve. Tempo, Fahrweise, Wetter und Verkehr verändern den tatsächlichen Verbrauch. Bei Suchpreisen gelten die Fahrtkosten für den günstigsten verfügbaren Literpreis. Anfahrt und Umwege sind nicht enthalten.</p>
      <details><summary>So wird gerechnet</summary><p>Reichweite = Liter ÷ Verbrauch × 100. Kraftstoffbedarf = Strecke × Verbrauch ÷ 100. Kosten = Kraftstoffbedarf × Literpreis.</p></details>
    </section>
  </section>
}
