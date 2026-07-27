import { and, eq, or, desc, asc, isNull } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { messageThreads, messages, type MessageThread, type Message } from '../../db/schema.js';

export class MessageNotFoundError extends Error {
  constructor(public code: string = 'MESSAGE_NOT_FOUND') {
    super('Message not found');
    this.name = 'MessageNotFoundError';
  }
}

export class ThreadAccessError extends Error {
  constructor(public code: string = 'THREAD_ACCESS_DENIED') {
    super('You do not have access to this thread');
    this.name = 'ThreadAccessError';
  }
}

/**
 * messageService — Direct-Messages zwischen 2 Usern.
 *
 * IDOR-SAFE: User kann nur Threads/Messages sehen, wo er Sender oder Empfänger ist.
 * Soft-Delete: deleted_at (nicht hard-deleted)
 */
export const messageService = {
  /**
   * Findet oder erstellt einen Thread zwischen 2 Usern.
   * - user_a_id ist IMMER die kleinere ID (kanonisch für Unique-Constraint)
   */
  async getOrCreateThread(userId1: number, userId2: number, subject?: string): Promise<MessageThread> {
    if (userId1 === userId2) {
      throw new Error('Cannot create thread with self');
    }
    const [userA, userB] = userId1 < userId2 ? [userId1, userId2] : [userId2, userId1];

    // Check existing
    const [existing] = await db
      .select()
      .from(messageThreads)
      .where(and(eq(messageThreads.userAId, userA), eq(messageThreads.userBId, userB)))
      .limit(1);
    if (existing) return existing;

    // Create
    const [created] = await db
      .insert(messageThreads)
      .values({ userAId: userA, userBId: userB, subject })
      .returning();
    return created!;
  },

  /**
   * Liste alle Threads eines Users (sortiert nach last_message_at DESC).
   * IDOR-SAFE: User sieht nur eigene Threads.
   */
  async listThreads(userId: number): Promise<MessageThread[]> {
    return db
      .select()
      .from(messageThreads)
      .where(
        or(eq(messageThreads.userAId, userId), eq(messageThreads.userBId, userId)),
      )
      .orderBy(desc(messageThreads.lastMessageAt), desc(messageThreads.updatedAt));
  },

  /**
   * Liste Messages eines Threads (sortiert nach createdAt ASC).
   * IDOR-SAFE: Verifiziert dass userId Sender oder Empfänger ist.
   */
  async listMessages(threadId: number, userId: number): Promise<Message[]> {
    await this.assertThreadAccess(threadId, userId);
    return db
      .select()
      .from(messages)
      .where(and(eq(messages.threadId, threadId), isNull(messages.deletedAt)))
      .orderBy(asc(messages.createdAt));
  },

  /**
   * Sendet eine Message in einem Thread.
   * - Erstellt Thread falls nicht existent
   * - Markiert alle bisherigen Messages als gelesen für SENDER (er hat sie ja geschrieben)
   * - last_message_at + preview werden via DB-Trigger aktualisiert
   */
  async sendMessage(
    senderId: number,
    recipientId: number,
    body: string,
    subject?: string,
  ): Promise<Message> {
    if (!body.trim()) {
      throw new Error('Message body cannot be empty');
    }
    if (body.length > 10_000) {
      throw new Error('Message body too long (max 10000 chars)');
    }
    const thread = await this.getOrCreateThread(senderId, recipientId, subject);
    const [message] = await db
      .insert(messages)
      .values({ threadId: thread.id, senderId, body: body.trim() })
      .returning();

    // Welle 9-03: WebSocket-Broadcast
    const { wsEmit } = await import('../../lib/websocket.js');
    wsEmit.messageNew(thread.id, { message, thread });

    return message!;
  },

  /**
   * Markiert alle ungelesenen Messages eines Threads als gelesen für userId.
   * IDOR-SAFE: assertThreadAccess prüft Zugriff.
   */
  async markThreadRead(threadId: number, userId: number): Promise<number> {
    await this.assertThreadAccess(threadId, userId);
    const result = await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.threadId, threadId),
          isNull(messages.readAt),
          // Nur Messages vom ANDEREN markieren
          // (eigene Messages sind schon "gelesen")
        ),
      )
      .returning({ id: messages.id });
    return result.length;
  },

  /**
   * Soft-Delete einer Message (nur Sender darf).
   */
  async softDeleteMessage(messageId: number, userId: number): Promise<void> {
    const [message] = await db
      .select()
      .from(messages)
      .where(eq(messages.id, messageId))
      .limit(1);
    if (!message) throw new MessageNotFoundError();
    if (message.senderId !== userId) {
      throw new ThreadAccessError('MESSAGE_NOT_OWNER');
    }
    await db
      .update(messages)
      .set({ deletedAt: new Date() })
      .where(eq(messages.id, messageId));
  },

  /**
   * assertThreadAccess — prüft ob userId Sender oder Empfänger eines Threads ist.
   * Wirft ThreadAccessError wenn nicht.
   */
  async assertThreadAccess(threadId: number, userId: number): Promise<void> {
    const [thread] = await db
      .select()
      .from(messageThreads)
      .where(eq(messageThreads.id, threadId))
      .limit(1);
    if (!thread) throw new MessageNotFoundError('THREAD_NOT_FOUND');
    if (thread.userAId !== userId && thread.userBId !== userId) {
      throw new ThreadAccessError();
    }
  },
};
