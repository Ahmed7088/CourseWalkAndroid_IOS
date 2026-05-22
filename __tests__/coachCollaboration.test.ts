import {
  extractCoachMentions,
  getCoachCommentTotals,
  mergeCoachCommentsWithLocalMetadata,
  normalizeCoachComments,
} from '../app/utils/coachCollaboration';

describe('coach collaboration helpers', () => {
  it('extracts unique free-text mentions case-insensitively', () => {
    expect(extractCoachMentions('Check @CoachUmair then ask @coachumair and @Rider_2.')).toEqual([
      'CoachUmair',
      'Rider_2',
    ]);
  });

  it('normalizes legacy comments with safe defaults', () => {
    const [comment] = normalizeCoachComments([
      {
        id: 'legacy-1',
        text: 'Legacy note for @Coach.',
        author: 'Coach A',
        createdAt: '2026-01-01T10:00:00.000Z',
      },
    ]);

    expect(comment.category).toBe('Line');
    expect(comment.resolved).toBe(false);
    expect(comment.mentions).toEqual(['Coach']);
    expect(comment.replies).toEqual([]);
  });

  it('counts total and open comments including replies', () => {
    expect(
      getCoachCommentTotals([
        {
          id: 'comment-1',
          text: 'Open root',
          author: 'Coach A',
          createdAt: '2026-01-01T10:00:00.000Z',
          replies: [
            {
              id: 'reply-1',
              text: 'Open reply',
              author: 'Rider B',
              createdAt: '2026-01-01T10:05:00.000Z',
            },
          ],
        },
        {
          id: 'comment-2',
          text: 'Resolved root',
          author: 'Coach A',
          createdAt: '2026-01-01T11:00:00.000Z',
          resolved: true,
          replies: [
            {
              id: 'reply-2',
              text: 'Resolved reply',
              author: 'Rider B',
              createdAt: '2026-01-01T11:05:00.000Z',
            },
          ],
        },
      ]),
    ).toEqual({ total: 4, open: 2, resolved: 2 });
  });

  it('preserves local collaboration metadata when server comments are simpler', () => {
    const merged = mergeCoachCommentsWithLocalMetadata(
      [
        {
          id: 'server-1',
          text: 'Improve the turn',
          author: 'Coach A',
          createdAt: '2026-01-01T10:00:00.000Z',
        },
      ],
      [
        {
          id: 'server-1',
          text: 'Improve the turn',
          author: 'Coach A',
          createdAt: '2026-01-01T10:00:00.000Z',
          category: 'Approach',
          mentions: ['Rider'],
          resolved: true,
          resolvedBy: 'Coach A',
          resolvedAt: '2026-01-01T11:00:00.000Z',
          replies: [
            {
              id: 'reply-1',
              text: 'Adjusted it @Coach',
              author: 'Rider',
              createdAt: '2026-01-01T10:10:00.000Z',
              pending: true,
            },
          ],
        },
      ],
    );

    expect(merged[0]).toMatchObject({
      id: 'server-1',
      category: 'Approach',
      mentions: ['Rider'],
      resolved: true,
      resolvedBy: 'Coach A',
    });
    expect(merged[0].replies?.[0]).toMatchObject({
      id: 'reply-1',
      pending: false,
      mentions: ['Coach'],
    });
  });
});
