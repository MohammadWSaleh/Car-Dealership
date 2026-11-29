import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Spinner } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Catalogue from './pages/Catalogue.jsx';
import TrimDetail from './pages/TrimDetail.jsx';
import Compare from './pages/Compare.jsx';
import EVCheck from './pages/EVCheck.jsx';
import { Login, Register } from './pages/Auth.jsx';
import TestDriveManage from './pages/TestDriveManage.jsx';
import Refer from './pages/Refer.jsx';
import TradeIn from './pages/TradeIn.jsx';
import { About, Contact, FindStore, Support } from './pages/Info.jsx';
const loadAccount = () => import('./pages/Account.jsx'); const loadConsole = () => import('./staff/Console.jsx');
const Account = lazy(loadAccount);
const Console = lazy(loadConsole);
const Lazy = ({ children }) => <Suspense fallback={<Spinner />}>{children}</Suspense>;

export default function App() {
  // fetch the heavier sections in idle time so opening them later is instant
  useEffect(() => { const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1500)); const h = idle(() => { loadAccount(); loadConsole(); }); return () => (window.cancelIdleCallback ? window.cancelIdleCallback(h) : clearTimeout(h)); }, []);
  return (
    <Routes>
      <Route path="/" element={<Login landing />} />
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="home" element={<Home />} />
        <Route path="cars" element={<Catalogue />} />
        <Route path="cars/:id" element={<TrimDetail />} />
        <Route path="compare" element={<Compare />} />
        <Route path="ev-check" element={<EVCheck />} />
        <Route path="trade-in" element={<TradeIn />} />
        <Route path="test-drive/manage" element={<TestDriveManage />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="support" element={<Support />} />
        <Route path="find-store" element={<FindStore />} />
        <Route path="refer/:code" element={<Refer />} />
        <Route path="account/*" element={<Lazy><Account /></Lazy>} />
        <Route path="staff/*" element={<Lazy><Console /></Lazy>} />
        <Route path="*" element={<div className="py-20 text-center text-slate-500">404</div>} />
      </Route>
    </Routes>
  );
}
