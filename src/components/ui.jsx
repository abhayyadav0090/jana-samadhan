
export const Loading = ({ text = 'Loading...' }) => <p className="text-gray-500 py-6">{text}</p>;

export const ErrorBox = ({ message }) =>
  message ? <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{message}</div> : null;

const STATUS_STYLES = {
  pending_verification: ['Awaiting verification', 'bg-yellow-100 text-yellow-800'],
  verified: ['Verified', 'bg-blue-100 text-blue-700'],
  in_progress: ['Team working', 'bg-indigo-100 text-indigo-700'],
  solved: ['Solved', 'bg-green-100 text-green-700'],
  rejected: ['Rejected', 'bg-red-100 text-red-700'],
  duplicate: ['Merged as duplicate', 'bg-gray-200 text-gray-700'],
};

export const StatusBadge = ({ status }) => {
  const [label, style] = STATUS_STYLES[status] || [status, 'bg-gray-100 text-gray-700'];
  return <span className={`px-2.5 py-1 text-xs font-bold rounded-md ${style}`}>{label}</span>;
};

export const PriorityBadge = ({ priority }) => (
  <span className={`px-2.5 py-1 text-xs font-bold rounded-md ${priority === 'High' ? 'bg-red-100 text-red-700' : priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-700'}`}>
    {priority} Priority
  </span>
);
