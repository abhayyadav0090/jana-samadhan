import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, CheckSquare, Users, Flag } from 'lucide-react';
import api, { errorMessage } from '../../api';
import { ErrorBox, Loading, PriorityBadge } from '../../components/ui';
import { shortId } from '../../utils';

const GovernmentDashboard = () => {
  const [stats, setStats] = useState(null);
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState('');

  const [refresh, setRefresh] = useState(0);
  const load = () => setRefresh((n) => n + 1);

  useEffect(() => {
    Promise.all([api.get('/stats'), api.get('/problems', { params: { status: 'pending_verification' } })])
      .then(([s, q]) => {
        setStats(s.data);
        setQueue(q.data.problems);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [refresh]);

  const review = async (id, decision) => {
    setError('');
    try {
      await api.patch(`/problems/${id}/review`, { decision });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const totals = stats?.totals;
  const cards = [
    { label: 'Active Problems', value: totals?.activeProblems, icon: <Activity size={24} />, style: 'bg-orange-100 text-orange-600' },
    { label: 'Teams Deployed', value: totals?.teamsDeployed, icon: <Users size={24} />, style: 'bg-blue-100 text-blue-600' },
    { label: 'Solutions Implemented', value: totals?.solutionsImplemented, icon: <CheckSquare size={24} />, style: 'bg-green-100 text-green-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">State Command Center</h1>
        <p className="text-gray-600 mt-2">Real-time monitoring of citizen issues and deployment metrics.</p>
      </header>

      <ErrorBox message={error} />
      {!stats && !error && <Loading />}

      {stats && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {cards.map((c) => (
              <div key={c.label} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
                <div className={`p-4 rounded-lg ${c.style}`}>{c.icon}</div>
                <div>
                  <p className="text-sm font-medium text-gray-500">{c.label}</p>
                  <p className="text-2xl font-bold text-slate-800">{c.value?.toLocaleString('en-IN')}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-8">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Solution Deployment by Region</h3>
            {stats.byDistrict.length === 0 ? (
              <p className="text-gray-500">No projects yet. Charts appear once universities form teams.</p>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byDistrict} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="region" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="deployed" name="Deployed Solutions" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}

      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-1">Verification Queue</h3>
        <p className="text-sm text-gray-500 mb-6">A person approves every AI-analysed problem before it reaches universities.</p>

        {!queue && !error && <Loading />}
        {queue && queue.length === 0 && <p className="text-gray-500">Nothing waiting for review.</p>}

        <div className="space-y-4">
          {queue?.map((p) => (
            <div key={p._id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex flex-wrap gap-2 items-center mb-2">
                <PriorityBadge priority={p.priority} />
                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">{p.category}</span>
                {p.reportCount > 1 && <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">{p.reportCount} reports</span>}
                {p.flagged && (
                  <span className="text-xs font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-md flex items-center gap-1">
                    <Flag size={12} /> AI flagged: {p.flagReason || 'possible spam'}
                  </span>
                )}
              </div>
              <h4 className="font-bold text-slate-900">{shortId('PS', p._id)} · {p.title} <span className="font-normal text-gray-500">({p.district})</span></h4>
              <p className="text-sm text-gray-600 mt-1">{p.description}</p>
              {p.aiSummary && <p className="text-sm text-indigo-700 mt-1"><b>AI summary:</b> {p.aiSummary}</p>}
              {p.media?.filter((m) => m.mimetype.startsWith('image/')).length > 0 && (
                <div className="flex gap-2 mt-3">
                  {p.media.filter((m) => m.mimetype.startsWith('image/')).map((m) => (
                    <a key={m.url} href={m.url} target="_blank" rel="noreferrer">
                      <img src={m.url} alt="Evidence" className="h-16 w-16 object-cover rounded border border-gray-200" />
                    </a>
                  ))}
                </div>
              )}
              <div className="flex gap-3 mt-4">
                <button onClick={() => review(p._id, 'approve')} className="bg-emerald-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700">Approve</button>
                <button onClick={() => review(p._id, 'reject')} className="bg-white border border-gray-300 text-gray-700 px-5 py-2 rounded-lg text-sm font-semibold hover:bg-gray-50">Reject</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GovernmentDashboard;
