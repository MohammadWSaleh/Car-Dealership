import { api } from './api.js';

// Warm the cache / code for a destination when the pointer or keyboard focus reaches a link,
// so the page is ready by the time the click lands.
export const prefetchers = {
  cars: (qc) => { qc.prefetchQuery({ queryKey: ['trims', ''], queryFn: () => api.get('/catalogue/trims') }); qc.prefetchQuery({ queryKey: ['filters'], queryFn: () => api.get('/catalogue/filters') }); },
  trim: (qc, id) => qc.prefetchQuery({ queryKey: ['trim', String(id)], queryFn: () => api.get(`/catalogue/trims/${id}`) }),
};
export const prefetchFor = (qc, to) => { if (!qc) return; if (to === '/cars') prefetchers.cars(qc); const m = /^\/cars\/(\d+)$/.exec(to); if (m) prefetchers.trim(qc, m[1]); };
