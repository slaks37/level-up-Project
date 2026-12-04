export const PUBLIC_HOST = 'levelup.sociopreneur.online';
export const ADMIN_HOST = 'go-levelup.sociopreneur.online';
export const PUBLIC_URL = `https://${PUBLIC_HOST}/`;
export const ADMIN_URL = `https://${ADMIN_HOST}/`;

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function appTabForPath(pathname: string): import('./types').MobileTab {
  const path = pathname.replace(/\/+$/, '');
  const aliases: Record<string, import('./types').MobileTab> = {
    '/gym':'gym', '/tasks':'tasks', '/today/tasks':'tasks', '/dream':'dream', '/growth':'skills',
    '/skills':'skills', '/more':'perks', '/perks':'perks',
  };
  return aliases[path] ?? 'status';
}

export const appTabPaths: Record<import('./types').MobileTab, string> = {
  status:'/', tasks:'/today/tasks', dream:'/dream', gym:'/gym', skills:'/growth', perks:'/more',
};
