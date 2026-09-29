import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../../api';
import { useAuth, ROLE_HOME } from '../../auth/AuthContext';
import { ErrorBox } from '../../components/ui';

const input = 'w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all';
const label = 'block text-sm font-semibold text-slate-700 mb-1';

const Login = () => {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'citizen', organization: '', district: '', inviteCode: '', expertise: [] });
  const [expertiseOptions, setExpertiseOptions] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/auth/meta').then((res) => setExpertiseOptions(res.data.expertise)).catch(() => {});
  }, []);

  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const toggleExpertise = (tag) =>
    setForm({ ...form, expertise: form.expertise.includes(tag) ? form.expertise.filter((t) => t !== tag) : [...form.expertise, tag] });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const account = mode === 'login' ? await login(form.email, form.password) : await register(form);
      navigate(ROLE_HOME[account.role]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto pb-10">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
      <p className="text-gray-600 mb-6">Jan Samadhan connects citizens, universities, industry and government.</p>

      <form onSubmit={submit} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-5">
        <ErrorBox message={error} />

        {mode === 'register' && (
          <>
            <div>
              <label className={label}>Account type</label>
              <select className={input} value={form.role} onChange={set('role')}>
                <option value="citizen">Citizen / Panchayat</option>
                <option value="university">University</option>
                <option value="industry">Industry / Startup</option>
                <option value="government">Government</option>
              </select>
            </div>
            <div>
              <label className={label}>Full name</label>
              <input className={input} value={form.name} onChange={set('name')} required />
            </div>
            {form.role !== 'citizen' && (
              <div>
                <label className={label}>Organization</label>
                <input className={input} value={form.organization} onChange={set('organization')} required={form.role !== 'government'} />
              </div>
            )}
            <div>
              <label className={label}>District</label>
              <input className={input} value={form.district} onChange={set('district')} placeholder="e.g., Ranchi" />
            </div>
            {form.role === 'university' && (
              <div>
                <label className={label}>Areas of expertise (used for AI matching)</label>
                <div className="flex flex-wrap gap-2">
                  {expertiseOptions.map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleExpertise(tag)}
                      className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${form.expertise.includes(tag) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {form.role === 'government' && (
              <div>
                <label className={label}>Invite code</label>
                <input className={input} value={form.inviteCode} onChange={set('inviteCode')} required />
              </div>
            )}
          </>
        )}

        <div>
          <label className={label}>Email</label>
          <input type="email" className={input} value={form.email} onChange={set('email')} required />
        </div>
        <div>
          <label className={label}>Password</label>
          <input type="password" className={input} value={form.password} onChange={set('password')} minLength={mode === 'register' ? 8 : undefined} required />
        </div>

        <button disabled={busy} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60">
          {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="w-full text-sm text-indigo-600 font-medium">
          {mode === 'login' ? "New here? Create an account" : 'Already have an account? Log in'}
        </button>
      </form>
    </div>
  );
};

export default Login;
