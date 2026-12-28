/** @param pan 0 is left, 1 is right */
export function formatPan(pan: number): string {
  const percent = Math.round((pan - 0.5) * 100);
  return (percent === 0) ? 'C' : `${percent < 0 ? 'L' : 'R'} ${Math.abs(percent)}`;
}

export const formatFrequency = (hz: number) => (hz < 1000) ? `${Math.round(hz)} Hz` : `${(hz / 1000).toFixed(2)} k`;
