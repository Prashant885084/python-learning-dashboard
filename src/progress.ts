export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function offsetDate(offset: number, base = new Date()) {
  const date = new Date(base);
  date.setDate(date.getDate() + offset);
  return localDate(date);
}
export function streak(activity: string[], now = new Date()) {
  let delta = activity.includes(localDate(now)) ? 0 : -1,
    count = 0;
  while (activity.includes(offsetDate(delta, now))) {
    count++;
    delta--;
  }
  return count;
}
export function lessonProgress(
  day: number,
  completed: number[],
  revisions: { day: number; due: string; done: boolean }[],
  now = new Date(),
) {
  if (completed.includes(day)) return { completed, revisions };
  return {
    completed: [...completed, day],
    revisions: [
      ...revisions,
      ...[1, 3, 7].map((offset) => ({
        day,
        due: offsetDate(offset, now),
        done: false,
      })),
    ],
  };
}
