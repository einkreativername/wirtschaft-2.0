/**
 * MessagesPage (Welle 8 Plan 01)
 *
 * Layout:
 * - Mobile: List OR Detail
 * - Desktop (>=lg): List + Detail side-by-side
 *
 * Polling 10s via useThreads + useThreadMessages.
 */
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import {
  useThreads,
  useThreadMessages,
  useSendMessage,
  useMarkThreadRead,
  type MessageThread,
} from '@/lib/messages';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { format, formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

export function MessagesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const activeThreadId = params.get('thread') ? Number(params.get('thread')) : null;

  const { data: threadsData, isLoading: threadsLoading } = useThreads();
  const { data: messagesData, isLoading: messagesLoading } = useThreadMessages(activeThreadId);
  const send = useSendMessage();
  const markRead = useMarkThreadRead();

  const threads = threadsData?.threads ?? [];
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const messages = messagesData?.messages ?? [];
  // Primitive snapshot of unreadCount so the effect doesn't re-fire on every object-identity change
  const activeUnreadCount = activeThread?.unreadCount ?? 0;

  // Mark thread as read when opened
  useEffect(() => {
    if (activeThreadId && activeUnreadCount > 0) {
      markRead.mutate(activeThreadId);
    }
  }, [activeThreadId, activeUnreadCount, markRead]);

  function setThread(id: number | null) {
    const next = new URLSearchParams(params);
    if (id) next.set('thread', String(id));
    else next.delete('thread');
    setParams(next, { replace: true });
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      <h1 className="text-3xl font-bold mb-6">Nachrichten</h1>

      <div className="grid lg:grid-cols-3 gap-4 h-[calc(100vh-12rem)]">
        {/* Thread List */}
        <aside className={cn(
          'border rounded-lg overflow-y-auto',
          activeThreadId && 'hidden lg:block'
        )}>
          {threadsLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : threads.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground" data-testid="threads-empty">
              <span className="material-symbols-outlined text-4xl block mb-2">forum</span>
              <p className="text-sm">Noch keine Konversationen.</p>
              <p className="text-xs mt-1">Kontaktiere einen Producer von einer Produkt-Seite.</p>
            </div>
          ) : (
            <ul data-testid="threads-list">
              {threads.map((t) => (
                <ThreadListItem
                  key={t.id}
                  thread={t}
                  active={t.id === activeThreadId}
                  onClick={() => setThread(t.id)}
                />
              ))}
            </ul>
          )}
        </aside>

        {/* Chat View */}
        <section className={cn(
          'lg:col-span-2 border rounded-lg flex flex-col',
          !activeThreadId && 'hidden lg:flex'
        )}>
          {!activeThreadId ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <span className="material-symbols-outlined text-6xl block mb-3">chat</span>
                <p>Wähle eine Konversation aus.</p>
              </div>
            </div>
          ) : messagesLoading ? (
            <div className="p-4 space-y-3 flex-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : (
            <ChatView
              thread={activeThread!}
              messages={messages}
              currentUserId={user!.id}
              onSend={(body) => send.mutate({ recipientId: activeThread!.otherUser.id, body, threadId: activeThread!.id })}
              onBack={() => setThread(null)}
              isSending={send.isPending}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function ThreadListItem({ thread, active, onClick }: { thread: MessageThread; active: boolean; onClick: () => void }) {
  const name = [thread.otherUser.firstName, thread.otherUser.lastName].filter(Boolean).join(' ') || 'Anonym';
  return (
    <li>
      <button
        onClick={onClick}
        data-testid={`thread-${thread.id}`}
        className={cn(
          'w-full text-left p-3 border-b hover:bg-muted/50 transition-colors',
          active && 'bg-muted',
        )}
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold flex-shrink-0">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className={cn('font-medium truncate', thread.unreadCount > 0 && 'font-bold')}>{name}</h3>
              <span className="text-xs text-muted-foreground flex-shrink-0">
                {formatDistanceToNow(new Date(thread.lastMessageAt), { addSuffix: false, locale: de })}
              </span>
            </div>
            <p className={cn(
              'text-sm truncate',
              thread.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground',
            )}>
              {thread.lastMessagePreview || '—'}
            </p>
          </div>
          {thread.unreadCount > 0 && (
            <span
              data-testid={`unread-badge-${thread.id}`}
              className="bg-primary text-primary-foreground text-xs rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center flex-shrink-0"
            >
              {thread.unreadCount}
            </span>
          )}
        </div>
      </button>
    </li>
  );
}

function ChatView({
  thread, messages, currentUserId, onSend, onBack, isSending,
}: {
  thread: MessageThread;
  messages: Array<{ id: number; senderId: number; body: string; createdAt: string }>;
  currentUserId: number;
  onSend: (body: string) => void;
  onBack: () => void;
  isSending: boolean;
}) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const name = [thread.otherUser.firstName, thread.otherUser.lastName].filter(Boolean).join(' ') || 'Anonym';

  // Auto-scroll to bottom on new messages (skipped in test env where scrollTo is unavailable)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof el.scrollTo !== 'function') return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = input.trim();
    if (!body) return;
    onSend(body);
    setInput('');
  }

  return (
    <>
      {/* Header */}
      <div className="border-b p-3 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onBack}
          aria-label="Zurück"
          data-testid="chat-back"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </Button>
        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
          {name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="font-semibold" data-testid="chat-title">{name}</h2>
          <p className="text-xs text-muted-foreground">{thread.otherUser.email}</p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2" data-testid="chat-messages">
        {messages.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <span className="material-symbols-outlined text-4xl block mb-2">forum</span>
            <p className="text-sm">Noch keine Nachrichten. Schreib die erste!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                data-testid={`message-${m.id}`}
                className={cn('flex', isMe ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[70%] px-3 py-2 rounded-2xl',
                    isMe
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-muted rounded-bl-sm',
                  )}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={cn(
                    'text-[10px] mt-0.5',
                    isMe ? 'text-primary-foreground/70' : 'text-muted-foreground',
                  )}>
                    {format(new Date(m.createdAt), 'HH:mm', { locale: de })}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nachricht schreiben…"
          className="flex-1 h-9 px-3 rounded-md border border-input bg-background text-sm"
          disabled={isSending}
          data-testid="chat-input"
        />
        <Button type="submit" disabled={isSending || !input.trim()} data-testid="chat-send">
          <span className="material-symbols-outlined">send</span>
        </Button>
      </form>
    </>
  );
}
