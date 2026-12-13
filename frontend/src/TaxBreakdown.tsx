import './AnnualCalculator.css'
import type { AnnualResult, FuelId } from './AnnualCalculator'

// Beispiel: ein Liter Super E10 für 2,00 € (Cent pro Liter, Stand 2026, gerundet)
const PRICE = 200
const ENERGY_TAX = 65.45
const CO2 = 15.7
const VAT = PRICE / 1.19 * 0.19
const REST = PRICE - ENERGY_TAX - CO2 - VAT
const parts = [
  { label: 'Energiesteuer', note: 'feste Steuer pro Liter', cents: ENERGY_TAX, background: '#347568', color: '#ffffff' },
  { label: 'CO₂-Preis', note: 'nationaler Emissionshandel (ca.)', cents: CO2, background: '#7fb0a3', color: '#ffffff' },
  { label: 'Mehrwertsteuer', note: '19 % auf den ganzen Preis', cents: VAT, background: '#b9d6cd', color: '#1c2d38' },
  { label: 'Einkauf, Transport, Vertrieb und Marge', note: 'Rohöl, Raffinerie, Tankstelle, Gewinn', cents: REST, background: '#e6efec', color: '#1c2d38' },
]
// Für den persönlichen Satz: Energiesteuer und CO₂-Preis in Cent pro Liter
const rates: Partial<Record<FuelId, { energy: number; co2: number }>> = {
  e10: { energy: 65.45, co2: 15.7 },
  diesel: { energy: 47.04, co2: 17.0 },
}
const percent = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const twoDigits = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const taxShare = (ENERGY_TAX + CO2 + VAT) / PRICE

export function TaxBreakdown({ annual }: { annual: AnnualResult | null }) {
  const rate = annual ? rates[annual.fuel] : undefined
  const priceCents = annual && annual.quantity > 0 ? annual.total / annual.quantity * 100 : null
  const personal = annual && rate && priceCents !== null
    ? Math.min(1, (rate.energy + rate.co2 + priceCents / 1.19 * 0.19) / priceCents)
    : null
  const description = parts.map(part => `${part.label} ${percent.format(part.cents / PRICE * 100)} Prozent`).join(', ')

  return <section id="taxes" className="annual-calculator" aria-label="Steuern und Abgaben">
    <section className="secondary-panel" aria-labelledby="tax-title">
      <p className="section-kicker">01 · PREISZUSAMMENSETZUNG</p>
      <h2 id="tax-title">Wohin geht dein Geld an der Zapfsäule?</h2>
      <p>Beispiel: ein Liter Super E10 für 2,00 €.</p>
      <div className="tax-sum"><strong>{percent.format(taxShare * 100)} %</strong><span>des Preises sind Steuern und Abgaben</span></div>
      <div className="tax-bar" role="img" aria-label={`Aufteilung von 2 Euro pro Liter Super E10: ${description}`}>
        {parts.map(part => <div key={part.label} style={{ width: `${part.cents / PRICE * 100}%`, background: part.background, color: part.color }}>{percent.format(part.cents / PRICE * 100)} %</div>)}
      </div>
      <ul className="tax-legend">
        {parts.map(part => <li key={part.label}><i style={{ background: part.background }} /><span>{part.label}<small>{part.note}</small></span><b>{cents.format(part.cents)} ct</b></li>)}
      </ul>
      {annual && personal !== null && priceCents !== null && <p className="tax-personal" role="status">
        Bei deinem Durchschnittspreis von {twoDigits.format(priceCents / 100)} € pro Liter gehen etwa {percent.format(personal * 100)} % an den Staat. Von deinen {euro.format(annual.total)} Jahreskosten sind das rund {euro.format(annual.total * personal)} Steuern und Abgaben.
      </p>}
      <p className="calculation-note">Werte für 2026, gerundet. Der CO₂-Preis schwankt mit dem Preiskorridor. Der Gewinn der Mineralölwirtschaft wird in den Quellen nicht einzeln ausgewiesen und steckt im letzten Anteil. Quellen: ADAC, Stuttgarter Zeitung, auto motor und sport. Bei Diesel ist die Energiesteuer mit 47,04 ct pro Liter niedriger, der Steueranteil liegt dort bei etwa 47 %.</p>
    </section>
  </section>
}
