export const COACH_COMMENT_CATEGORIES = ['Line', 'Pace', 'Approach', 'Jump Shape'] as const;

export type CoachCommentCategory = (typeof COACH_COMMENT_CATEGORIES)[number];
export type CoachCommentFilter = 'open' | 'resolved' | 'all';

export interface CoachCommentReply {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  pending?: boolean;
  mentions?: string[];
}

export interface CoachCollaborationComment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  pending?: boolean;
  category?: CoachCommentCategory;
  mentions?: string[];
  resolved?: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  replies?: CoachCommentReply[];
}

export const DEFAULT_COACH_COMMENT_CATEGORY: CoachCommentCategory = 'Line';

const MENTION_PATTERN = /(?:^|\s)@([A-Za-z0-9][A-Za-z0-9._-]*)/g;

export const extractCoachMentions = (text = ''): string[] => {
  const mentions: string[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = MENTION_PATTERN.exec(text)) !== null) {
    const mention = match[1].trim().replace(/[.,!?;:]+$/, '');
    const key = mention.toLowerCase();

    if (!mention || seen.has(key)) {
      continue;
    }

    seen.add(key);
    mentions.push(mention);
  }

  return mentions;
};

export const normalizeCoachReply = (reply: CoachCommentReply): CoachCommentReply => ({
  ...reply,
  mentions: Array.isArray(reply.mentions) ? reply.mentions : extractCoachMentions(reply.text),
});

export const normalizeCoachComment = <T extends CoachCollaborationComment>(
  comment: T,
): T & {
  category: CoachCommentCategory;
  mentions: string[];
  resolved: boolean;
  replies: CoachCommentReply[];
} => ({
  ...comment,
  category: COACH_COMMENT_CATEGORIES.includes(comment.category as CoachCommentCategory)
    ? (comment.category as CoachCommentCategory)
    : DEFAULT_COACH_COMMENT_CATEGORY,
  mentions: Array.isArray(comment.mentions) ? comment.mentions : extractCoachMentions(comment.text),
  resolved: Boolean(comment.resolved),
  replies: Array.isArray(comment.replies) ? comment.replies.map(normalizeCoachReply) : [],
});

export const normalizeCoachComments = <T extends CoachCollaborationComment>(
  comments: T[] = [],
) => comments.map(normalizeCoachComment);

const commentSignature = (comment: CoachCollaborationComment) =>
  `${comment.author || ''}|${comment.createdAt || ''}|${comment.text || ''}`.toLowerCase();

export const mergeCoachCommentWithServer = (
  localComment: CoachCollaborationComment,
  serverComment?: Partial<CoachCollaborationComment> | null,
): CoachCollaborationComment => {
  if (!serverComment) {
    return {
      ...normalizeCoachComment(localComment),
      pending: false,
    };
  }

  const normalizedLocal = normalizeCoachComment(localComment);

  return {
    ...normalizedLocal,
    ...serverComment,
    id: serverComment.id || normalizedLocal.id,
    text: serverComment.text || normalizedLocal.text,
    author: serverComment.author || normalizedLocal.author,
    createdAt: serverComment.createdAt || normalizedLocal.createdAt,
    category: serverComment.category || normalizedLocal.category,
    mentions: Array.isArray(serverComment.mentions) ? serverComment.mentions : normalizedLocal.mentions,
    resolved:
      typeof serverComment.resolved === 'boolean'
        ? serverComment.resolved
        : normalizedLocal.resolved,
    resolvedAt: serverComment.resolvedAt || normalizedLocal.resolvedAt,
    resolvedBy: serverComment.resolvedBy || normalizedLocal.resolvedBy,
    replies: Array.isArray(serverComment.replies)
      ? serverComment.replies.map(normalizeCoachReply)
      : normalizedLocal.replies.map(reply => ({ ...reply, pending: false })),
    pending: false,
  };
};

export const mergeCoachCommentsWithLocalMetadata = (
  serverComments: CoachCollaborationComment[] = [],
  localComments: CoachCollaborationComment[] = [],
): CoachCollaborationComment[] => {
  const normalizedLocal = normalizeCoachComments(localComments);

  if (!serverComments.length) {
    return normalizedLocal;
  }

  const consumedLocalIds = new Set<string>();
  const consumedLocalSignatures = new Set<string>();

  const merged = serverComments.map(serverComment => {
    const matchingLocal =
      normalizedLocal.find(localComment => localComment.id === serverComment.id) ||
      normalizedLocal.find(localComment => commentSignature(localComment) === commentSignature(serverComment));

    if (matchingLocal) {
      consumedLocalIds.add(matchingLocal.id);
      consumedLocalSignatures.add(commentSignature(matchingLocal));
      return mergeCoachCommentWithServer(matchingLocal, serverComment);
    }

    return normalizeCoachComment(serverComment);
  });

  const localOnlyComments = normalizedLocal.filter(
    localComment =>
      !consumedLocalIds.has(localComment.id) &&
      !consumedLocalSignatures.has(commentSignature(localComment)),
  );

  return [...merged, ...localOnlyComments];
};

export const hasPendingCoachComments = (comments: CoachCollaborationComment[] = []) =>
  normalizeCoachComments(comments).some(
    comment => Boolean(comment.pending) || comment.replies.some(reply => Boolean(reply.pending)),
  );

export const getCoachCommentTotals = (comments: CoachCollaborationComment[] = []) =>
  normalizeCoachComments(comments).reduce(
    (totals, comment) => {
      const threadCount = 1 + comment.replies.length;

      return {
        total: totals.total + threadCount,
        open: totals.open + (comment.resolved ? 0 : threadCount),
        resolved: totals.resolved + (comment.resolved ? threadCount : 0),
      };
    },
    { total: 0, open: 0, resolved: 0 },
  );
