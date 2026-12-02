const pad = (n: number) => String(n).padStart(2, '0');

export const formatForInput = (value: string | number | undefined): string => {
  if (value === undefined || value === '') {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Epoch milliseconds rather than an ISO string: Storybook leaves globals with
// characters such as `:` and `.` out of the URL, so an ISO string would be
// lost on reload and from shared links.
export const parseInputValue = (value: string): number | undefined => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? undefined : time;
};
