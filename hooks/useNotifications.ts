'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Notification } from '@/types/database';

async function fetchNotificationsData(): Promise<{
  notifications: Notification[];
  unreadCount: number;
} | null> {
  const res = await fetch('/api/notifications?limit=20', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    notifications?: Notification[];
    unreadCount?: number;
  };
  return {
    notifications: Array.isArray(json.notifications) ? json.notifications : [],
    unreadCount: typeof json.unreadCount === 'number' ? json.unreadCount : 0,
  };
}

export function useNotifications(enabled = true) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(enabled);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await fetchNotificationsData();
      if (data) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void fetchNotificationsData()
      .then((data) => {
        if (!cancelled && data) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { notifications, unreadCount, loading: enabled ? loading : false, refresh };
}
