import { useEffect, useState } from 'react';
import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, CircleDollarSign, PiggyBank, Wallet } from 'lucide-react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeading from '../components/PageHeading.jsx';
import StatCard from '../components/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { formatDate, formatMoney, formatMonth } from '../utils/format.js';

const chartColors = ['#4169e1', '#24a47a', '#f0a43b', '#a079e2', '#e36c64', '#3fa6b6', '#e179ac'];
const monthLabel = (value) => formatMonth(`${value}-01`).replace(/ \d{4}$/, '');

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard')
      .then(({ data }) => setDashboard(data))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Preparing your dashboard…" />;
  if (error) return <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-700" role="alert">{error}</div>;
  if (!dashboard) return null;

  const currency = user?.currencyCode;
  const utilization = dashboard.budgetUtilization;
  return (
    <>
      <PageHeading
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${user?.fullName?.split(' ')[0] || 'there'}`}
        description={`Here's your financial overview for ${formatMonth(`${dashboard.period}-01`)}.`}
        action={<span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600"><CalendarDays size={15} /> This month</span>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total income" value={formatMoney(dashboard.income, currency)} note="This month" icon={ArrowDownLeft} tone="green" />
        <StatCard label="Total expenses" value={formatMoney(dashboard.expenses, currency)} note="This month" icon={ArrowUpRight} tone="red" />
        <StatCard label="Current savings" value={formatMoney(dashboard.savings, currency)} note="Income minus expenses" icon={PiggyBank} tone="purple" />
        <StatCard label="Monthly budget" value={dashboard.monthlyBudget === null ? 'Not set' : formatMoney(dashboard.monthlyBudget, currency)} note={dashboard.monthlyBudget === null ? 'Set a monthly spending plan' : 'Total spending limit'} icon={Wallet} tone="blue" />
        <StatCard label="Remaining budget" value={dashboard.remainingBudget === null ? '—' : formatMoney(dashboard.remainingBudget, currency)} note={dashboard.remainingBudget === null ? 'Create a budget to track' : 'Limit less spending'} icon={CircleDollarSign} tone="amber" />
      </div>

      {dashboard.monthlyBudget !== null && utilization >= 80 && (
        <div className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${utilization >= 100 ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`} role="status">
          <CircleDollarSign className="mt-0.5 shrink-0" size={18} />
          <p>{utilization >= 100 ? 'You have exceeded this month’s spending budget.' : 'You’re approaching this month’s spending budget.'} You’ve used {utilization.toFixed(0)}% of your limit.</p>
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="card">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="font-semibold text-ink">Income vs. expenses</h2><p className="mt-1 text-xs text-muted">Your last six months</p></div>
            <span className="rounded-md bg-slate-50 px-2.5 py-1 text-xs text-slate-500">Monthly</span>
          </div>
          <div className="h-[270px]">
            {dashboard.monthlyTrend.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard.monthlyTrend} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4169e1" stopOpacity={0.17} /><stop offset="95%" stopColor="#4169e1" stopOpacity={0} /></linearGradient>
                    <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#24a47a" stopOpacity={0.15} /><stop offset="95%" stopColor="#24a47a" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke="#eef1f5" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="month" tickFormatter={monthLabel} axisLine={false} tickLine={false} tick={{ fill: '#98a2b3', fontSize: 11 }} dy={9} />
                  <YAxis tickFormatter={(value) => new Intl.NumberFormat('en', { notation: 'compact' }).format(value)} axisLine={false} tickLine={false} tick={{ fill: '#98a2b3', fontSize: 11 }} width={42} />
                  <Tooltip formatter={(value) => formatMoney(value, currency)} labelFormatter={(value) => formatMonth(`${value}-01`)} contentStyle={{ borderRadius: 10, border: '1px solid #e8ebf1', fontSize: 12 }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#4169e1" strokeWidth={2.2} fill="url(#incomeFill)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#24a47a" strokeWidth={2.2} fill="url(#expenseFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="flex h-full items-center justify-center text-sm text-muted">Add transactions to see your monthly trend.</p>}
          </div>
        </section>

        <section className="card">
          <div className="mb-4">
            <h2 className="font-semibold text-ink">Spending by category</h2>
            <p className="mt-1 text-xs text-muted">Expense breakdown this month</p>
          </div>
          {dashboard.categorySpend.length ? (
            <div className="h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dashboard.categorySpend} dataKey="amount" nameKey="categoryName" innerRadius={62} outerRadius={94} paddingAngle={3} stroke="none">
                    {dashboard.categorySpend.map((entry, index) => <Cell key={entry.categoryId} fill={chartColors[index % chartColors.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(value, currency)} contentStyle={{ borderRadius: 10, border: '1px solid #e8ebf1', fontSize: 12 }} />
                  <Legend verticalAlign="bottom" height={42} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="flex h-[270px] items-center justify-center text-center text-sm text-muted">No expenses recorded this month.</div>}
        </section>
      </div>

      <section className="card mt-5">
        <div className="mb-3 flex items-center justify-between">
          <div><h2 className="font-semibold text-ink">Recent transactions</h2><p className="mt-1 text-xs text-muted">Your latest income and expenses</p></div>
        </div>
        {dashboard.recentTransactions.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th className="text-right">Amount</th></tr></thead>
              <tbody>
                {dashboard.recentTransactions.map((transaction, index) => (
                  <tr key={`${transaction.type}-${transaction.id}-${index}`}>
                    <td><div className="flex items-center gap-2.5"><span className={`flex h-8 w-8 items-center justify-center rounded-full ${transaction.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{transaction.type === 'INCOME' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span><div><p className="font-medium text-ink">{transaction.description || transaction.categoryName}</p><p className="mt-0.5 text-[11px] text-muted">{transaction.type === 'INCOME' ? 'Income' : 'Expense'}</p></div></div></td>
                    <td>{transaction.categoryName}</td>
                    <td>{formatDate(transaction.date)}</td>
                    <td className={`text-right font-semibold ${transaction.type === 'INCOME' ? 'text-emerald-700' : 'text-ink'}`}>{transaction.type === 'INCOME' ? '+' : '−'}{formatMoney(transaction.amount, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="py-12 text-center"><p className="font-medium text-ink">No transactions yet</p><p className="mt-1 text-sm text-muted">Add your first income or expense to see it here.</p></div>}
      </section>
    </>
  );
}
