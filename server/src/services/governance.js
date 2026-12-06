const SLA_HOURS = {
  High: 48,
  Medium: 120,
  Low: 168,
};

export const COMMUNITY_OVERRIDE_THRESHOLD = Number(process.env.COMMUNITY_OVERRIDE_THRESHOLD || 5);

export function computeSlaDueAt(priority = 'Medium', from = new Date()) {
  const hours = SLA_HOURS[priority] || SLA_HOURS.Medium;
  return new Date(from.getTime() + hours * 60 * 60 * 1000);
}

export function shouldCommunityReopen(status, supportCount, threshold = COMMUNITY_OVERRIDE_THRESHOLD) {
  return status === 'rejected' && supportCount >= threshold;
}
