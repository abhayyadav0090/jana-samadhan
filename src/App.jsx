import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import AuthProvider from './auth/AuthProvider';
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

const Navbar = () => {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-white shadow-sm p-4 flex flex-wrap gap-x-6 gap-y-3 mb-8 border-b items-center px-8">
      <Link to="/" className="font-extrabold text-indigo-700 text-xl tracking-tight mr-2">JAN SAMADHAN</Link>
      <div className="hidden md:block h-6 w-px bg-gray-300"></div>
      {NAV.filter((item) => item.role === user?.role).map((item) => (
        <Link key={item.to} to={item.to} className="text-slate-600 hover:text-indigo-600 font-semibold transition-colors">{item.label}</Link>
      ))}
      <div className="ml-auto flex items-center gap-4">
        {user ? (
          <>
            <span className="text-sm text-gray-500">{user.name} <span className="capitalize">({user.role})</span></span>
            <button onClick={logout} className="text-sm font-semibold text-slate-600 hover:text-indigo-600">Log out</button>
          </>
        ) : (
          <Link to="/login" className="text-sm font-semibold bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">Log in</Link>
        )}
      </div>
    </nav>
  );
};

const Home = () => {
  const { user } = useAuth();
  return (
    <div className="max-w-3xl mx-auto mt-20 bg-white p-10 rounded-2xl shadow-sm border border-gray-200 text-center">
      <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl font-bold">✓</div>
      <h2 className="text-3xl font-bold text-slate-900 mb-4">Turning community problems into real-world innovations</h2>
      <p className="text-gray-600 mb-8 text-lg">Citizens report problems, AI verifies and prioritises them, universities build solutions, industry backs them and government tracks the impact.</p>
      <Link to={user ? ROLE_HOME[user.role] : '/login'} className="inline-block bg-indigo-600 text-white font-bold px-8 py-3 rounded-lg hover:bg-indigo-700 transition-colors">
        {user ? 'Go to my dashboard' : 'Get started'}
      </Link>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-100 selection:text-indigo-900">
          <Navbar />
          <main className="px-4 md:px-8">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/submit" element={<ProtectedRoute roles={['citizen']}><SubmitProblem /></ProtectedRoute>} />
              <Route path="/university" element={<ProtectedRoute roles={['university']}><UniversityDashboard /></ProtectedRoute>} />
              <Route path="/industry" element={<ProtectedRoute roles={['industry']}><IndustryDashboard /></ProtectedRoute>} />
              <Route path="/government" element={<ProtectedRoute roles={['government']}><GovernmentDashboard /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
};

export default App;
