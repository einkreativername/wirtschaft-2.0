import { describe, it, expect, beforeEach } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env['DATABASE_URL']) {
  process.env['DATABASE_URL'] = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, messageThreads, messages } = await import('../../../db/schema.js');
const { messageService, ThreadAccessError } = await import('../messageService.js');

async function cleanup() {
  await db.delete(messages);
  await db.delete(messageThreads);
  await db.delete(users).where(eq(users.email, 'msg-test1@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'msg-test2@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'msg-test3@wirtschaft.local'));
}

describe('messageService', () => {
  beforeEach(async () => {
    await cleanup();
  });

  it('creates a thread between two users', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();

    const thread = await messageService.getOrCreateThread(u1!.id, u2!.id, 'Hello');
    expect(thread.id).toBeDefined();
    expect(thread.subject).toBe('Hello');
    expect([thread.userAId, thread.userBId].sort()).toEqual([u1!.id, u2!.id].sort());
  });

  it('returns existing thread on second call (canonical pair order)', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();

    const t1 = await messageService.getOrCreateThread(u1!.id, u2!.id);
    // Reverse order should return same thread
    const t2 = await messageService.getOrCreateThread(u2!.id, u1!.id);
    expect(t1.id).toBe(t2.id);
  });

  it('throws when trying to create thread with self', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    await expect(messageService.getOrCreateThread(u1!.id, u1!.id)).rejects.toThrow(/self/i);
  });

  it('sends a message and updates thread last_message_at', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();

    const message = await messageService.sendMessage(u1!.id, u2!.id, 'Hallo!', 'Begrüßung');
    expect(message.body).toBe('Hallo!');
    expect(message.senderId).toBe(u1!.id);

    // Check thread was updated (via DB trigger)
    const [thread] = await db
      .select()
      .from(messageThreads)
      .where(eq(messageThreads.id, message.threadId))
      .limit(1);
    expect(thread?.lastMessageAt).toBeDefined();
    expect(thread?.lastMessagePreview).toContain('Hallo');
  });

  it('lists messages for thread (IDOR-safe)', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();
    const [u3] = await db
      .insert(users)
      .values({ email: 'msg-test3@wirtschaft.local' })
      .returning();

    await messageService.sendMessage(u1!.id, u2!.id, 'Hi');
    await messageService.sendMessage(u2!.id, u1!.id, 'Hi back');

    // u3 is not in the thread → access denied
    const thread = (await db.select().from(messageThreads).limit(1))[0]!;
    await expect(messageService.listMessages(thread.id, u3!.id)).rejects.toThrow(ThreadAccessError);

    // u1 + u2 should see both messages
    const u1View = await messageService.listMessages(thread.id, u1!.id);
    expect(u1View.length).toBe(2);
  });

  it('marks thread as read (only unread messages from other)', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();

    await messageService.sendMessage(u1!.id, u2!.id, 'msg 1');
    await messageService.sendMessage(u1!.id, u2!.id, 'msg 2');

    // u2 marks thread as read
    const thread = (await db.select().from(messageThreads).limit(1))[0]!;
    const marked = await messageService.markThreadRead(thread.id, u2!.id);
    expect(marked).toBe(2);
  });

  it('soft-deletes message (only sender can)', async () => {
    const [u1] = await db
      .insert(users)
      .values({ email: 'msg-test1@wirtschaft.local' })
      .returning();
    const [u2] = await db
      .insert(users)
      .values({ email: 'msg-test2@wirtschaft.local' })
      .returning();

    const message = await messageService.sendMessage(u1!.id, u2!.id, 'test');
    // u2 (not sender) cannot delete
    await expect(messageService.softDeleteMessage(message.id, u2!.id)).rejects.toThrow(
      /access|owner/i,
    );
    // u1 (sender) can delete
    await messageService.softDeleteMessage(message.id, u1!.id);
    // Verify it's gone from list
    const msgs = await messageService.listMessages(message.threadId, u1!.id);
    expect(msgs.length).toBe(0);
  });
});
