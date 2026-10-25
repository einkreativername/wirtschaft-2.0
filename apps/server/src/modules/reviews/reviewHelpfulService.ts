/**
 * reviewHelpfulService (Welle 11 #11-8)
 *
 * User können Reviews als "hilfreich" marknen (1 Vote pro User pro Review).
 * - toggle: insert wenn nicht vorhanden, delete wenn vorhanden (idempotent)
 * - countForReview: Anzahl helpful-Votes für ein Review
 * - userHasVoted: hat der User das Review markiert?
 *
 * Owner einer Review kann die eigene Review nicht als hilfreich marknen
 * (BadRequestError) — verhindert Vote-Manipulation.
 */
import { and, count, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { reviewHelpfulVotes } from '../../db/schema.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../lib/error.js';
import { getReviewById } from './reviewService.js';

export interface HelpfulCount {
  helpful: number; // Anzahl helpful-Votes
  total: number;   // Anzahl hilfreich-fähiger Viewer (heute = helpful + 0, kann später um "X von Y fanden" erweitert werden)
}

export interface ToggleResult {
  helpful: boolean; // neuer State: User hat jetzt markiert (true) oder nicht (false)
  count: number;    // aktuelle Anzahl helpful-Votes für dieses Review
}

export async function toggleHelpful(reviewId: number, userId: number): Promise<ToggleResult> {
  // Review-Existenz prüfen
  const review = await getReviewById(reviewId).catch(() => null);
  if (!review) throw new NotFoundError(`Review ${reviewId} nicht gefunden`);

  // Owner kann eigene Review nicht markieren
  if (review.userId === userId) {
    throw new BadRequestError('Eigene Reviews können nicht als hilfreich markiert werden');
  }

  // Toggle: wenn Vote existiert → löschen, sonst einfügen
  const existing = await db
    .select({ id: reviewHelpfulVotes.id })
    .from(reviewHelpfulVotes)
    .where(
      and(
        eq(reviewHelpfulVotes.reviewId, reviewId),
        eq(reviewHelpfulVotes.userId, userId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    await db
      .delete(reviewHelpfulVotes)
      .where(eq(reviewHelpfulVotes.id, existing[0].id));
  } else {
    await db.insert(reviewHelpfulVotes).values({ reviewId, userId });
  }

  const countResult = await countHelpful(reviewId);
  return { helpful: !existing[0], count: countResult };
}

export async function countHelpful(reviewId: number): Promise<number> {
  const result = await db
    .select({ c: count() })
    .from(reviewHelpfulVotes)
    .where(eq(reviewHelpfulVotes.reviewId, reviewId));
  return Number(result[0]?.c ?? 0);
}

export async function userHasVoted(reviewId: number, userId: number): Promise<boolean> {
  const result = await db
    .select({ id: reviewHelpfulVotes.id })
    .from(reviewHelpfulVotes)
    .where(
      and(
        eq(reviewHelpfulVotes.reviewId, reviewId),
        eq(reviewHelpfulVotes.userId, userId),
      ),
    )
    .limit(1);
  return !!result[0];
}

export async function getHelpfulBulk(
  reviewIds: number[],
  userId: number | null,
): Promise<Map<number, { count: number; voted: boolean }>> {
  if (reviewIds.length === 0) return new Map();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL count
  const counts: any = await db.execute(sql`
    SELECT review_id, COUNT(*)::INTEGER AS c
    FROM wirtschaft2.review_helpful_votes
    WHERE review_id IN (${sql.join(reviewIds.map((id) => sql`${id}`), sql`, `)})
    GROUP BY review_id
  `);
  const countRows = Array.isArray(counts) ? counts : (counts.rows ?? []);
  const result = new Map<number, { count: number; voted: boolean }>();
  for (const id of reviewIds) {
    const found = countRows.find((r: { review_id: number | string; c: number }) => Number(r.review_id) === id);
    result.set(id, { count: found ? Number(found.c) : 0, voted: false });
  }
  if (userId) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL
    const votes: any = await db.execute(sql`
      SELECT review_id FROM wirtschaft2.review_helpful_votes
      WHERE user_id = ${userId} AND review_id IN (${sql.join(reviewIds.map((id) => sql`${id}`), sql`, `)})
    `);
    const voteRows = Array.isArray(votes) ? votes : (votes.rows ?? []);
    for (const r of voteRows) {
      const existing = result.get(Number(r.review_id));
      if (existing) existing.voted = true;
    }
  }
  return result;
}

// Re-export der ForbiddenError, damit Caller nicht mehrere Imports brauchen
export { ForbiddenError };
