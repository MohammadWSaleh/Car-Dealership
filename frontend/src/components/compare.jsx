import { createContext, useContext, useEffect, useState } from 'react';
const Ctx = createContext(null); export const useCompare = () => useContext(Ctx);
export function CompareProvider({ children }) {
  const [ids, setIds] = useState(() => { try { return JSON.parse(localStorage.getItem('fsm_compare') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('fsm_compare', JSON.stringify(ids)); } catch { /* ignore */ } }, [ids]);
  const toggle = (id) => setIds((x) => (x.includes(id) ? x.filter((i) => i !== id) : x.length >= 3 ? x : [...x, id])); // FR-CAT-05: up to three
  // a shared comparison link (/compare?ids=1,2,3) replaces the current selection; numbers only, no repeats, at most three
  const setAll = (list) => setIds([...new Set((list || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 3));
  return <Ctx.Provider value={{ ids, toggle, setAll, clear: () => setIds([]), full: ids.length >= 3 }}>{children}</Ctx.Provider>;
}
