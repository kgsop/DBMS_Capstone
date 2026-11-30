import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileBarChart2, Search } from 'lucide-react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { formatMoney, formatMonth, toCsv } from '../utils/format.js';

function monthDefaults() {
  const now = new Date();
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  return { from, to };
}

const colors = ['#4169e1', '#24a47a', '#f0a43b', '#a079e2', '#e36c64', '#3fa6b6', '#e179ac'];

export default function ReportsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(monthDefaults);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runReport(event) {
    event?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reports', { params: filters });
      setReport(data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    if (!report) return;
    const rows = [
      ['Personal finance report', `${report.dateRange.from} to ${report.dateRange.to}`],
      [],
      ['Summary'], ['Metric', 'Amount'],
      ['Income', report.totals.income], ['Expenses', report.totals.expenses], ['Savings', report.totals.savings],
      [],
      ['Monthly breakdown'], ['Month', 'Income', 'Expenses', 'Savings'],
      ...report.monthly.map((row) => [row.month, row.income, row.expenses, row.savings]),
      [],
      ['Category spending'], ['Category', 'Expenses'],
      ...report.categorySpending.map((row) => [row.categoryName, row.total]),
    ];
    const blob = new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finance-report-${report.dateRange.from}-to-${report.dateRange.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeading
        title="Reports & analytics"
        description="Understand your income, expenses and savings over any date range."
        action={<button className="secondary-button" onClick={exportCsv} disabled={!report}><Download size={16} /> Export CSV</button>}
      />
      <form onSubmit={runReport} className="card mb-5 flex flex-wrap items-end gap-3">
        <label><span className="input-label">Start date</span><input className="input" type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} required /></label>
        <label><span className="input-label">End date</span><input className="input" type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} required /></label>
        <button type="submit" className="primary-button" disabled={loading}><Search size={16} /> {loading ? 'Generating…' : 'Generate report'}</button>
      </form>

      {error && <div className="mb-5 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</div>}
      {loading ? <section className="card"><LoadingState label="Generating your report…" /></section> : report ? (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            {[['Income', report.totals.income, 'text-emerald-700'], ['Expenses', report.totals.expenses, 'text-rose-600'], ['Savings', report.totals.savings, report.totals.savings < 0 ? 'text-rose-600' : 'text-brand']].map(([label, amount, tone]) => (
              <div className="card" key={label}><p className="text-sm text-muted">{label}</p><p className={`mt-2 text-2xl font-bold ${tone}`}>{formatMoney(amount, user?.currencyCode)}</p><p className="mt-1 text-xs text-muted">{report.dateRange.from} — {report.dateRange.to}</p></div>
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <section className="card">
              <div className="mb-4"><h2 className="font-semibold text-ink">Monthly overview</h2><p className="mt-1 text-xs text-muted">Income, expenses and savings</p></div>
              {report.monthly.length ? <div className="h-[300px]"><ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.monthly} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef1f5" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="month" tickFormatter={(value) => formatMonth(`${value}-01`).replace(/ \d{4}$/, '')} axisLine={false} tickLine={false} tick={{ fill: '#98a2b3', fontSize: 11 }} dy={8} />
                  <YAxis tickFormatter={(value) => new Intl.NumberFormat('en', { notation: 'compact' }).format(value)} axisLine={false} tickLine={false} tick={{ fill: '#98a2b3', fontSize: 11 }} width={45} />
                  <Tooltip formatter={(value) => formatMoney(value, user?.currencyCode)} labelFormatter={(value) => formatMonth(`${value}-01`)} contentStyle={{ borderRadius: 10, border: '1px solid #e8ebf1', fontSize: 12 }} />
                  <Bar dataKey="income" name="Income" fill="#4169e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#24a47a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer></div> : <div className="flex h-[300px] items-center justify-center text-sm text-muted">No transactions in this date range.</div>}
            </section>
            <section className="card">
              <div className="mb-4"><h2 className="font-semibold text-ink">Category spending</h2><p className="mt-1 text-xs text-muted">Expense totals by category</p></div>
              {report.categorySpending.length ? <div className="h-[300px]"><ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={report.categorySpending} dataKey="total" nameKey="categoryName" innerRadius={56} outerRadius={92} paddingAngle={3} stroke="none">
                    {report.categorySpending.map((entry, index) => <Cell key={entry.categoryId} fill={colors[index % colors.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(value, user?.currencyCode)} contentStyle={{ borderRadius: 10, border: '1px solid #e8ebf1', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer></div> : <div className="flex h-[300px] items-center justify-center text-sm text-muted">No expense categories to show.</div>}
            </section>
          </div>
          <section className="card mt-5">
            <div className="mb-4 flex items-center gap-2"><FileBarChart2 size={18} className="text-brand" /><h2 className="font-semibold text-ink">Monthly income & expense report</h2></div>
            {report.monthly.length ? <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Month</th><th className="text-right">Income</th><th className="text-right">Expenses</th><th className="text-right">Savings</th></tr></thead>
              <tbody>{report.monthly.map((row) => <tr key={row.month}><td className="font-medium text-ink">{formatMonth(`${row.month}-01`)}</td><td className="text-right text-emerald-700">{formatMoney(row.income, user?.currencyCode)}</td><td className="text-right text-rose-600">{formatMoney(row.expenses, user?.currencyCode)}</td><td className={`text-right font-semibold ${row.savings < 0 ? 'text-rose-600' : 'text-ink'}`}>{formatMoney(row.savings, user?.currencyCode)}</td></tr>)}</tbody>
            </table></div> : <p className="py-8 text-center text-sm text-muted">No monthly data in this date range.</p>}
          </section>
        </>
      ) : <section className="card py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand"><FileBarChart2 size={21} /></div><p className="mt-3 font-medium text-ink">Choose a date range</p><p className="mt-1 text-sm text-muted">Generate a report to see your financial activity.</p></section>}
    </>
  );
}
