export const MODERATE_MINUTES_GOAL = 150;
export const STRENGTH_DAYS_GOAL = 2;

const STRENGTH_CODES = new Set(["02054"]);

export type WeeklyActivityLog = {
  activityCode: string;
  date: string;
  minutes: number;
  met: number;
  kcalEst: number;
};

export function summarizeWeek(logs: WeeklyActivityLog[]) {
  let moderateMinutes = 0;
  let kcal = 0;
  const strengthDays = new Set<string>();

  for (const log of logs) {
    if (log.met >= 6) {
      moderateMinutes += log.minutes * 2;
    } else if (log.met >= 3) {
      moderateMinutes += log.minutes;
    }

    kcal += log.kcalEst;
    if (STRENGTH_CODES.has(log.activityCode)) {
      strengthDays.add(log.date);
    }
  }

  return {
    moderateMinutes: Math.round(moderateMinutes),
    strengthDays: strengthDays.size,
    kcal: Math.round(kcal),
  };
}
