import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function AuthPage() {
  const isRegister = useLocation().pathname === '/register';
  const { signIn, signUp, user, loading } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ fullName: '', email: '', password: '', currencyCode: 'INR' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await signUp(values);
      else await signIn({ email: values.email, password: values.password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (!loading && user) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_0.85fr]">
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[410px]">
          <Link to="/login" className="mb-12 inline-flex items-center gap-2.5 font-bold tracking-tight text-ink">
            <span className="brand-mark">L</span><span className="text-lg">ledgerly</span>
          </Link>
          <p className="mb-2 text-sm font-semibold text-brand">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {isRegister ? 'Build better money habits.' : 'Good to see you again.'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {isRegister ? 'Create your account and take control of your finances.' : 'Sign in to see where your money is going.'}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {isRegister && (
              <label className="block">
                <span className="input-label">Full name</span>
                <input className="input" name="fullName" autoComplete="name" value={values.fullName} onChange={update} required maxLength={100} />
              </label>
            )}
            <label className="block">
              <span className="input-label">Email address</span>
              <input className="input" type="email" name="email" autoComplete="email" value={values.email} onChange={update} required maxLength={150} />
            </label>
            {isRegister && (
              <label className="block">
                <span className="input-label">Preferred currency</span>
                <select className="select" name="currencyCode" value={values.currencyCode} onChange={update}>
                  <option value="INR">INR — Indian Rupee</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="CAD">CAD — Canadian Dollar</option>
                  <option value="AUD">AUD — Australian Dollar</option>
                </select>
              </label>
            )}
            <label className="block">
              <span className="input-label">Password</span>
              <span className="relative block">
                <input
                  className="input pr-11"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={values.password}
                  onChange={update}
                  required
                  minLength={isRegister ? 10 : 1}
                  maxLength={72}
                />
                <button type="button" className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              {isRegister && <span className="mt-1.5 block text-xs text-muted">Use at least 10 characters.</span>}
            </label>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" className="primary-button mt-2 w-full" disabled={busy}>
              {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {isRegister ? 'Already have an account?' : 'New to Ledgerly?'}{' '}
            <Link className="font-semibold text-brand hover:underline" to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={15} /> Your data is private and encrypted in transit.
          </div>
        </div>
      </section>
      <section className="relative hidden overflow-hidden bg-[#172a58] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-[440px] w-[440px] rounded-full border border-white/10" />
        <div className="absolute -right-10 -top-10 h-[280px] w-[280px] rounded-full border border-white/10" />
        <div className="relative mt-14 max-w-lg">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
            <Sparkles size={14} /> A clearer view of your finances
          </div>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">Small steps today.<br />More confidence tomorrow.</h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/75">
            Bring income, spending, budgets and savings together in one calm, clear space.
          </p>
        </div>
        <div className="relative rounded-2xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur">
          <p className="text-sm leading-6 text-blue-50">“A good plan turns money decisions into intentional choices.”</p>
          <p className="mt-3 text-xs font-medium text-blue-200/70">Your personal finance companion</p>
        </div>
      </section>
    </div>
  );
}
