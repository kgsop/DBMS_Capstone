import { useState } from 'react';
import { Check, CircleUserRound, Save, ShieldCheck } from 'lucide-react';
import PageHeading from '../components/PageHeading.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';

const currencies = [
  ['INR', 'INR — Indian Rupee'], ['USD', 'USD — US Dollar'], ['EUR', 'EUR — Euro'],
  ['GBP', 'GBP — British Pound'], ['CAD', 'CAD — Canadian Dollar'], ['AUD', 'AUD — Australian Dollar'],
];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [draft, setDraft] = useState({ fullName: user?.fullName || '', currencyCode: user?.currencyCode || 'INR' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/auth/me', draft);
      updateUser(data.user);
      setToast({ message: 'Your profile has been updated.', type: 'success' });
    } catch (error) {
      setToast({ message: getErrorMessage(error), type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
      <PageHeading title="Profile & settings" description="Manage your personal details and finance preferences." />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card">
          <div className="mb-6 flex items-center gap-3">
            <div className="icon-tile icon-blue"><CircleUserRound size={20} /></div>
            <div><h2 className="font-semibold text-ink">Personal information</h2><p className="mt-1 text-xs text-muted">Update your name and preferred currency.</p></div>
          </div>
          <form onSubmit={saveProfile} className="max-w-xl space-y-4">
            <label className="block"><span className="input-label">Full name</span><input className="input" value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} maxLength={100} required /></label>
            <label className="block"><span className="input-label">Email address</span><input className="input bg-slate-50 text-slate-500" value={user?.email || ''} readOnly /><span className="mt-1 block text-xs text-muted">Email changes are not currently available.</span></label>
            <label className="block"><span className="input-label">Display currency</span><select className="select" value={draft.currencyCode} onChange={(event) => setDraft({ ...draft, currencyCode: event.target.value })}>{currencies.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <button type="submit" className="primary-button" disabled={saving}><Save size={16} />{saving ? 'Saving…' : 'Save changes'}</button>
          </form>
        </section>
        <section className="card">
          <div className="mb-5 flex items-center gap-3">
            <div className="icon-tile icon-green"><ShieldCheck size={20} /></div>
            <div><h2 className="font-semibold text-ink">Account security</h2><p className="mt-1 text-xs text-muted">Your account is protected.</p></div>
          </div>
          <div className="space-y-4">
            {['Password is securely hashed', 'Session uses an HttpOnly cookie', 'Your financial records are private'].map((item) => <p key={item} className="flex items-center gap-2.5 text-sm text-slate-600"><Check size={17} className="text-emerald-600" />{item}</p>)}
          </div>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-5 text-muted">Your login session stays on this device for up to seven days. Sign out from the sidebar to end your session.</p>
        </section>
      </div>
    </>
  );
}
