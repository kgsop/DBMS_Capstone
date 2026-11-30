import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2, Wallet, X } from 'lucide-react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeading from '../components/PageHeading.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { formatMoney, formatMonth } from '../utils/format.js';

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function BudgetsPage() {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ month: currentMonth(), totalLimit: '', limits: {} });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [budgetResponse, categoryResponse] = await Promise.all([
        api.get('/budgets'),
        api.get('/categories?type=EXPENSE'),
      ]);
      setBudgets(budgetResponse.data.budgets);
      setCategories(categoryResponse.data.categories);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  function createBudget() {
    setEditing(null);
    setDraft({ month: currentMonth(), totalLimit: '', limits: {} });
    setFormOpen(true);
  }

  function editBudget(budget) {
    setEditing(budget);
    setDraft({
      month: String(budget.monthStart).slice(0, 7),
      totalLimit: String(budget.totalLimit),
      limits: Object.fromEntries(budget.categoryLimits.map((entry) => [entry.categoryId, String(entry.limit)])),
    });
    setFormOpen(true);
  }

  async function saveBudget(event) {
    event.preventDefault();
    setSaving(true);
    const body = {
      monthStart: `${draft.month}-01`,
      totalLimit: Number(draft.totalLimit),
      categoryLimits: Object.entries(draft.limits)
        .filter(([, limit]) => limit !== '' && Number(limit) > 0)
        .map(([categoryId, limit]) => ({ categoryId: Number(categoryId), limit: Number(limit) })),
    };
    try {
      if (editing) await api.put(`/budgets/${editing.budgetId}`, body);
      else await api.post('/budgets', body);
      setFormOpen(false);
      setToast({ message: `Monthly budget ${editing ? 'updated' : 'created'}.`, type: 'success' });
      await loadData();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function deleteBudget(budget) {
    if (!window.confirm(`Delete the ${formatMonth(budget.monthStart)} budget and its category limits?`)) return;
    try {
      await api.delete(`/budgets/${budget.budgetId}`);
      setToast({ message: 'Budget deleted.', type: 'success' });
      await loadData();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    }
  }

  return (
    <>
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeading
        title="Budgets"
        description="Set a monthly spending plan and keep an eye on how you’re tracking."
        action={<button className="primary-button" onClick={createBudget}><Plus size={17} /> Create budget</button>}
      />

      {formOpen && (
        <section className="card mb-5">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-semibold text-ink">{editing ? 'Edit monthly budget' : 'Create monthly budget'}</h2><p className="mt-1 text-xs text-muted">A budget can only be created once for each month.</p></div>
            <button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close form"><X size={19} /></button>
          </div>
          <form onSubmit={saveBudget} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="input-label">Budget month</span><input className="input" type="month" value={draft.month} onChange={(event) => setDraft({ ...draft, month: event.target.value })} required /></label>
              <label><span className="input-label">Total spending limit</span><input className="input" type="number" min="0.01" step="0.01" max="9999999999.99" value={draft.totalLimit} onChange={(event) => setDraft({ ...draft, totalLimit: event.target.value })} required /></label>
            </div>
            <div>
              <div className="mb-3"><h3 className="text-sm font-semibold text-ink">Category limits <span className="font-normal text-muted">· optional</span></h3><p className="mt-1 text-xs text-muted">Enter a limit for any expense category you want to track separately.</p></div>
              {categories.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <label key={category.categoryId} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{category.name}</span>
                    <input className="input !w-32" type="number" min="0.01" step="0.01" placeholder="No limit" aria-label={`${category.name} limit`} value={draft.limits[category.categoryId] || ''} onChange={(event) => setDraft({ ...draft, limits: { ...draft.limits, [category.categoryId]: event.target.value } })} />
                  </label>
                ))}
              </div> : <p className="rounded-lg bg-slate-50 p-3 text-sm text-muted">Add expense categories to set category-wise limits.</p>}
            </div>
            <div className="flex justify-end gap-2"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create budget'}</button></div>
          </form>
        </section>
      )}

      {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</div>}
      {loading ? <section className="card"><LoadingState label="Loading budgets…" /></section> : budgets.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {budgets.map((budget) => {
            const used = Number(budget.totalSpent);
            const limit = Number(budget.totalLimit);
            const percent = limit ? (used / limit) * 100 : 0;
            const alert = percent >= 80;
            return (
              <section className="card" key={budget.budgetId}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="icon-tile icon-blue"><Wallet size={19} /></div>
                    <div><h2 className="font-semibold text-ink">{formatMonth(budget.monthStart)}</h2><p className="mt-0.5 text-xs text-muted">Monthly spending plan</p></div>
                  </div>
                  <div className="flex gap-1"><button className="icon-button" onClick={() => editBudget(budget)} aria-label="Edit budget"><Pencil size={16} /></button><button className="icon-button hover:!bg-red-50 hover:!text-red-600" onClick={() => deleteBudget(budget)} aria-label="Delete budget"><Trash2 size={16} /></button></div>
                </div>
                <div className="mt-6 flex items-end justify-between gap-3">
                  <div><p className="text-xs text-muted">Spent so far</p><p className="mt-1 text-xl font-bold text-ink">{formatMoney(used, user?.currencyCode)}</p></div>
                  <p className="text-right text-sm text-muted">of <span className="font-semibold text-ink">{formatMoney(limit, user?.currencyCode)}</span></p>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all ${percent >= 100 ? 'bg-red-500' : percent >= 80 ? 'bg-amber-400' : 'bg-brand'}`} style={{ width: `${Math.min(percent, 100)}%` }} /></div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className={alert ? percent >= 100 ? 'font-medium text-red-600' : 'font-medium text-amber-700' : 'text-muted'}>
                    {alert && <AlertTriangle size={13} className="mr-1 inline" />}{percent.toFixed(0)}% used
                  </span>
                  <span className={used > limit ? 'font-semibold text-red-600' : 'text-muted'}>{formatMoney(limit - used, user?.currencyCode)} remaining</span>
                </div>
                {budget.categoryLimits.length > 0 && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Category limits</h3>
                    <div className="space-y-3">
                      {budget.categoryLimits.map((item) => {
                        const categoryPercent = Number(item.limit) ? (Number(item.spent) / Number(item.limit)) * 100 : 0;
                        return <div key={item.categoryId}>
                          <div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="font-medium text-slate-700">{item.categoryName}</span><span className={categoryPercent >= 100 ? 'text-red-600' : 'text-muted'}>{formatMoney(item.spent, user?.currencyCode)} / {formatMoney(item.limit, user?.currencyCode)}</span></div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${categoryPercent >= 100 ? 'bg-red-500' : categoryPercent >= 80 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(categoryPercent, 100)}%` }} /></div>
                        </div>;
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : <section className="card py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand"><Wallet size={21} /></div><p className="mt-3 font-medium text-ink">No budgets yet</p><p className="mt-1 text-sm text-muted">Create a budget to keep your monthly spending on track.</p><button className="primary-button mt-4" onClick={createBudget}><Plus size={16} /> Create your first budget</button></section>}
    </>
  );
}
