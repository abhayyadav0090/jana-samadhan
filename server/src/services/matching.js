// Priority scoring and problem -> university matching.

// urgency (1-5) counts a bit more than impact (1-5). Result is 0-100.
export function computePriority(urgency, impact) {
  const priorityScore = Math.round((urgency * 0.6 + impact * 0.4) * 20);
  const priority = priorityScore >= 75 ? 'High' : priorityScore >= 50 ? 'Medium' : 'Low';
  return { priorityScore, priority };
}

// The AI lists expertise most-relevant first, so earlier tags weigh more.
const WEIGHTS = [1, 0.8, 0.6, 0.5];

/**
 * problemTags:    expertise the problem needs (from the AI)
 * universityTags: expertise the university selected at signup
 * Returns 0-100. Zero means "no overlap", so the problem is not recommended.
 */
export function scoreMatch(problemTags = [], universityTags = [], sameDistrict = false) {
  const have = new Set(universityTags);
  let total = 0;
  let matched = 0;
  problemTags.slice(0, WEIGHTS.length).forEach((tag, i) => {
    total += WEIGHTS[i];
    if (have.has(tag)) matched += WEIGHTS[i];
  });
  if (matched === 0) return 0;
  return Math.min(100, Math.round((matched / total) * 95 + (sameDistrict ? 5 : 0)));
}
