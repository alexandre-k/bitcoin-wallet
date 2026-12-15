import { type FC, useEffect } from 'react';

import styles from './version.module.css';

export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || 'dev';
const BUILT_AT = process.env.NEXT_PUBLIC_BUILT_AT || '';
const BASE_PATH = '/bitcoin-wallet';

// GitHub Pages caches index.html for up to 10 minutes and its headers can't be
// changed. The JS bundles have content hashes, so only the page itself goes
// stale. On load and whenever the tab comes back into view, fetch version.json
// past every cache; if a newer build is live, reload with a query string that
// the browser and the CDN haven't cached yet.
const checkForNewVersion = async () => {
  try {
    const res = await fetch(`${BASE_PATH}/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { version } = (await res.json()) as { version?: string };
    if (!version || version === APP_VERSION) return;

    // Reload at most once per new version, so a CDN that is still behind
    // can't cause a reload loop.
    const key = `reloadedFor:${version}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');

    const url = new URL(window.location.href);
    url.searchParams.set('v', version);
    window.location.replace(url.toString());
  } catch {
    // Offline or no version.json (local dev): keep the current page.
  }
};

export const Version: FC = () => {
  useEffect(() => {
    if (APP_VERSION === 'dev') return;
    checkForNewVersion();
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkForNewVersion();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const built = BUILT_AT ? BUILT_AT.replace('T', ' ').slice(0, 16) + ' UTC' : '';

  return (
    <p className={styles.version} title={built ? `Built ${built}` : undefined}>
      v{APP_VERSION}
      {built && ` · ${built}`}
    </p>
  );
};
