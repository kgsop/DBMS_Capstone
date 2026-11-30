import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeading from '../components/PageHeading.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { formatDate, formatMoney, todayString } from '../utils/format.js';

const blankForm = () => ({ categoryId: '', amount: '', date: todayString(), source: '', description: '', paymentMethod: 'UPI' });
const paymentMethods = [
  ['CASH', 'Cash'], ['UPI', 'UPI'], ['CARD', 'Card'],
  ['NET_BANKING', 'Net Banking'], ['OTHER', 'Other'],
];

export default function TransactionsPage({ type }) {
  const isIncome = type === 'income';
  const endpoint = isIncome ? 'income' : 'expenses';
  const title = isIncome ? 'Income' : 'Expenses';
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(blankForm);
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [activeFilters, setActiveFilters] = useState({ from: '', to: '' });
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeFilters.from) params.set('from', activeFilters.from);
      if (activeFilters.to) params.set('to', activeFilters.to);
      const suffix = params.toString() ? `?${params.toString()}` : '';
      const [transactionResponse, categoryResponse] = await Promise.all([
        api.get(`/${endpoint}${suffix}`),
        api.get(`/categories?type=${isIncome ? 'INCOME' : 'EXPENSE'}`),
      ]);
      setTransactions(transactionResponse.data.transactions);
      setCategories(categoryResponse.data.categories);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [activeFilters, endpoint, isIncome]);

  useEffect(() => { loadData(); }, [loadData]);

  function openCreate() {
    setEditing(null);
    setDraft({ ...blankForm(), categoryId: categories[0]?.categoryId?.toString() || '' });
    setFormOpen(true);
    setError('');
  }

  function openEdit(transaction) {
    setEditing(transaction);
    setDraft({
      categoryId: String(transaction.categoryId),
      amount: String(transaction.amount),
      date: String(transaction.date).slice(0, 10),
      source: transaction.source || '',
      description: transaction.description || '',
      paymentMethod: transaction.paymentMethod || 'UPI',
    });
    setFormOpen(true);
    setError('');
  }

  async function saveTransaction(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      categoryId: Number(draft.categoryId),
      amount: Number(draft.amount),
      date: draft.date,
      description: draft.description,
      ...(isIncome ? { source: draft.source } : { paymentMethod: draft.paymentMethod }),
    };
    try {
      if (editing) await api.put(`/${endpoint}/${editing.id}`, body);
      else await api.post(`/${endpoint}`, body);
      setFormOpen(false);
      setEditing(null);
      setToast({ message: `${title} ${editing ? 'updated' : 'added'} successfully.`, type: 'success' });
      await loadData();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function deleteTransaction(transaction) {
    if (!window.confirm(`Delete this ${isIncome ? 'income' : 'expense'} entry? This cannot be undone.`)) return;
    try {
      await api.delete(`/${endpoint}/${transaction.id}`);
      setToast({ message: `${title.slice(0, -1)} deleted.`, type: 'success' });
      await loadData();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    }
  }

  function applyFilters(event) {
    event.preventDefault();
    setActiveFilters(filters);
  }

  const amountTotal = transactions.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <>
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeading
        title={`${title} transactions`}
        description={`Track and manage all the ${isIncome ? 'money coming in' : 'money going out'} of your account.`}
        action={<button className="primary-button" onClick={openCreate}><Plus size={17} /> Add {isIncome ? 'income' : 'expense'}</button>}
      />

      {formOpen && (
        <section className="card mb-5">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-semibold text-ink">{editing ? 'Edit' : 'Add'} {isIncome ? 'income' : 'expense'}</h2><p className="mt-1 text-xs text-muted">Enter the details for this transaction.</p></div>
            <button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close form"><X size={19} /></button>
          </div>
          {!categories.length ? (
            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">Create an {isIncome ? 'income' : 'expense'} category before adding this transaction.</div>
          ) : (
            <form onSubmit={saveTransaction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className="input-label">Category</span>
                <select className="select" value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} required>
                  <option value="">Select category</option>
                  {categories.map((category) => <option key={category.categoryId} value={category.categoryId}>{category.name}</option>)}
                </select>
              </label>
              <label>
                <span className="input-label">Amount</span>
                <input className="input" type="number" min="0.01" max="9999999999.99" step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} required />
              </label>
              <label>
                <span className="input-label">{isIncome ? 'Income date' : 'Expense date'}</span>
                <input className="input" type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} required />
              </label>
              {isIncome ? (
                <label>
                  <span className="input-label">Source <span className="font-normal text-slate-400">· optional</span></span>
                  <input className="input" maxLength={150} placeholder="e.g. Monthly salary" value={draft.source} onChange={(event) => setDraft({ ...draft, source: event.target.value })} />
                </label>
              ) : (
                <label>
                  <span className="input-label">Payment method</span>
                  <select className="select" value={draft.paymentMethod} onChange={(event) => setDraft({ ...draft, paymentMethod: event.target.value })}>
                    {paymentMethods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              )}
              <label className="sm:col-span-2">
                <span className="input-label">Description <span className="font-normal text-slate-400">· optional</span></span>
                <input className="input" maxLength={5000} placeholder="Add a note" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
              </label>
              <div className="flex items-end justify-end gap-2 sm:col-span-2 lg:col-span-3">
                <button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add transaction'}</button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="card">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-semibold text-ink">All {title.toLowerCase()}</h2>
            <p className="mt-1 text-xs text-muted">{transactions.length} transaction{transactions.length === 1 ? '' : 's'} · {formatMoney(amountTotal, user?.currencyCode)} total shown</p>
          </div>
          <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2">
            <label><span className="input-label">From</span><input className="input" type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label>
            <label><span className="input-label">To</span><input className="input" type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label>
            <button className="secondary-button" type="submit"><Search size={15} /> Filter</button>
            {(activeFilters.from || activeFilters.to) && <button className="secondary-button" type="button" onClick={() => { setFilters({ from: '', to: '' }); setActiveFilters({ from: '', to: '' }); }}>Clear</button>}
          </form>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</div>}
        {loading ? <LoadingState label={`Loading ${title.toLowerCase()}…`} /> : transactions.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Category</th><th>Description / source</th><th>{isIncome ? 'Source' : 'Payment'}</th><th className="text-right">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="whitespace-nowrap">{formatDate(transaction.date)}</td>
                    <td><span className="rounded-md bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">{transaction.categoryName}</span></td>
                    <td className="max-w-56 truncate">{transaction.description || transaction.source || '—'}</td>
                    <td>{isIncome ? (transaction.source || '—') : (paymentMethods.find(([value]) => value === transaction.paymentMethod)?.[1] || transaction.paymentMethod)}</td>
                    <td className={`whitespace-nowrap text-right font-semibold ${isIncome ? 'text-emerald-700' : 'text-ink'}`}>{formatMoney(transaction.amount, user?.currencyCode)}</td>
                    <td><div className="flex justify-end gap-1">
                      <button className="icon-button" onClick={() => openEdit(transaction)} aria-label="Edit transaction"><Pencil size={16} /></button>
                      <button className="icon-button hover:!bg-red-50 hover:!text-red-600" onClick={() => deleteTransaction(transaction)} aria-label="Delete transaction"><Trash2 size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400"><Plus size={21} /></div><p className="mt-3 font-medium text-ink">No {title.toLowerCase()} found</p><p className="mt-1 text-sm text-muted">Add your first {isIncome ? 'income entry' : 'expense'} to get started.</p></div>}
      </section>
    </>
  );
}
