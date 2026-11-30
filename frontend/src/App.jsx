import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingState from './components/LoadingState.jsx';
import { useAuth } from './context/AuthContext.jsx';

const AppShell = lazy(() => import('./components/AppShell.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const BudgetsPage = lazy(() => import('./pages/BudgetsPage.jsx'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage.jsx'));

function Loadable({ children }) {
  return <Suspense fallback={<LoadingState />}>{children}</Suspense>;
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? children : <Navigate to="/login" replace />;
}

function Guest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Guest><Loadable><AuthPage /></Loadable></Guest>} />
      <Route path="/register" element={<Guest><Loadable><AuthPage /></Loadable></Guest>} />
      <Route path="/" element={<Protected><Loadable><AppShell /></Loadable></Protected>}>
        <Route index element={<Loadable><DashboardPage /></Loadable>} />
        <Route path="income" element={<Loadable><TransactionsPage type="income" /></Loadable>} />
        <Route path="expenses" element={<Loadable><TransactionsPage type="expenses" /></Loadable>} />
        <Route path="categories" element={<Loadable><CategoriesPage /></Loadable>} />
        <Route path="budgets" element={<Loadable><BudgetsPage /></Loadable>} />
        <Route path="reports" element={<Loadable><ReportsPage /></Loadable>} />
        <Route path="settings" element={<Loadable><SettingsPage /></Loadable>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
