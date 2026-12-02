export type TargetOS = 'linux' | 'windows';

export function detectOS(): TargetOS {
  if (typeof navigator === 'undefined') return 'linux';
  const ua = (navigator.userAgent || '').toLowerCase();
  const plat = (navigator.platform || '').toLowerCase();
  if (ua.includes('steamdeck') || ua.includes('linux') || plat.includes('linux') || plat.includes('x11')) {
    return 'linux';
  }
  return 'windows';
}

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text.trim());
    return true;
  } catch {
    return false;
  }
}
