export type TargetOS = 'linux' | 'windows';

export interface OSDetection {
  os: TargetOS;
  detected: boolean;
  label: string;
}

export function detectOSInfo(): OSDetection {
  if (typeof navigator === 'undefined') {
    return { os: 'windows', detected: false, label: 'Windows 10 / 11' };
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  const plat = (navigator.platform || '').toLowerCase();
  if ((ua.includes('steamdeck') || ua.includes('steamos') || ua.includes('linux') || plat.includes('linux') || plat.includes('x11')) && !ua.includes('android')) {
    const isDeck = ua.includes('steamdeck') || ua.includes('steamos');
    return { os: 'linux', detected: true, label: isDeck ? 'Steam Deck (SteamOS)' : 'Linux' };
  }
  if (ua.includes('windows') || plat.includes('win')) {
    return { os: 'windows', detected: true, label: 'Windows 10 / 11' };
  }
  return { os: 'windows', detected: false, label: 'Windows 10 / 11 (par défaut)' };
}

export function detectOS(): TargetOS {
  return detectOSInfo().os;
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
