import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Tags, Trash2, X } from 'lucide-react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeading from '../components/PageHeading.jsx';
import Toast from '../components/Toast.jsx';
import api, { getErrorMessage } from '../services/api.js';

const emptyDraft = { name: '', type: 'EXPENSE' };

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/categories${filter === 'ALL' ? '' : `?type=${filter}`}`);
      setCategories(data.categories);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft);
    setFormOpen(true);
  }

  function startEdit(category) {
    setEditing(category);
    setDraft({ name: category.name, type: category.type });
    setFormOpen(true);
  }

  async function saveCategory(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) await api.put(`/categories/${editing.categoryId}`, draft);
      else await api.post('/categories', draft);
      setFormOpen(false);
      setToast({ message: `Category ${editing ? 'updated' : 'created'} successfully.`, type: 'success' });
      await loadCategories();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete “${category.name}”? Categories used in transactions or budgets cannot be deleted.`)) return;
    try {
      await api.delete(`/categories/${category.categoryId}`);
      setToast({ message: 'Category deleted.', type: 'success' });
      await loadCategories();
    } catch (requestError) {
      setToast({ message: getErrorMessage(requestError), type: 'error' });
    }
  }

  return (
    <>
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeading
        title="Categories"
        description="Organize income and expenses with categories that make sense to you."
        action={<button className="primary-button" onClick={startCreate}><Plus size={17} /> Add category</button>}
      />
      {formOpen && (
        <section className="card mb-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-ink">{editing ? 'Edit category' : 'New category'}</h2>
            <button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close form"><X size={18} /></button>
          </div>
          <form onSubmit={saveCategory} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label><span className="input-label">Category name</span><input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} maxLength={80} required autoFocus /></label>
            <label><span className="input-label">Category type</span><select className="select" value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}><option value="INCOME">Income</option><option value="EXPENSE">Expense</option></select></label>
            <div className="flex gap-2"><button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add category'}</button></div>
          </form>
        </section>
      )}
      <section className="card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold text-ink">Your categories</h2><p className="mt-1 text-xs text-muted">{categories.length} categories</p></div>
          <select className="select w-auto min-w-36" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter category type">
            <option value="ALL">All categories</option><option value="INCOME">Income only</option><option value="EXPENSE">Expense only</option>
          </select>
        </div>
        {error && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</div>}
        {loading ? <LoadingState label="Loading categories…" /> : categories.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Category</th><th>Type</th><th>Created</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{categories.map((category) => (
                <tr key={category.categoryId}>
                  <td><div className="flex items-center gap-2.5"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${category.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}><Tags size={16} /></span><span className="font-medium text-ink">{category.name}</span></div></td>
                  <td><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${category.type === 'INCOME' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>{category.type === 'INCOME' ? 'Income' : 'Expense'}</span></td>
                  <td>{category.createdAt ? new Date(category.createdAt).toLocaleDateString() : '—'}</td>
                  <td><div className="flex justify-end gap-1"><button className="icon-button" onClick={() => startEdit(category)} aria-label={`Edit ${category.name}`}><Pencil size={16} /></button><button className="icon-button hover:!bg-red-50 hover:!text-red-600" onClick={() => deleteCategory(category)} aria-label={`Delete ${category.name}`}><Trash2 size={16} /></button></div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="py-14 text-center"><p className="font-medium text-ink">No categories yet</p><p className="mt-1 text-sm text-muted">Create a category to organize your transactions.</p></div>}
      </section>
    </>
  );
}
