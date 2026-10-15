import { useEffect, useState } from 'react';
import { Users, BookOpen, AlertTriangle, MapPin, Zap } from 'lucide-react';
import api, { errorMessage } from '../../api';
import { ErrorBox, Loading, PriorityBadge } from '../../components/ui';
import { shortId } from '../../utils';

const STAGES = [
  ['forming', 'Forming team'],
  ['in_progress', 'In progress'],
  ['piloting', 'Piloting'],
];

const field = 'input input-sm';

// One of my teams, with a small form to move it to the next stage or log a milestone
const TeamCard = ({ project, onChanged, onError }) => {
  const [status, setStatus] = useState(project.status);
  const [title, setTitle] = useState('');

  const locked = ['pending_validation', 'deployed', 'abandoned'].includes(project.status);

  const decide = async (offerId, action) => {
    try {
      await api.patch(`/projects/${project._id}/support/${offerId}`, { action });
      onChanged();
    } catch (err) {
      onError(errorMessage(err));
    }
  };

  const save = async () => {
    try {
      await api.patch(`/projects/${project._id}/progress`, { status, title: title || undefined });
      setTitle('');
      onChanged();
    } catch (err) {
      onError(errorMessage(err));
    }
  };

  return (
    <div className="card p-6">
      <h4 className="text-lg font-bold text-slate-900">{project.teamName}</h4>
      <p className="text-sm text-gray-500 mb-3">{project.problem?.title} · {project.problem?.district}</p>
      {project.milestones.length > 0 && (
        <ul className="text-sm text-gray-600 mb-3 list-disc pl-5">
          {project.milestones.map((m, i) => <li key={i}>{m.title}</li>)}
        </ul>
      )}
      {project.support.length > 0 && (
        <p className="text-sm text-emerald-700 mb-3">
          Industry support: {project.support.map((s) => `${s.type}${s.amount ? ` (₹${s.amount.toLocaleString('en-IN')})` : ''} from ${s.industry?.organization || s.industry?.name}`).join('; ')}
        </p>
      )}
      {(project.pendingOffers || []).length > 0 && (
        <div className="mb-3 space-y-2">
          {project.pendingOffers.map((o) => (
            <div key={o._id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
              <span><b>{o.industry?.organization || o.industry?.name}</b> offers {o.type}{o.amount ? ` (₹${o.amount.toLocaleString('en-IN')})` : ''}{o.note ? ` — ${o.note}` : ''}</span>
              <span className="flex gap-2">
                <button onClick={() => decide(o._id, 'accept')} className="btn bg-emerald-600 text-white px-3 py-1.5 text-xs hover:bg-emerald-700">Accept</button>
                <button onClick={() => decide(o._id, 'reject')} className="btn btn-outline px-3 py-1.5 text-xs">Decline</button>
              </span>
            </div>
          ))}
        </div>
      )}
      {locked ? (
        <p className="text-sm font-medium text-slate-500">
          {project.status === 'deployed' ? 'Deployed and signed off.' : 'This project is awaiting government validation.'}
        </p>
      ) : (
      <div className="flex flex-col md:flex-row gap-3">
        <select className={field} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input className={field} placeholder="Log a milestone (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button onClick={save} className="btn bg-slate-900 text-white px-5 py-2.5 text-sm hover:bg-slate-700">Save update</button>
      </div>
      )}
    </div>
  );
};

const UniversityDashboard = () => {
  const [recs, setRecs] = useState(null);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  const [openDetails, setOpenDetails] = useState(null);
  const [teamFor, setTeamFor] = useState(null);
  const [team, setTeam] = useState({ teamName: '', facultyMentor: '', members: '' });

  const [refresh, setRefresh] = useState(0);
  const load = () => setRefresh((n) => n + 1);

  useEffect(() => {
    Promise.all([api.get('/university/recommendations'), api.get('/projects')])
      .then(([r, p]) => {
        setRecs(r.data.recommendations);
        setProjects(p.data.projects);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [refresh]);

  const formTeam = async (problemId) => {
    setError('');
    try {
      await api.post('/projects', {
        problemId,
        teamName: team.teamName,
        facultyMentor: team.facultyMentor,
        members: team.members.split(',').map((m) => m.trim()).filter(Boolean),
      });
      setTeamFor(null);
      setTeam({ teamName: '', facultyMentor: '', members: '' });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const activeTeams = projects.filter((p) => p.status !== 'deployed').length;
  const mentors = new Set(projects.flatMap((p) => p.support.map((s) => s.industry?._id))).size;

  return (
    <div className="max-w-7xl mx-auto pb-6">
      <header className="mb-8">
        <h1 className="page-title">Faculty & Department Matching</h1>
        <p className="page-sub">Form multidisciplinary student teams for AI-validated societal challenges.</p>
      </header>

      <ErrorBox message={error} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 border-t-4 border-t-indigo-500">
          <h3 className="text-gray-500 text-sm font-bold uppercase tracking-wider">Matched Challenges</h3>
          <p className="text-4xl font-bold text-slate-800 mt-2">{recs ? recs.length : '-'}</p>
        </div>
        <div className="card p-6 border-t-4 border-t-emerald-500">
          <h3 className="text-gray-500 text-sm font-bold uppercase tracking-wider">Active Teams</h3>
          <p className="text-4xl font-bold text-slate-800 mt-2">{activeTeams}</p>
        </div>
        <div className="card p-6 border-t-4 border-t-orange-500">
          <h3 className="text-gray-500 text-sm font-bold uppercase tracking-wider">Industry Mentors</h3>
          <p className="text-4xl font-bold text-slate-800 mt-2">{mentors}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6">
        <Zap className="text-amber-500" size={24} />
        <h3 className="text-xl font-bold text-slate-800">AI Recommended Projects for Your Department</h3>
      </div>

      {!recs && <Loading />}
      {recs && recs.length === 0 && <p className="text-gray-500 mb-8">No verified problems match your expertise right now.</p>}

      <div className="grid gap-4 mb-12">
        {recs?.map((problem) => (
          <div key={problem._id} className="card p-6">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-6">
              <div>
                <div className="flex flex-wrap gap-2 items-center mb-3">
                  <PriorityBadge priority={problem.priority} />
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                    {problem.matchScore}% Match
                  </span>
                  {problem.reportCount > 1 && (
                    <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">{problem.reportCount} reports</span>
                  )}
                </div>
                <h4 className="text-lg font-bold text-slate-900">{shortId('PS', problem._id)} · {problem.title}</h4>
                <div className="text-sm font-medium text-gray-500 mt-2 flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5"><AlertTriangle size={16} /> {problem.category}</span>
                  <span className="flex items-center gap-1.5"><MapPin size={16} /> {problem.district}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 min-w-[280px]">
                <button
                  onClick={() => setTeamFor(teamFor === problem._id ? null : problem._id)}
                  className="flex-1 flex items-center justify-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl hover:bg-indigo-100 transition-colors font-semibold text-sm"
                >
                  <Users size={18} /> Form Team
                </button>
                <button
                  onClick={() => setOpenDetails(openDetails === problem._id ? null : problem._id)}
                  className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl hover:bg-slate-700 transition-colors font-semibold text-sm"
                >
                  <BookOpen size={18} /> View Details
                </button>
              </div>
            </div>

            {openDetails === problem._id && (
              <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-600 space-y-2">
                <p>{problem.description}</p>
                {problem.aiSummary && <p className="text-indigo-700"><b>AI summary:</b> {problem.aiSummary}</p>}
                <p><b>Expertise needed:</b> {problem.expertiseTags.join(', ')}</p>
              </div>
            )}

            {teamFor === problem._id && (
              <div className="mt-4 pt-4 border-t border-gray-100 grid md:grid-cols-3 gap-3">
                <input className={field} placeholder="Team name *" value={team.teamName} onChange={(e) => setTeam({ ...team, teamName: e.target.value })} />
                <input className={field} placeholder="Faculty mentor" value={team.facultyMentor} onChange={(e) => setTeam({ ...team, facultyMentor: e.target.value })} />
                <input className={field} placeholder="Student names, comma separated" value={team.members} onChange={(e) => setTeam({ ...team, members: e.target.value })} />
                <button onClick={() => formTeam(problem._id)} className="md:col-span-3 btn btn-primary py-2.5 text-sm">
                  Confirm team
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {projects.length > 0 && (
        <>
          <h3 className="text-xl font-bold text-slate-800 mb-6">Your Teams</h3>
          <div className="grid gap-4">
            {projects.map((p) => <TeamCard key={p._id + p.updatedAt} project={p} onChanged={load} onError={setError} />)}
          </div>
        </>
      )}
    </div>
  );
};

export default UniversityDashboard;
