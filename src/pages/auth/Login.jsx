import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signInWithPopup, signOut, deleteUser,
} from 'firebase/auth';
import api, { errorMessage } from '../../api';
import { useAuth, ROLE_HOME } from '../../auth/AuthContext';
import { ErrorBox } from '../../components/ui';
import { auth, googleProvider } from '../../firebase';

const input = 'w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all';
const label = 'block text-sm font-semibold text-slate-700 mb-1';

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
  const { user, loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'citizen', organization: '', district: '', inviteCode: '', expertise: [] });
  const [expertiseOptions, setExpertiseOptions] = useState([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/auth/meta').then((res) => setExpertiseOptions(res.data.expertise)).catch(() => {});
  }, []);

  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const toggleExpertise = (tag) =>
    setForm({ ...form, expertise: form.expertise.includes(tag) ? form.expertise.filter((t) => t !== tag) : [...form.expertise, tag] });

  const profileFromForm = () => ({
    name: form.name, role: form.role, organization: form.organization,
    district: form.district, inviteCode: form.inviteCode, expertise: form.expertise,
  });

  const switchToRegister = (message) => {
    setMode('register');
    setInfo(message);
  };

  const finish = async (fbUser, profile) => {
    const idToken = await fbUser.getIdToken(true);
    const account = await loginWithFirebase(idToken, profile);
    navigate(ROLE_HOME[account.role]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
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
    setError(''); setInfo(''); setBusy(true);
    try {
      const { user: fbUser } = await signInWithPopup(auth, googleProvider);
      await finish(fbUser, mode === 'register' ? profileFromForm() : undefined);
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
  };

  const resetPassword = async () => {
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
    <div className="max-w-md mx-auto pb-10">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
      <p className="text-gray-600 mb-6">Jan Samadhan connects citizens, universities, industry and government.</p>

      <form onSubmit={submit} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-5">
        <ErrorBox message={error} />
        {info && <div className="p-3 rounded-lg bg-green-50 text-green-800 text-sm border border-green-200">{info}</div>}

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

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <div className="flex-1 h-px bg-gray-200" /> OR <div className="flex-1 h-px bg-gray-200" />
        </div>

        <button
          type="button"
          onClick={googleLogin}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 border border-gray-300 py-3 rounded-lg font-semibold text-slate-700 hover:bg-gray-50 disabled:opacity-60"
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
      </form>
    </div>
  );
};

export default Login;