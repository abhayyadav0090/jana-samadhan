import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
  Menu, X, LogOut, ArrowRight, Megaphone, Brain, GraduationCap, Building2, Landmark,
  ShieldCheck, Sparkles, Users, CheckCircle2,
} from 'lucide-react';
import AuthProvider from './auth/AuthProvider';
import { onSlowServer } from './api';
import { useAuth, ROLE_HOME } from './auth/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/auth/Login';
import GovernmentDashboard from './pages/government/GovernmentDashboard';
import IndustryDashboard from './pages/industry/IndustryDashboard';
import SubmitProblem from './pages/citizen/SubmitProblem';
import UniversityDashboard from './pages/university/UniversityDashboard';

const NAV = [
  { to: '/submit', label: 'Citizen Report', role: 'citizen' },
  { to: '/university', label: 'University Match', role: 'university' },
  { to: '/industry', label: 'Industry Hub', role: 'industry' },
  { to: '/government', label: 'State Command', role: 'government' },
];

const Logo = () => (
  <Link to="/" className="flex items-center gap-2.5 group">
    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-800 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 group-hover:scale-105 transition-transform">
      <Landmark size={19} />
    </span>
    <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
      JAN <span className="text-indigo-600">SAMADHAN</span>
    </span>
  </Link>
);

const Navbar = () => {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const links = NAV.filter((item) => item.role === user?.role);
  const linkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-indigo-700 hover:bg-slate-100'}`;

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-slate-200/80">
      <nav className="max-w-7xl mx-auto h-16 px-4 md:px-8 flex items-center gap-4">
        <Logo />
        <div className="hidden md:flex items-center gap-1 ml-4">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>{item.label}</NavLink>
          ))}
        </div>
        <div className="ml-auto hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center">
                  {(user.name || '?').charAt(0).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                </div>
              </div>
              <button onClick={logout} className="btn btn-outline text-sm px-3.5 py-2"><LogOut size={15} /> Log out</button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary text-sm px-5 py-2.5">Log in</Link>
          )}
        </div>
        <button className="md:hidden ml-auto p-2 rounded-lg hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 animate-fade-up">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)} className={linkClass}>{item.label}</NavLink>
          ))}
          {user ? (
            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm text-slate-600">{user.name} <span className="capitalize text-slate-400">({user.role})</span></span>
              <button onClick={() => { setOpen(false); logout(); }} className="btn btn-outline text-sm px-3.5 py-2"><LogOut size={15} /> Log out</button>
            </div>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="btn btn-primary text-sm w-full py-3 mt-2">Log in</Link>
          )}
        </div>
      )}
    </header>
  );
};

const STEPS = [
  { icon: Megaphone, title: 'Citizens report', text: 'Describe a local problem with photos and GPS. It takes under two minutes.' },
  { icon: Brain, title: 'AI analyses', text: 'Gemini categorises, scores priority and spots duplicates. A person verifies each one.' },
  { icon: GraduationCap, title: 'Universities build', text: 'Student teams are matched by expertise and design real solutions.' },
  { icon: Landmark, title: 'Government tracks', text: 'Live dashboards show deployment and impact across every district.' },
];

const ROLES = [
  { icon: Users, title: 'Citizens & Panchayats', text: 'Raise issues that matter and follow them from report to resolution.', tone: 'bg-emerald-50 text-emerald-600' },
  { icon: GraduationCap, title: 'Universities', text: 'Get AI-matched challenges for your departments and form student teams.', tone: 'bg-indigo-50 text-indigo-600' },
  { icon: Building2, title: 'Industry & Startups', text: 'Offer mentorship, CSR funding or prototyping to promising teams.', tone: 'bg-amber-50 text-amber-600' },
  { icon: ShieldCheck, title: 'Government', text: 'Verify problems, monitor progress and measure outcomes in one place.', tone: 'bg-sky-50 text-sky-600' },
];

