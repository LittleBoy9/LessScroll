import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { getPermissionCatalog, type PermissionId, type PermissionInfo } from './catalog';
import { checkPermission, requestPermission, type PermissionStatus } from './service';

export type PermissionRowState = PermissionInfo & {
  status: PermissionStatus;
  /** Granted, or opened and returned from settings when the status can't be read (autostart, Expo Go). */
  done: boolean;
};

async function readStatuses(catalog: PermissionInfo[]) {
  const entries = await Promise.all(catalog.map(async (p) => [p.id, await checkPermission(p.id)] as const));
  return Object.fromEntries(entries) as Partial<Record<PermissionId, PermissionStatus>>;
}

/**
 * Permission list with live status. Re-checks whenever the app comes back
 * to the foreground, because people grant these in Android settings.
 */
export function usePermissions() {
  const catalog = useMemo(() => getPermissionCatalog(), []);
  const [statuses, setStatuses] = useState<Partial<Record<PermissionId, PermissionStatus>>>({});
  const [opened, setOpened] = useState<PermissionId[]>([]);

  const refresh = useCallback(async () => {
    setStatuses(await readStatuses(catalog));
  }, [catalog]);

  useEffect(() => {
    let mounted = true;
    const sync = () =>
      readStatuses(catalog).then((next) => {
        if (mounted) setStatuses(next);
      });
    sync();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [catalog]);

  const request = useCallback(
    async (id: PermissionId) => {
      await requestPermission(id);
      setOpened((prev) => (prev.includes(id) ? prev : [...prev, id]));
      await refresh();
    },
    [refresh],
  );

  const rows: PermissionRowState[] = catalog.map((p) => {
    const status = statuses[p.id] ?? 'unknown';
    const done = status === 'granted' || (status === 'unknown' && opened.includes(p.id));
    return { ...p, status, done };
  });

  const requiredLeft = rows.filter((r) => r.required && !r.done).length;
  const doneCount = rows.filter((r) => r.done).length;

  return { rows, request, requiredLeft, doneCount, total: rows.length };
}
