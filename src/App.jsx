import { useMemo, useState } from 'react'
import {
  ADMIN_FEE,
  FINANCE_TERMS,
  KTT_TABLES,
  MSUB_TERM,
  calculateFinance,
  calculateLease,
  getFinanceFee,
} from './lib/lease'

const currency = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function InputField({ label, value, onChange, min = 0, step = 1, suffix, type = 'number' }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-300">{label}</span>
      <div className="flex items-center rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 focus-within:border-cyan-400">
        <input
          type={type}
          min={min}
          step={step}
          value={value}
          onChange={onChange}
          className="w-full bg-transparent text-lg text-white outline-none"
        />
        {suffix ? <span className="ml-2 text-sm text-slate-400">{suffix}</span> : null}
      </div>
    </label>
  )
}

function MetricCard({ title, value, accent = 'text-white' }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <p className="text-sm text-slate-400">{title}</p>
      <p className={`mt-2 text-xl font-semibold ${accent}`}>{value}</p>
    </div>
  )
}

const KTT_SECTIONS = [
  {
    title: 'Laptops',
    columns: [
      { key: 'pc', label: 'PC Laptops' },
      { key: 'mac', label: 'Apple MacBook' },
    ],
  },
  {
    title: 'Desktops',
    columns: [
      { key: 'desktop-pc', label: 'PC Desktops' },
      { key: 'desktop-apple', label: 'Apple Desktops' },
    ],
  },
  {
    title: 'Tablets',
    columns: [
      { key: 'tablet-surface', label: 'Microsoft Surface' },
      { key: 'tablet-samsung', label: 'Samsung Galaxy' },
      { key: 'tablet-ipad', label: 'Apple iPad' },
    ],
  },
  {
    title: 'Mobile',
    columns: [
      { key: 'mobile-apple', label: 'Apple' },
      { key: 'mobile-samsung', label: 'Samsung' },
      { key: 'mobile-google', label: 'Google' },
    ],
  },
  {
    title: 'Smart Watch',
    columns: [
      { key: 'watch-apple', label: 'Apple' },
      { key: 'watch-samsung', label: 'Samsung' },
    ],
  },
  {
    title: 'Gaming Consoles',
    columns: [
      { key: 'console-microsoft', label: 'Microsoft' },
      { key: 'console-sony', label: 'Sony' },
      { key: 'console-nintendo', label: 'Nintendo' },
    ],
  },
]

function formatBand(minimum, nextMinimum) {
  const low = minimum.toLocaleString('en-CA')
  if (nextMinimum === undefined) return `$${low}+`
  return `$${low} - ${(nextMinimum - 0.01).toLocaleString('en-CA', { minimumFractionDigits: 2 })}`
}

