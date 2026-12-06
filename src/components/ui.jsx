import { AlertCircle, Loader2 } from 'lucide-react';

export const Loading = ({ text = 'Loading...' }) => (
  <div className="flex items-center gap-3 text-slate-500 py-8">
    <Loader2 className="animate-spin text-indigo-600" size={20} />
    <span className="text-sm font-medium">{text}</span>
  </div>
);

export const ErrorBox = ({ message }) =>
  message ? (
    <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex gap-2.5 items-start">
      <AlertCircle size={18} className="shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  ) : null;

const STATUS_STYLES = {
  pending_verification: ['Awaiting verification', 'bg-amber-50 text-amber-800 ring-amber-200', 'bg-amber-500'],
  verified: ['Verified', 'bg-blue-50 text-blue-700 ring-blue-200', 'bg-blue-500'],
  appealed: ['Appealed (Level-2)', 'bg-purple-50 text-purple-700 ring-purple-200', 'bg-purple-500'],
  escalated: ['SLA Escalated', 'bg-orange-50 text-orange-800 ring-orange-200', 'bg-orange-500'],
  open_for_csr: ['Open for CSR / Uni', 'bg-teal-50 text-teal-800 ring-teal-200', 'bg-teal-500'],
  assigned: ['Assigned', 'bg-violet-50 text-violet-700 ring-violet-200', 'bg-violet-500'],
  in_progress: ['Team working', 'bg-indigo-50 text-indigo-700 ring-indigo-200', 'bg-indigo-500'],
  awaiting_confirmation: ['Awaiting citizen check', 'bg-cyan-50 text-cyan-800 ring-cyan-200', 'bg-cyan-500'],
  solved: ['Solved', 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'bg-emerald-500'],
  rejected: ['Rejected', 'bg-red-50 text-red-700 ring-red-200', 'bg-red-500'],
  duplicate: ['Merged as duplicate', 'bg-slate-100 text-slate-700 ring-slate-200', 'bg-slate-400'],
};

export const StatusBadge = ({ status }) => {
  const [label, style, dot] = STATUS_STYLES[status] || [status, 'bg-slate-100 text-slate-700 ring-slate-200', 'bg-slate-400'];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};

const PRIORITY = {
  High: 'bg-red-50 text-red-700 ring-red-200',
  Medium: 'bg-amber-50 text-amber-800 ring-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export const PriorityBadge = ({ priority }) => (
  <span className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset ${PRIORITY[priority] || PRIORITY.Low}`}>
    {priority} priority
  </span>
);
