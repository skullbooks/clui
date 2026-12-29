/** @param pan 0 is left, 1 is right */
export function formatPan(pan: number): string {
  const percent = Math.round((pan - 0.5) * 100);
  return (percent === 0) ? 'C' : `${percent < 0 ? 'L' : 'R'} ${Math.abs(percent)}`;
}

export const formatFrequency = (hz: number) => (hz < 1000) ? `${Math.round(hz)} Hz` : `${(hz / 1000).toFixed(2)} k`;

/** Minutes and seconds, with hours if needed */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const two = (value: number) => `${value}`.padStart(2, '0');
  const hours = Math.floor(total / 3600);
  return `${hours ? `${hours}:` : ''}${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
}
