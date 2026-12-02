'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Bell, Check, CheckCheck, ArrowRight } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDateTime } from '@/lib/utils';
import type { Notification } from '@/types/database';

export function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const [open, setOpen] = useState(false);
  const [unreadOverride, setUnreadOverride] = useState<number | null>(null);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const unread = unreadOverride ?? initialUnread;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications?limit=15', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as {
        notifications?: Notification[];
        unreadCount?: number;
      };
      if (Array.isArray(json.notifications)) setItems(json.notifications);
      if (typeof json.unreadCount === 'number') setUnreadOverride(json.unreadCount);
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpen = () => {
    setOpen(true);
    void loadNotifications();
  };

  const markAsRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadOverride((prev) => Math.max(0, (prev ?? initialUnread) - 1));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId: id }),
    }).catch(() => undefined);
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadOverride(0);
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => undefined);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : 'Open notifications'
        }
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-[#F8FAFC] transition-colors hover:border-[#7C3AED]/50 hover:bg-[#1B1B24]"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[11px] font-bold text-[#F8FAFC] tabular-nums shadow">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      <Drawer open={open} onClose={() => setOpen(false)} title="Notifications">
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            {unread > 0 ? `${unread} unread notifications` : 'All caught up'}
          </p>
          {unread > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#C4B5FD] hover:bg-white/5"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" aria-hidden="true" />}
            title="No notifications yet"
            description="Registration updates, team invites, match schedules, and official announcements will appear here."
          />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className={`rounded-xl border p-4 transition-colors ${
                  item.is_read
                    ? 'border-white/[0.06] bg-[#14141B]'
                    : 'border-[#7C3AED]/35 bg-[#1B1B24]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={item.is_read ? 'default' : 'purple'}>
                    {item.type.replace('_', ' ')}
                  </Badge>
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => void markAsRead(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#93C5FD] hover:text-[#F8FAFC]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Read
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{item.message}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#71717A] tabular-nums">
                  <span>{formatDateTime(item.created_at)}</span>
                  {item.link_url && (
                    <Link
                      href={item.link_url}
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
                    >
                      Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 border-t border-white/[0.08] pt-4">
          <ButtonLink
            href="/dashboard/notifications"
            variant="secondary"
            className="w-full"
            onClick={() => setOpen(false)}
          >
            View Notification Center
          </ButtonLink>
        </div>
      </Drawer>
    </>
  );
}
