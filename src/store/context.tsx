import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { newProgress, readProgress, writeProgress, type State } from './progress';
import { formatNumber } from '../i18n';
const Context = createContext<{ state: State; set: Dispatch<SetStateAction<State>> } | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [state, set] = useState(() => {
    try {
      return readProgress(window.localStorage);
    } catch {
      return newProgress();
    }
  });
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      writeProgress(window.localStorage, state);
      setError(false);
    } catch {
      setError(true);
    }
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.style.setProperty(
      '--font-scale',
      String([0.9, 1, 1.12, 1.25][state.settings.size]),
    );
  }, [state]);
  return (
    <Context.Provider value={{ state, set }}>
      {error && <p role="status">تعذّر حفظ التقدم في هذا المتصفح.</p>}
      {children}
    </Context.Provider>
  );
}
export function useBank() {
  const context = useContext(Context);
  if (!context) throw new Error('Missing progress provider');
  return context;
}
export function useLanguage() {
  return useContext(Context)?.state.settings.language ?? 'en';
}
export function useNumber() {
  const { state } = useBank();
  return (value: number) => formatNumber(value, state.settings.digits);
}
