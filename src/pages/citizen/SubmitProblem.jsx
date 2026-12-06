import { useEffect, useRef, useState } from 'react';
import { MapPin, Upload, AlertCircle, CheckCircle2, AlertTriangle, Layers, ThumbsUp, RotateCcw } from 'lucide-react';
import api, { errorMessage } from '../../api';
import { ErrorBox, StatusBadge, PriorityBadge } from '../../components/ui';

const MAX_FILES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const empty = { title: '', description: '', district: '', location: '' };

const SubmitProblem = () => {
  const [formData, setFormData] = useState(empty);
  const [coords, setCoords] = useState(null);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [mine, setMine] = useState([]);
  const [community, setCommunity] = useState([]);
  const [appealOpen, setAppealOpen] = useState(null);
  const [appealText, setAppealText] = useState('');
  const fileInput = useRef(null);

  const [refresh, setRefresh] = useState(0);
  const loadMine = () => setRefresh((n) => n + 1);

  useEffect(() => {
    api.get('/problems/mine').then((res) => setMine(res.data.problems)).catch(() => {});
    api.get('/problems/public').then((res) => setCommunity(res.data.problems)).catch(() => {});
  }, [refresh]);

  const submitAppeal = async (id) => {
    setError('');
    try {
      await api.post(`/problems/${id}/appeal`, { appealNote: appealText });
      setAppealOpen(null);
      setAppealText('');
      loadMine();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmResolution = async (id, resolved) => {
    setError('');
    try {
      await api.post(`/problems/${id}/confirm`, { resolved });
      loadMine();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const supportIssue = async (id) => {
    setError('');
    try {
      await api.post(`/problems/${id}/support`);
      loadMine();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const update = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  const captureLocation = () => {
    setError('');
    if (!navigator.geolocation) return setError('This browser does not support GPS.');
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setCoords({ lat: c.latitude, lng: c.longitude });
        setFormData((f) => ({ ...f, location: `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}` }));
      },
      () => setError('Could not read your location. Allow location access and try again.')
    );
  };

  const pickFiles = (e) => {
    const picked = [...e.target.files].slice(0, MAX_FILES);
    if (picked.some((f) => f.size > MAX_BYTES)) return setError('Each file must be 10MB or smaller.');
    setError('');
    setFiles(picked);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setSubmitting(true);
    
    try {
      const body = new FormData();
      body.append('title', formData.title);
      body.append('description', formData.description);
      body.append('district', formData.district);
      if (coords) {
        body.append('lat', coords.coords?.lat || coords.lat);
        body.append('lng', coords.coords?.lng || coords.lng);
      }
      files.forEach((f) => body.append('media', f));

      const res = await api.post('/problems', body);
      setResult(res.data);
      
      // Reset form
      setFormData(empty);
      setCoords(null);
      setFiles([]);
      if (fileInput.current) fileInput.current.value = '';
      
      loadMine();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-6">
      <header className="mb-8">
        <h1 className="page-title">Report a Local Problem</h1>
        <p className="page-sub">Submit societal challenges to be matched with university research teams.</p>
      </header>

      <div className="card p-8">
        <div className="mb-8 p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex gap-3 text-indigo-800">
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <p className="text-sm">Your submission will be analyzed by our Gemini AI Engine to extract context, detect semantic duplicates, and match with faculty expertise.</p>
        </div>

        <ErrorBox message={error} />
        
        {result && (
          <div className={`mb-6 p-5 border rounded-xl ${result.duplicate ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-green-50 border-green-200 text-green-800'}`}>
            <p className="font-semibold flex items-center gap-2">
              {result.duplicate ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />} 
              {result.message}
            </p>
            
            <div className="mt-4 space-y-2 text-sm bg-white/60 p-4 rounded border border-black/5">
              <p><b>AI Categorization:</b> {result.problem.category}</p>
              <p><b>Calculated Priority:</b> {result.problem.priority} (Urgency: {result.problem.urgency}/5, Impact: {result.problem.impact}/5)</p>
              <p><b>Matched Departments:</b> {result.problem.expertiseTags?.join(', ') || 'General'}</p>
              {result.problem.aiSummary && <p><b>AI Executive Summary:</b> {result.problem.aiSummary}</p>}
              
              {result.problem.flagged && (
                <p className="text-red-600 mt-2 font-medium flex items-center gap-1">
                  <AlertCircle size={16}/> Flagged for review: {result.problem.flagReason}
                </p>
              )}
            </div>
          </div>
        )}

        <form className="space-y-6" onSubmit={submit}>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Problem Title</label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={120}
              value={formData.title}
              onChange={update('title')}
              className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g., Severe Waterlogging in Sector 4"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Detailed Description</label>
            <textarea
              required
              minLength={20}
              maxLength={2000}
              value={formData.description}
              onChange={update('description')}
              className="w-full border border-gray-300 p-3 rounded-xl h-32 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
              placeholder="Describe the physical issue, who it affects, and specific details..."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">District</label>
            <input
              type="text"
              required
              value={formData.district}
              onChange={update('district')}
              className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="e.g., Ranchi"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Location Coordinates</label>
            <div className="flex gap-2">
              <input
                type="text"
                className="input flex-1 bg-slate-50 text-slate-500"
                readOnly
                value={formData.location}
                placeholder="Click to capture GPS coordinates"
              />
              <button
                type="button"
                onClick={captureLocation}
                className="btn bg-slate-900 text-white px-5 py-3 hover:bg-slate-700"
              >
                <MapPin size={18} /> Capture
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Evidence (Photo/Video)</label>
            <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4" onChange={pickFiles} className="hidden" />
            <div
              onClick={() => fileInput.current.click()}
              className="border-2 border-dashed border-slate-300 bg-slate-50/60 rounded-2xl p-8 text-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition-colors"
            >
              <Upload className="mx-auto text-indigo-500 mb-3" size={28} />
              <span className="text-sm font-medium text-indigo-600 block mb-1">
                {files.length ? `${files.length} file(s) selected: ${files.map((f) => f.name).join(', ')}` : 'Click to upload media files'}
              </span>
              <span className="text-xs text-gray-500">JPG, PNG, or MP4 up to 10MB (max {MAX_FILES} files)</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-full text-base py-4"
          >
            {submitting ? (
              <>Processing with Gemini AI...</>
            ) : (
              <>
                <Layers size={20} />
                Submit for AI Verification
              </>
            )}
          </button>
        </form>
      </div>

      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Your Reports</h2>
          <div className="space-y-3">
            {mine.map((p) => (
              <div key={p._id} className="card p-4 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-sm text-gray-500">
                      {p.category} · {p.district}
                      {p.slaDueAt && p.status === 'pending_verification' && ` · SLA due ${new Date(p.slaDueAt).toLocaleDateString()}`}
                      {p.supportCount > 0 && ` · ${p.supportCount} upvotes`}
                    </p>
                  </div>
                  <div className="flex gap-2 items-center">
                    <PriorityBadge priority={p.priority} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>

                {p.reviewNote && (
                  <p className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700">
                    <b>Review note:</b> {p.reviewNote}
                  </p>
                )}

                {['rejected', 'open_for_csr'].includes(p.status) && (
                  <div>
                    {appealOpen === p._id ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={appealText}
                          onChange={(e) => setAppealText(e.target.value)}
                          placeholder="Explain why this needs Level-2 review (min 10 chars)"
                          className="input input-sm flex-1"
                        />
                        <button type="button" onClick={() => submitAppeal(p._id)} className="btn btn-primary px-4 py-2 text-xs">Submit Appeal</button>
                        <button type="button" onClick={() => setAppealOpen(null)} className="btn btn-outline px-3 py-2 text-xs">Cancel</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => { setAppealOpen(p._id); setAppealText(''); }} className="btn btn-outline px-3 py-1.5 text-xs">
                        <RotateCcw size={14} /> Appeal Decision (Level-2 Review)
                      </button>
                    )}
                  </div>
                )}

                {['awaiting_confirmation', 'solved'].includes(p.status) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-slate-600 font-medium">Was this resolved on the ground?</span>
                    {p.status === 'awaiting_confirmation' && (
                      <button type="button" onClick={() => confirmResolution(p._id, true)} className="btn bg-emerald-600 text-white px-3 py-1.5 text-xs hover:bg-emerald-700">
                        Yes, Resolved ✓
                      </button>
                    )}
                    <button type="button" onClick={() => confirmResolution(p._id, false)} className="btn btn-outline px-3 py-1.5 text-xs">
                      No, Re-open ↺
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {community.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-800 mb-1">Community Issues</h2>
          <p className="text-sm text-gray-500 mb-4">Support local reports — 5+ community upvotes automatically re-open a rejected issue for Level-2 review.</p>
          <div className="space-y-3">
            {community.map((p) => (
              <div key={p._id} className="card p-4 flex flex-wrap justify-between items-center gap-3">
                <div className="max-w-xl">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="text-xs text-gray-500">{p.category} · {p.district} · {p.supportCount || 0} upvotes</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={p.status} />
                  <button type="button" onClick={() => supportIssue(p._id)} className="btn btn-outline px-3 py-1.5 text-xs">
                    <ThumbsUp size={14} /> Support ({p.supportCount || 0})
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default SubmitProblem;