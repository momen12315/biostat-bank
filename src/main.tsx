import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { BankTopBar, MobileNavigation, Sidebar } from './components/BankChrome';
import { Catalog } from './pages/Home';
import { Study } from './pages/Study';
import { QuizSetup } from './pages/QuizSetup';
import { QuizRun } from './pages/QuizRun';
import { QuizResult, Review } from './pages/Review';
import { Calculator, Glossary, Settings } from './pages/Tools';
import { Corrections } from './pages/Corrections';
import { NotesPage } from './pages/Notes';
import { Provider } from './store/context';
import './fonts.css';
import './style.css';
import './dashboard.css';
function App() {
  const { pathname } = useLocation();
  const catalog = pathname === '/' || pathname === '/study';
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <div className="app-frame">
      <button className="skip-link no-print" onClick={() => document.querySelector('main')?.focus()}>
        انتقل إلى المحتوى
      </button>
      <Sidebar />
      <main className="shell" tabIndex={-1}>
        {!catalog && <BankTopBar key={pathname} />}
        <Routes>
          <Route path="/" element={<Catalog home />} />
          <Route path="/study" element={<Catalog />} />
          <Route path="/study/:lessonId" element={<Study />} />
          <Route path="/quiz" element={<QuizSetup />} />
          <Route path="/quiz/run" element={<QuizRun />} />
          <Route path="/quiz/result" element={<QuizResult />} />
          <Route path="/review" element={<Review />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/corrections" element={<Corrections />} />
          <Route path="/settings" element={<Settings />} />
          <Route
            path="*"
            element={
              <div className="card">
                <h1>الصفحة غير موجودة</h1>
                <Link to="/">الرئيسية</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <MobileNavigation />
    </div>
  );
}
export function Application() {
  return (
    <Provider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App />
      </HashRouter>
    </Provider>
  );
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<Application />);
if (
  import.meta.env.PROD &&
  import.meta.env.MODE !== 'single' &&
  'serviceWorker' in navigator &&
  location.protocol !== 'file:'
) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('./sw.js')
      .catch((error) => console.warn('Offline setup failed', error));
  });
}
