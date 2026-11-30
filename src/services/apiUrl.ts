const configuredOrigin = typeof process !== 'undefined' ? process.env.EXPO_PUBLIC_API_URL : undefined;

function getApiOrigin() {
  if (configuredOrigin) return configuredOrigin.replace(/\/$/, '');
  if (typeof window !== 'undefined' && ['8081', '19006'].includes(window.location.port)) {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }
  return '';
}

const apiOrigin = getApiOrigin();

export function apiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`;
}
