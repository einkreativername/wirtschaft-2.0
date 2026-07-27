/**
 * NotificationBell (Welle 8 Plan 02)
 *
 * - Bell-Icon mit Unread-Badge (Polling 10s)
 * - Click öffnet Dropdown mit Notification-Liste
 * - Click auf Notification → markRead + navigate
 * - "Alle als gelesen markieren" Button
 */
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUnreadCount, useNotifications, useMarkRead, useMarkAllRead } from '@/lib/notifications';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';
import { cn } from '@/lib/cn';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { data: unreadData } = useUnreadCount();
  const { data: listData, isLoading } = useNotifications(1, false);
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const unreadCount = unreadData?.count ?? 0;
  const items = listData?.items ?? [];

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleClick = (n: { id: number; link: string | null }) => {
    markRead.mutate(n.id);
    if (n.link) {
      navigate(n.link);
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-md hover:bg-muted"
        aria-label={`Benachrichtigungen${unreadCount > 0 ? ` (${unreadCount} ungelesen)` : ''}`}
        data-testid="notification-bell"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unreadCount > 0 && (
          <span
            data-testid="notification-bell-badge"
            className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center font-bold"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-h-[80vh] overflow-y-auto bg-popover border border-border rounded-lg shadow-lg z-50"
          data-testid="notification-dropdown"
        >
          <div className="sticky top-0 bg-popover border-b p-3 flex items-center justify-between">
            <h3 className="font-semibold">Benachrichtigungen</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                data-testid="notifications-mark-all-read"
              >
                Alle gelesen
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground" data-testid="notifications-empty">
              <span className="material-symbols-outlined text-3xl block mb-2">notifications_off</span>
              <p className="text-sm">Keine Benachrichtigungen</p>
            </div>
          ) : (
            <ul data-testid="notifications-list">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => handleClick(n)}
                    data-testid={`notification-${n.id}`}
                    className={cn(
                      'w-full text-left p-3 border-b hover:bg-muted/50 transition-colors',
                      !n.readAt && 'bg-primary/5',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {n.icon && (
                        <span className="material-symbols-outlined text-primary flex-shrink-0">{n.icon}</span>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className={cn('text-sm truncate', !n.readAt && 'font-semibold')}>{n.title}</h4>
                          {!n.readAt && (
                            <span className="h-2 w-2 rounded-full bg-primary flex-shrink-0" aria-label="Ungelesen" />
                          )}
                        </div>
                        {n.body && <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.body}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: de })}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
