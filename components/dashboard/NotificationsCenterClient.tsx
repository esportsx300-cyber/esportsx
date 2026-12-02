'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bell, Check, CheckCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/utils';
import type { Notification } from '@/types/database';

export function NotificationsCenterClient({
  initialNotifications,
}: {
  initialNotifications: Notification[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<Notification[]>(initialNotifications);
  const [filterUnread, setFilterUnread] = useState(false);
  const [busy, setBusy] = useState(false);

  const unreadCount = items.filter((n) => !n.is_read).length;
  const displayed = filterUnread ? items.filter((n) => !n.is_read) : items;

  const markOne = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId: id }),
    });
    if (res.ok) {
      router.refresh();
    }
  };

  const markAll = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
        toast({ variant: 'success', title: 'All notifications marked read' });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#C4B5FD]">Activity Feed</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
            {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant={filterUnread ? 'primary' : 'secondary'}
            onClick={() => setFilterUnread((v) => !v)}
          >
            {filterUnread ? 'Showing Unread' : 'Filter Unread'}
          </Button>
          {unreadCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              loading={busy}
              onClick={markAll}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" aria-hidden="true" />}
          title={
            filterUnread
              ? 'No unread notifications'
              : 'Your notification inbox is empty'
          }
          description="Registration approvals, team invitations, schedule updates, and match results will appear here."
          ctaLabel="Browse Tournaments"
          ctaHref="/tournaments"
        />
      ) : (
        <ul className="space-y-3">
          {displayed.map((n) => (
            <li key={n.id}>
              <Card
                padding="md"
                className={
                  n.is_read
                    ? 'bg-[#14141B]'
                    : 'border-[#7C3AED]/40 bg-[#1B1B24]'
                }
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={n.is_read ? 'default' : 'purple'}>
                        {n.type.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-[#71717A] tabular-nums">
                        {formatDateTime(n.created_at)}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                      {n.title}
                    </h2>
                    <p className="text-sm text-[#A1A1AA]">{n.message}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {!n.is_read && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void markOne(n.id)}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark Read
                      </Button>
                    )}
                    {n.link_url && (
                      <Link
                        href={n.link_url}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#7C3AED]/15 px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:bg-[#7C3AED]/25"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