const Home = () => {
  const { user } = useAuth();
  const cta = user ? ROLE_HOME[user.role] : '/login';
  return (
    <div>
      {/* Hero */}
      <section className="hero-bg relative overflow-hidden">
        <div className="absolute inset-0 dot-grid opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-16 pb-20 md:pt-24 md:pb-28 grid lg:grid-cols-2 gap-14 items-center">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 bg-white border border-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm">
              <Sparkles size={14} /> AI-assisted civic innovation
            </span>
            <h1 className="mt-6 font-display text-4xl md:text-6xl font-extrabold leading-[1.05] tracking-tight text-slate-900">
              Turning community problems into <span className="gradient-text">real-world innovations</span>
            </h1>
            <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
              Citizens report problems, AI verifies and prioritises them, universities build solutions, industry backs them and government tracks the impact.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={cta} className="btn btn-primary px-7 py-3.5 text-base">
                {user ? 'Go to my dashboard' : 'Get started'} <ArrowRight size={18} />
              </Link>
              <a href="#how" className="btn btn-outline px-7 py-3.5 text-base">See how it works</a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              {['Free for citizens', 'Human-verified', 'Google sign-in'].map((t) => (
                <span key={t} className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-500" /> {t}</span>
              ))}
            </div>
          </div>

          {/* Product preview card */}
          <div className="relative hidden lg:block animate-fade-up" style={{ animationDelay: '.15s' }}>
            <div className="card p-6 animate-float">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 tracking-wider">PS-3F2A</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset bg-blue-50 text-blue-700 ring-blue-200"><span className="w-1.5 h-1.5 rounded-full bg-blue-500" />Verified</span>
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">Severe waterlogging near Sector 4</h3>
              <p className="text-sm text-slate-500 mt-1">Water Management · Ranchi</p>
              <div className="mt-5 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-sm text-indigo-800 flex gap-2.5">
                <Brain size={18} className="shrink-0 mt-0.5" />
                <span>AI summary: drainage blockage affecting around 200 households. Suggested teams: civil engineering, environmental science.</span>
              </div>
              <div className="mt-5 flex gap-2">
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset bg-red-50 text-red-700 ring-red-200">High priority</span>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset bg-slate-100 text-slate-600 ring-slate-200">3 reports merged</span>
              </div>
            </div>
            <div className="absolute -bottom-12 -left-8 card px-4 py-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center"><CheckCircle2 size={18} /></span>
              <div><p className="text-sm font-bold text-slate-800">Team formed</p><p className="text-xs text-slate-500">Civil Engg · 4 students</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-7xl mx-auto px-4 md:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-sm font-bold text-indigo-600 tracking-wider uppercase">How it works</p>
          <h2 className="mt-2 font-display text-3xl md:text-4xl font-extrabold text-slate-900">From a local complaint to a deployed solution</h2>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card card-hover p-6 relative">
              <span className="absolute top-5 right-5 font-display font-extrabold text-4xl text-slate-100">{i + 1}</span>
              <span className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><s.icon size={22} /></span>
              <h3 className="mt-5 font-display font-bold text-lg text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-bold text-indigo-600 tracking-wider uppercase">Built for everyone involved</p>
            <h2 className="mt-2 font-display text-3xl md:text-4xl font-extrabold text-slate-900">One platform, four roles</h2>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 gap-5">
            {ROLES.map((r) => (
              <div key={r.title} className="card card-hover p-6 flex gap-5">
                <span className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${r.tone}`}><r.icon size={22} /></span>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900">{r.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-20">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 px-8 py-14 md:px-16 text-center relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-400/20 blur-3xl" />
          <h2 className="relative font-display text-3xl md:text-4xl font-extrabold text-white">Ready to solve something that matters?</h2>
          <p className="relative mt-3 text-indigo-100 max-w-xl mx-auto">Join citizens, campuses and companies working on problems in their own districts.</p>
          <Link to={cta} className="relative btn bg-white text-indigo-800 hover:bg-indigo-50 mt-8 px-8 py-3.5 text-base shadow-lg">
            {user ? 'Go to my dashboard' : 'Create your account'} <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
};

const Footer = () => (
  <footer className="border-t border-slate-200 bg-white mt-16">
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
      <Logo />
      <p>© {new Date().getFullYear()} Jan Samadhan. Connecting citizens, universities, industry and government.</p>
    </div>
  </footer>
);

const Container = ({ children }) => <div className="max-w-7xl mx-auto px-4 md:px-8 pt-10 animate-fade-up">{children}</div>;

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const ColdStartBanner = () => {
  const [slow, setSlow] = useState(false);
  useEffect(() => onSlowServer(setSlow), []);
  if (!slow) return null;
  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm px-4 py-2 text-center font-medium">
      Waking up backend server (free tier may take ~20–30s on first load)...
    </div>
  );
};

const App = () => (
  <Router>
    <AuthProvider>
      <div className="min-h-screen flex flex-col font-sans">
        <ColdStartBanner />
        <Navbar />
        <ScrollTop />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/submit" element={<ProtectedRoute roles={['citizen']}><Container><SubmitProblem /></Container></ProtectedRoute>} />
            <Route path="/university" element={<ProtectedRoute roles={['university']}><Container><UniversityDashboard /></Container></ProtectedRoute>} />
            <Route path="/industry" element={<ProtectedRoute roles={['industry']}><Container><IndustryDashboard /></Container></ProtectedRoute>} />
            <Route path="/government" element={<ProtectedRoute roles={['government']}><Container><GovernmentDashboard /></Container></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  </Router>
);

export default App;