function KttTable({ title, columns }) {
  // All columns in a section share the same price bands; read them from the first.
  const minimums = KTT_TABLES[columns[0].key].map(([minimum]) => minimum).reverse()

  return (
    <div className="mt-5">
      <h4 className="text-sm font-semibold uppercase tracking-wider text-cyan-300">{title}</h4>
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr className="text-left text-slate-300">
            <th className="pb-2 pr-6">Price Band</th>
            {columns.map((column) => (
              <th key={column.key} className="pb-2 pr-6">
                {column.label} KTT
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-200">
          {minimums.map((minimum, index) => (
            <tr key={minimum}>
              <td className="py-2 pr-6">{formatBand(minimum, minimums[index + 1])}</td>
              {columns.map((column) => (
                <td key={column.key} className="py-2 pr-6">
                  ${KTT_TABLES[column.key].find(([m]) => m === minimum)[1]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function KttInfo({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-lg bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close KTT info"
          className="absolute right-3 top-3 rounded-md bg-slate-800/40 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
        >
          Close
        </button>

        <h3 className="text-lg font-semibold">Important KTT Amount Details</h3>
        <p className="mt-2 text-sm text-slate-400">
          KTT is applied based on the price band and device type. Devices below the lowest band are not eligible.
          MSUB admin fee is $169.99 ($0 for members).
        </p>
        <p className="mt-2 text-sm text-amber-300">
          Use the system price: a discretionary discount or market reaction by an associate does not move the KTT
          into a lower price band.
        </p>

        <div className="overflow-x-auto">
          {KTT_SECTIONS.map((section) => (
            <KttTable key={section.title} {...section} />
          ))}
        </div>
      </div>
    </div>
  )
}

function MsubCalculator() {
  const [form, setForm] = useState({
    laptopPrice: 1299,
    deviceType: 'pc',
    adminFee: ADMIN_FEE,
    isMember: false,
    protectionPlan: 'none',
    protectionCost: 0,
  })

  const handleChange = (key) => (event) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }))
  }

  const handlePlanChange = (event) => {
    const nextPlan = event.target.value
    setForm((previous) => ({
      ...previous,
      protectionPlan: nextPlan,
      protectionCost:
        nextPlan === 'none' ? 0 : nextPlan === 'bbpplus' ? 26 : previous.protectionCost || 15,
    }))
  }

  const lease = useMemo(
    () =>
      calculateLease({
        laptopPrice: Number(form.laptopPrice),
        deviceType: form.deviceType,
        termMonths: MSUB_TERM,
        adminFee: Number(form.adminFee),
        isMember: form.isMember,
        protectionPlan: form.protectionPlan,
        protectionCost: Number(form.protectionCost),
      }),
    [form],
  )

  return (
    <main className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="order-2 rounded-[2rem] border border-slate-800 bg-slate-900/70 p-8 shadow-xl shadow-black/20 backdrop-blur lg:order-none">
        <h2 className="text-2xl font-semibold">Lease breakdown</h2>
        <p className="mt-2 text-slate-400">
          The monthly lease is based on the device price minus the KTT, spread evenly across 36 months. The admin fee is the only extra cost, and the warranty is shown as a monthly equivalent when selected. The displayed monthly payment includes 5% tax.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <MetricCard title="Device price" value={currency.format(Number(form.laptopPrice) || 0)} />
          <MetricCard title="KTT amount" value={currency.format(lease.kttAmount)} />
          <MetricCard title="Price after KTT" value={currency.format(lease.financedAmount)} />
          <MetricCard title="Monthly lease" value={currency.format(lease.monthlyLease)} accent="text-cyan-300" />
          <MetricCard title="Admin fee monthly" value={currency.format(lease.adminFeeMonthly)} />
        </div>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/80 p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium uppercase tracking-[0.25em] text-slate-400">
              Monthly payment (includes 5% tax)
            </span>
            <span className="text-4xl font-semibold text-cyan-300">
              {currency.format(lease.monthlyPayment)}
            </span>
          </div>
          <div className="mt-6 space-y-3 text-sm text-slate-300">
            <div className="flex items-center justify-between">
              <span>Lease amount</span>
              <span>{currency.format(lease.monthlyLease)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Admin fee spread over 36 months</span>
              <span>{currency.format(lease.adminFeeMonthly)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>
                {form.protectionPlan === 'bbpplus'
                  ? 'BBP+ '
                  : 'Protection plan monthly equivalent'}
              </span>
              <span>{currency.format(lease.protectionMonthly)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Tax (5%)</span>
              <span>{currency.format(lease.taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-base font-semibold text-white">
              <span>
                {form.protectionPlan === 'bbpplus'
                  ? 'Total cost over 36 months (BBP+ first year only)'
                  : 'Total cost over 36 months'}
              </span>
              <span>{currency.format(lease.totalWithTax)}</span>
            </div>
            {lease.totalWithTax < Number(form.laptopPrice) * 1.05 ? (
              <div className="flex items-center justify-between text-sm text-emerald-300">
                <span>Savings vs. buying outright</span>
                <span>{currency.format(Number(form.laptopPrice) * 1.05 - lease.totalWithTax)}</span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="order-1 rounded-[2rem] border border-slate-800 bg-slate-900/70 p-8 shadow-xl shadow-black/20 backdrop-blur lg:order-none">
        <h2 className="text-2xl font-semibold">Adjust your terms</h2>
        <div className="mt-6 grid gap-4">
          <InputField
            label="Device price (system price)"
            value={form.laptopPrice}
            onChange={handleChange('laptopPrice')}
            min="0"
            step="100"
            suffix="CAD"
          />
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">Device type</span>
            <select
              value={form.deviceType}
              onChange={(e) => setForm((p) => ({ ...p, deviceType: e.target.value }))}
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none"
            >
              <optgroup label="Laptop">
                <option value="pc">PC Laptop</option>
                <option value="mac">Apple MacBook</option>
              </optgroup>
              <optgroup label="Desktop">
                <option value="desktop-pc">PC Desktop</option>
                <option value="desktop-apple">Apple Desktop</option>
              </optgroup>
              <optgroup label="Tablet">
                <option value="tablet-surface">Microsoft Surface</option>
                <option value="tablet-samsung">Samsung Galaxy Tab</option>
                <option value="tablet-ipad">Apple iPad</option>
              </optgroup>
              <optgroup label="Mobile">
                <option value="mobile-apple">Apple iPhone</option>
                <option value="mobile-samsung">Samsung phone</option>
                <option value="mobile-google">Google Pixel</option>
              </optgroup>
              <optgroup label="Smart Watch">
                <option value="watch-apple">Apple Watch</option>
                <option value="watch-samsung">Samsung watch</option>
              </optgroup>
              <optgroup label="Gaming Console">
                <option value="console-microsoft">Microsoft Xbox</option>
                <option value="console-sony">Sony PlayStation</option>
                <option value="console-nintendo">Nintendo Switch</option>
              </optgroup>
            </select>
          </label>
          {/* KTT percentage removed — KTT is determined from device type and price */}
          <InputField
            label="Admin fee"
            value={form.adminFee}
            onChange={handleChange('adminFee')}
            min="0"
            step="1"
            suffix="CAD"
          />

          <label className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isMember}
              onChange={(event) => setForm((previous) => ({ ...previous, isMember: event.target.checked }))}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-cyan-400"
            />
            Member? Waives the admin fee.
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">Protection plan</span>
            <select
              value={form.protectionPlan}
              onChange={handlePlanChange}
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none"
            >
              <option value="none">No protection</option>
              <option value="bbpplus">BBP+</option>
              <option value="bbppd">BBPPD</option>
            </select>
          </label>

          {form.protectionPlan !== 'none' ? (
            <InputField
              label={form.protectionPlan === 'bbppd' ? 'Full Protection cost' : 'Monthly protection cost'}
              value={form.protectionCost}
              onChange={handleChange('protectionCost')}
              min="0"
              step="1"
              suffix="CAD"
            />
          ) : null}
        </div>

        <p className="mt-6 text-sm leading-6 text-slate-400">
          BBP+ and BBPPD are shown as monthly equivalents for clarity. They are still billed as full-term coverage, but this view helps customers understand the monthly impact.
        </p>
      </section>
    </main>
  )
}

function FinanceCalculator() {
  const [form, setForm] = useState({
    price: 1299,
    termMonths: 12,
    adminFee: getFinanceFee(12),
    protectionPlan: 'none',
    protectionCost: 0,
  })

  const handleChange = (key) => (event) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }))
  }

  const feeKnown = form.adminFee !== null && form.adminFee !== ''

  const result = useMemo(
    () =>
      calculateFinance({
        price: Number(form.price),
        termMonths: Number(form.termMonths),
        adminFee: Number(form.adminFee) || 0,
        protectionPlan: form.protectionPlan,
        protectionCost: Number(form.protectionCost),
      }),
    [form],
  )

  return (
    <main className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="order-2 rounded-[2rem] border border-slate-800 bg-slate-900/70 p-8 shadow-xl shadow-black/20 backdrop-blur lg:order-none">
        <h2 className="text-2xl font-semibold">Finance breakdown</h2>
        <p className="mt-2 text-slate-400">
          Regular Fairstone financing: no KTT. The full price is spread evenly over the term and the admin fee is the
          only finance charge. The displayed monthly payment includes 5% tax.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <MetricCard title="Amount financed" value={currency.format(result.financedAmount)} />
          <MetricCard title="Term" value={`${result.termMonths} months`} />
          <MetricCard title="Monthly principal" value={currency.format(result.monthlyPrincipal)} accent="text-cyan-300" />
          <MetricCard title="Admin fee monthly" value={currency.format(result.adminFeeMonthly)} />
        </div>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/80 p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium uppercase tracking-[0.25em] text-slate-400">
              Monthly payment (includes 5% tax)
            </span>
            <span className="text-4xl font-semibold text-cyan-300">{currency.format(result.monthlyPayment)}</span>
          </div>
          <div className="mt-6 space-y-3 text-sm text-slate-300">
            <div className="flex items-center justify-between">
              <span>Principal</span>
              <span>{currency.format(result.monthlyPrincipal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Admin fee spread over {result.termMonths} months</span>
              <span>{currency.format(result.adminFeeMonthly)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Tax (5%)</span>
              <span>{currency.format(result.taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-base font-semibold text-white">
              <span>Total cost over {result.termMonths} months</span>
              <span>{currency.format(result.totalWithTax)}</span>
            </div>
          </div>
          {!feeKnown ? (
            <p className="mt-4 text-sm text-amber-300">Enter the admin fee for this term.</p>
          ) : null}
        </div>
      </section>

      <section className="order-1 rounded-[2rem] border border-slate-800 bg-slate-900/70 p-8 shadow-xl shadow-black/20 backdrop-blur lg:order-none">
        <h2 className="text-2xl font-semibold">Adjust your terms</h2>
        <div className="mt-6 grid gap-4">
          <InputField label="Purchase price" value={form.price} onChange={handleChange('price')} min="0" step="100" suffix="CAD" />
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">Term</span>
            <select
              aria-label="Term"
              value={form.termMonths}
              onChange={(e) =>
                setForm((p) => ({ ...p, termMonths: Number(e.target.value), adminFee: getFinanceFee(e.target.value) ?? '' }))
              }
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none"
            >
              {FINANCE_TERMS.map((months) => {
                const fee = getFinanceFee(months)
                return (
                  <option key={months} value={months}>
                    {months} months{fee !== null ? ` (${currency.format(fee)} admin fee)` : ''}
                  </option>
                )
              })}
            </select>
          </label>
          <InputField label="Admin fee" value={form.adminFee ?? ''} onChange={handleChange('adminFee')} min="0" step="1" suffix="CAD" />
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">Protection plan</span>
            <select
              value={form.protectionPlan}
              onChange={(e) =>
                setForm((p) => ({ ...p, protectionPlan: e.target.value, protectionCost: e.target.value === 'none' ? 0 : p.protectionCost || 15 }))
              }
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none"
            >
              <option value="none">No protection</option>
              <option value="bbppd">BBPPD (financed)</option>
            </select>
          </label>
          {form.protectionPlan !== 'none' ? (
            <InputField label="Full Protection cost" value={form.protectionCost} onChange={handleChange('protectionCost')} min="0" step="1" suffix="CAD" />
          ) : null}
        </div>
      </section>
    </main>
  )
}

const TABS = [
  { id: 'msub', label: 'MSUB' },
  { id: 'finance', label: 'Finance' },
]

function App() {
  const [tab, setTab] = useState('msub')
  const [showKttInfo, setShowKttInfo] = useState(false)

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_35%),linear-gradient(135deg,_#020617,_#111827)] text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10 lg:px-8 lg:py-16">
        <header className="rounded-[2rem] border border-cyan-400/20 bg-slate-900/70 p-8 shadow-2xl shadow-cyan-950/30 backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
                {tab === 'msub' ? 'Msub lease calculator' : 'Finance calculator'}
              </p>
              <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
                {tab === 'msub'
                  ? 'Break down the monthly Msub cost and the add-ons in one place.'
                  : 'Break down a regular Fairstone finance plan.'}
              </h1>
              <p className="mt-4 text-lg text-slate-300">
                {tab === 'msub'
                  ? 'Msub is a 36-month lease: the KTT is removed from the device price, the rest is spread over 36 months, and the admin fee is the only finance charge.'
                  : 'Regular financing runs 3, 6, 12 or 18 months. There is no KTT; the full price is spread over the term plus the admin fee.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div role="tablist" className="flex rounded-full border border-slate-700 bg-slate-950/60 p-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                      tab === t.id ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {tab === 'msub' ? (
                <button
                  aria-label="KTT info"
                  onClick={() => setShowKttInfo(true)}
                  className="rounded-full bg-slate-800/40 px-3 py-2 text-sm text-cyan-200"
                >
                  KTT info
                </button>
              ) : null}
            </div>
          </div>
        </header>

        {tab === 'msub' ? <MsubCalculator /> : <FinanceCalculator />}
      </div>
      {showKttInfo ? <KttInfo onClose={() => setShowKttInfo(false)} /> : null}
    </div>
  )
}

export default App
