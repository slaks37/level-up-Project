import type { I18nKey } from './i18n';

export function activityMessage(completed: number, total: number): I18nKey {
  if (completed <= 0) return 'noActivities';
  if (completed >= total) return 'allActivities';
  if (completed === 1) return 'firstActivity';
  return 'remainingActivities';
}
