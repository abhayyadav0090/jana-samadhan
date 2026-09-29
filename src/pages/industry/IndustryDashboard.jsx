import { useEffect, useState } from 'react';
import { Briefcase, IndianRupee, Rocket, CheckCircle } from 'lucide-react';
import api, { errorMessage } from '../../api';
import { ErrorBox, Loading } from '../../components/ui';
import { shortId } from '../../utils';

const field = 'w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none';

const IndustryDashboard = () => {
  const [activeTab, setActiveTab] = useState('mentorship');
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [pitchOpen, setPitchOpen] = useState(null);
  const [offerFor, setOfferFor] = useState(null);
  const [offer, setOffer] = useState({ type: 'mentorship', amount: '', note: '' });

  const [refresh, setRefresh] = useState(0);
  const load = () => setRefresh((n) => n + 1);

  useEffect(() => {
    api
      .get('/projects')
      .then((res) => setProjects(res.data.projects.filter((p) => p.status !== 'deployed')))
      .catch((err) => setError(errorMessage(err)));
  }, [refresh]);

  const startOffer = (id) => {
    setOfferFor(offerFor === id ? null : id);
    setOffer({ type: activeTab, amount: '', note: '' });
  };

  const sendOffer = async (id) => {
    setError('');
    try {
      await api.post(`/projects/${id}/support`, { type: offer.type, amount: Number(offer.amount) || 0, note: offer.note });
      setOfferFor(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Industry Collaboration Hub</h1>
        <p className="text-gray-600 mt-2">Connect with student teams for mentorship, CSR funding, and technology prototyping.</p>
      </header>

      <ErrorBox message={error} />

      <div className="flex gap-4 mb-6 border-b border-gray-200 pb-4">
        <button
          onClick={() => setActiveTab('mentorship')}
          className={`px-4 py-2 font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'mentorship' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          <Briefcase size={18} /> Mentorship Requests
        </button>
        <button
          onClick={() => setActiveTab('funding')}
          className={`px-4 py-2 font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'funding' ? 'bg-emerald-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          <IndianRupee size={18} /> Funding Pipeline
        </button>
      </div>

      <p className="text-sm text-gray-500 mb-4">
        The tab you pick sets the default kind of offer when you press Connect Team.
      </p>

      {!projects && <Loading />}
      {projects && projects.length === 0 && <p className="text-gray-500">No active university teams yet.</p>}

      <div className="grid md:grid-cols-2 gap-6">
        {projects?.map((p) => (
          <div key={p._id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-bold text-gray-500 mb-1 block">{shortId('PRJ', p._id)}</span>
                <h3 className="text-xl font-bold text-slate-800">{p.problem?.title}</h3>
              </div>
              <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2 py-1 rounded border border-blue-200 capitalize">
                {p.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-2">University Team: <span className="font-semibold text-slate-700">{p.university?.organization || p.university?.name} · {p.teamName}</span></p>
            <p className="text-gray-500 text-sm mb-6">
              {p.support.length} offer(s) so far
              {p.support.some((s) => s.type === 'funding') && ` · ₹${p.support.reduce((sum, s) => sum + (s.amount || 0), 0).toLocaleString('en-IN')} funding committed`}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setPitchOpen(pitchOpen === p._id ? null : p._id)}
                className="flex-1 bg-indigo-50 text-indigo-700 py-2 rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors"
              >
                <Rocket size={16} /> Review Pitch
              </button>
              <button
                onClick={() => startOffer(p._id)}
                className="flex-1 bg-slate-900 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
              >
                <CheckCircle size={16} /> Connect Team
              </button>
            </div>

            {pitchOpen === p._id && (
              <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-600 space-y-2">
                <p>{p.problem?.description}</p>
                {p.problem?.aiSummary && <p className="text-indigo-700"><b>AI summary:</b> {p.problem.aiSummary}</p>}
                {p.milestones.length > 0 && <p><b>Milestones:</b> {p.milestones.map((m) => m.title).join(' → ')}</p>}
              </div>
            )}

            {offerFor === p._id && (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                <select className={field} value={offer.type} onChange={(e) => setOffer({ ...offer, type: e.target.value })}>
                  <option value="mentorship">Mentorship</option>
                  <option value="funding">Funding</option>
                  <option value="prototyping">Prototyping support</option>
                </select>
                {offer.type === 'funding' && (
                  <input type="number" min="0" className={field} placeholder="Amount in ₹" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value })} />
                )}
                <input className={field} placeholder="Note to the team (optional)" value={offer.note} onChange={(e) => setOffer({ ...offer, note: e.target.value })} />
                <button onClick={() => sendOffer(p._id)} className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-semibold text-sm hover:bg-emerald-700">
                  Send offer
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default IndustryDashboard;
