/** What can be patched to an input: 20 preamps, the line input, or nothing */
export const SOURCES = [...Array.from({ length: 20 }, (_, i) => `hw.${i}`), 'li.0', 'li.1', 'none'];

export function formatSource(source: string): string {
  const [type, index] = source.split('.');
  if (type === 'hw') return `In ${Number(index) + 1}`;
  if (type === 'li') return index === '0' ? 'Line L' : 'Line R';
  if (type === 'ua' || type === 'ub') return `USB ${type === 'ua' ? 'A' : 'B'} ${Number(index) + 1}`;
  return 'No input';
}
