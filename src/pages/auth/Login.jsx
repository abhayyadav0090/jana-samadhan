import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, deleteUser,
} from 'firebase/auth';
import api, { errorMessage } from '../../api';
import { useAuth, ROLE_HOME } from '../../auth/AuthContext';
import { Landmark, Brain, ShieldCheck, Users } from 'lucide-react';
import { ErrorBox } from '../../components/ui';
import { auth, googleProvider } from '../../firebase';

const input = 'input';
const label = 'block text-sm font-semibold text-slate-700 mb-1.5';

const friendly = (err) => {
  const map = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/email-already-in-use': 'This email is already registered.',
    'auth/weak-password': 'Password must be at least 8 characters.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed.',
    'auth/cancelled-popup-request': 'The Google sign-in window was closed.',
    'auth/popup-blocked': 'Popup was blocked by your browser. Please allow popups and try again.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in the Firebase Console.',
    'auth/unauthorized-domain': 'This domain is not added to Firebase Authorized domains.',
  };
  return map[err.code] || errorMessage(err);
};

const Login = () => {
  const { user, login, loginDemo, loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'citizen', organization: '', district: '', inviteCode: '', expertise: [] });
  const [expertiseOptions, setExpertiseOptions] = useState([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const switchToRegister = useCallback((message) => {
    setMode('register');
    setInfo(message);
  }, []);

  const finish = useCallback(async (fbUser, profile) => {
    const idToken = await fbUser.getIdToken(true);
    const account = await loginWithFirebase(idToken, profile);
    navigate(ROLE_HOME[account.role]);
  }, [loginWithFirebase, navigate]);

  useEffect(() => {
    api.get('/auth/meta').then((res) => setExpertiseOptions(res.data.expertise)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!auth) return;
    getRedirectResult(auth)
      .then(async (res) => {
        if (!res?.user) return;
        setBusy(true);
        let pendingProfile;
        try {
          const raw = sessionStorage.getItem('js_google_pending_profile');
          if (raw) pendingProfile = JSON.parse(raw);
        } catch {
          // Ignore malformed sessionStorage data
        }
        sessionStorage.removeItem('js_google_pending_profile');
        try {
          await finish(res.user, pendingProfile);
        } catch (err) {
          if (err.response?.data?.code === 'PROFILE_REQUIRED') {
            switchToRegister('This is a new account. Choose your account type, fill in your details, then click "Continue with Google".');
          } else {
            setError(friendly(err));
          }
          await signOut(auth).catch(() => {});
        } finally {
          setBusy(false);
        }
      })
      .catch((err) => {
        sessionStorage.removeItem('js_google_pending_profile');
        setError(friendly(err));
      });
  }, [finish, switchToRegister]);

  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const toggleExpertise = (tag) =>
    setForm({ ...form, expertise: form.expertise.includes(tag) ? form.expertise.filter((t) => t !== tag) : [...form.expertise, tag] });

  const profileFromForm = () => ({
    name: form.name, role: form.role, organization: form.organization,
    district: form.district, inviteCode: form.inviteCode, expertise: form.expertise,
  });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      if (!auth) {
        if (mode === 'login') {
          const account = await login(form.email, form.password);
          navigate(ROLE_HOME[account.role]);
          return;
        }
        throw new Error('Firebase sign-up is not configured on this deployment. Use Quick Demo Access below or configure VITE_FIREBASE_* env vars.');
      }
      if (mode === 'register') {
        const { user: fbUser } = await createUserWithEmailAndPassword(auth, form.email, form.password);
        try {
          const idToken = await fbUser.getIdToken();
          await api.post('/auth/firebase', { idToken, profile: profileFromForm() });
        } catch (err) {
          // Profile could not be saved (e.g. wrong invite code): remove the half-created Firebase account
          await deleteUser(fbUser).catch(() => {});
          throw err;
        }
        await sendEmailVerification(fbUser);
        await signOut(auth);
        setMode('login');
        setInfo(`A verification link has been sent to ${form.email}. Please verify your email, then log in.`);
      } else {
        const { user: fbUser } = await signInWithEmailAndPassword(auth, form.email, form.password);
        if (!fbUser.emailVerified) {
          await sendEmailVerification(fbUser).catch(() => {});
          await signOut(auth);
          setInfo('Please verify your email first. A new verification link has been sent.');
          return;
        }
        await finish(fbUser);
      }
    } catch (err) {
      if (err.response?.data?.code === 'PROFILE_REQUIRED') {
        switchToRegister('We could not find your profile. Please fill in your details to register.');
        await signOut(auth).catch(() => {});
      } else {
        setError(friendly(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = async () => {
    if (!auth || !googleProvider) {
      setError('Google sign-in is not configured on this deployment. Use Quick Demo Access below.');
      return;
    }
    setError(''); setInfo(''); setBusy(true);
    try {
      const { user: fbUser } = await signInWithPopup(auth, googleProvider);
      await finish(fbUser, mode === 'register' ? profileFromForm() : undefined);
    } catch (err) {
      if (err.code === 'auth/popup-blocked') {
        try {
          if (mode === 'register') {
            sessionStorage.setItem('js_google_pending_profile', JSON.stringify(profileFromForm()));
          } else {
            sessionStorage.removeItem('js_google_pending_profile');
          }
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(friendly(redirectErr));
        }
      } else if (err.response?.data?.code === 'PROFILE_REQUIRED') {
        switchToRegister('This is a new account. Choose your account type, fill in your details, then click "Continue with Google".');
      } else {
        setError(friendly(err));
      }
      await signOut(auth).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const demoLogin = async (role) => {
    setError(''); setInfo(''); setBusy(true);
    try {
      const account = await loginDemo(role);
      navigate(ROLE_HOME[account.role]);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!auth) {
      setError('Password reset requires Firebase configuration.');
      return;
    }
    setError(''); setInfo('');
    if (!form.email) {
      setError('Please enter your email above first, then click "Forgot password?".');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, form.email);
      setInfo(`Password reset link sent to ${form.email}. Please check your inbox and spam folder.`);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 min-h-[calc(100vh-4rem)]">
      {/* Brand panel */}
      <aside className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white p-14 flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-80 h-80 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative">
          <span className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center"><Landmark size={24} /></span>
          <h2 className="mt-8 font-display text-4xl font-extrabold leading-tight">Turning community problems into real-world innovations.</h2>
          <p className="mt-4 text-indigo-100 max-w-md">Jan Samadhan connects citizens, universities, industry and government in one transparent workflow.</p>
        </div>
        <ul className="relative space-y-4 text-sm">
          {[[Users, 'Report problems from your own district'], [Brain, 'AI prioritises and matches the right experts'], [ShieldCheck, 'Every problem is verified by a person']].map(([Icon, t]) => (
            <li key={t} className="flex items-center gap-3"><span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center"><Icon size={18} /></span>{t}</li>
          ))}
        </ul>
      </aside>

      {/* Form panel */}
      <div className="flex items-start lg:items-center justify-center px-4 py-10 md:py-14">
        <div className="w-full max-w-md animate-fade-up">
          <h1 className="font-display text-3xl font-extrabold text-slate-900 mb-2">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="text-slate-500 mb-7">{mode === 'login' ? 'Log in to continue to your dashboard.' : 'Join Jan Samadhan in a minute.'}</p>

      <form onSubmit={submit} className="card p-6 md:p-8 space-y-5">
        <ErrorBox message={error} />
        {info && <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 text-sm border border-emerald-200">{info}</div>}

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
                      className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${form.expertise.includes(tag) ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-300 hover:bg-indigo-50'}`}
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

        <button disabled={busy} className="btn btn-primary w-full py-3">
          {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <div className="flex-1 h-px bg-gray-200" /> OR <div className="flex-1 h-px bg-gray-200" />
        </div>

        <button
          type="button"
          onClick={googleLogin}
          disabled={busy}
          className="btn btn-outline w-full py-3"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="w-5 h-5" />
          {mode === 'login' ? 'Sign in with Google' : 'Continue with Google'}
        </button>

        {mode === 'login' && (
          <button
            type="button"
            onClick={resetPassword}
            disabled={busy}
            className="w-full text-sm text-indigo-600 font-medium hover:underline disabled:opacity-60"
          >
            Forgot password?
          </button>
        )}
        <button
          type="button"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setInfo(''); }}
          className="w-full text-sm text-indigo-600 font-medium"
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>

        <div className="pt-4 mt-2 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5 text-center">
            Quick Demo Access (1-Click)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['citizen', 'Citizen'],
              ['university', 'University'],
              ['industry', 'Industry'],
              ['government', 'Government'],
            ].map(([role, labelText]) => (
              <button
                key={role}
                type="button"
                disabled={busy}
                onClick={() => demoLogin(role)}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition-colors disabled:opacity-60"
              >
                {labelText} Demo
              </button>
            ))}
          </div>
        </div>
      </form>
        </div>
      </div>
    </div>
  );
};

export default Login;