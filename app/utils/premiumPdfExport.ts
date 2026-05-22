import * as QRCode from 'qrcode';

import {
  getCoachCommentTotals,
  normalizeCoachComments,
  type CoachCollaborationComment,
} from './coachCollaboration';
import {
  buildAnnotatedImagePdfHtml,
  buildVideoAnnotationSummaryHtml,
  type MediaAnnotationLayer,
  type MediaAnnotationMark,
} from './mediaAnnotations';
import {
  normalizeCourseMapObstacles,
  type CourseMapObstacle,
} from './courseMap';
import {
  formatTrainingDiaryDate,
  formatTrainingDiaryTime,
  type TrainingDiaryAttempt,
} from './trainingDiary';

export type PremiumPdfCourse = {
  _id?: string;
  name?: string;
  date?: string;
  venue?: string;
  courseDesigner?: string;
  courseImage?: string;
  timeAllowed?: string;
  obstacles?: CourseMapObstacle[];
  reviewComments?: Array<Partial<CoachCollaborationComment> | unknown>;
};

export type PremiumPdfMediaType = 'image' | 'video' | 'none';

export type PremiumPdfCourseInput = {
  course: PremiumPdfCourse;
  logoBase64?: string;
  preparedBy?: string;
  mediaUri?: string;
  mediaType?: PremiumPdfMediaType;
  imageAnnotationMarks?: MediaAnnotationMark[];
  mediaAnnotationLayers?: MediaAnnotationLayer[];
  mapObstacles?: CourseMapObstacle[];
  coachComments?: Array<Partial<CoachCollaborationComment> | unknown>;
  trainingDiaryAttempts?: TrainingDiaryAttempt[];
  includeQrCode?: boolean;
  includeSignatureBlock?: boolean;
  generatedAt?: Date;
};

const PUBLIC_COURSE_BASE_URL = 'https://coursewalk.inovat8.com/courses';
const VIDEO_EXTENSION_PATTERN = /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)(\?.*)?$/i;

export const escapePremiumPdfHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const cleanText = (value: unknown, fallback = 'Not set') => {
  const text = String(value ?? '').trim();
  return text || fallback;
};

const formatPdfDate = (value?: string | Date, fallback = 'Not set') => {
  if (!value) return fallback;
  const timestamp = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return cleanText(value, fallback);

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatPdfDateTime = (value: Date) =>
  value.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const safeCourseId = (courseId?: string) => {
  const id = cleanText(courseId, 'local-course');
  return encodeURIComponent(id);
};

export const buildCourseQrUrl = (courseId?: string) =>
  `${PUBLIC_COURSE_BASE_URL}/${safeCourseId(courseId)}`;

export const buildCourseQrDataUrl = (courseId?: string) => {
  const qrUrl = buildCourseQrUrl(courseId);
  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: 'M' });
  const moduleSize = 8;
  const margin = 4;
  const totalModules = qr.modules.size + margin * 2;
  const totalSize = totalModules * moduleSize;
  const modules: string[] = [];

  for (let row = 0; row < qr.modules.size; row += 1) {
    for (let col = 0; col < qr.modules.size; col += 1) {
      if (!qr.modules.get(row, col)) continue;
      modules.push(
        `<rect x="${(col + margin) * moduleSize}" y="${(row + margin) * moduleSize}" width="${moduleSize}" height="${moduleSize}" />`,
      );
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}"><rect width="${totalSize}" height="${totalSize}" fill="#fff"/><g fill="#101114">${modules.join('')}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const getMediaType = (
  mediaUri?: string,
  mediaType?: PremiumPdfMediaType,
): PremiumPdfMediaType => {
  if (mediaType) return mediaType;
  if (!mediaUri) return 'none';
  return VIDEO_EXTENSION_PATTERN.test(mediaUri) ? 'video' : 'image';
};

const renderHeroMetric = (label: string, value: string | number) => `
  <div class="hero-metric">
    <span>${escapePremiumPdfHtml(label)}</span>
    <strong>${escapePremiumPdfHtml(value)}</strong>
  </div>
`;

const renderMediaSection = ({
  mediaUri,
  mediaType,
  imageAnnotationMarks,
  mediaAnnotationLayers,
}: {
  mediaUri?: string;
  mediaType: PremiumPdfMediaType;
  imageAnnotationMarks?: MediaAnnotationMark[];
  mediaAnnotationLayers?: MediaAnnotationLayer[];
}) => {
  if (!mediaUri || mediaType === 'none') {
    return `
      <section class="sheet-section media-section">
        <div class="section-heading">
          <span>Course Media</span>
          <strong>No media attached</strong>
        </div>
        <div class="empty-box">Attach an image or video to include a course reference in this section.</div>
      </section>
    `;
  }

  if (mediaType === 'video') {
    return `
      <section class="sheet-section media-section">
        <div class="section-heading">
          <span>Course Video</span>
          <strong>Linked reference</strong>
        </div>
        <div class="video-card">
          <p>Video exports keep the original media link and list timestamped annotation stills.</p>
          <a href="${escapePremiumPdfHtml(mediaUri)}">${escapePremiumPdfHtml(mediaUri)}</a>
        </div>
        ${buildVideoAnnotationSummaryHtml(mediaAnnotationLayers || [])}
      </section>
    `;
  }

  return `
    <section class="sheet-section media-section">
      <div class="section-heading">
        <span>Course Image</span>
        <strong>${(imageAnnotationMarks || []).length} annotation${(imageAnnotationMarks || []).length === 1 ? '' : 's'}</strong>
      </div>
      ${buildAnnotatedImagePdfHtml(mediaUri, imageAnnotationMarks || [])}
    </section>
  `;
};

const renderCourseMap = (obstacles: CourseMapObstacle[]) => {
  if (!obstacles.length) {
    return `
      <section class="sheet-section">
        <div class="section-heading">
          <span>Course Map</span>
          <strong>No mapped fences</strong>
        </div>
        <div class="empty-box">Build an interactive map to print obstacle positions here.</div>
      </section>
    `;
  }

  const connectors = obstacles
    .map((item, index) => {
      const next = obstacles[index + 1];
      if (!next || item.connectedToNext === false) return '';
      const dx = (next.x || 0) - (item.x || 0);
      const dy = (next.y || 0) - (item.y || 0);
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      return `<div class="map-connector" style="left:${item.x}%; top:${item.y}%; width:${length}%; transform: rotate(${angle}deg);"></div>`;
    })
    .join('');

  const points = obstacles
    .map(
      item => `
        <div class="map-point" style="left:${item.x}%; top:${item.y}%; transform: translate(-50%, -50%) rotate(${item.rotation || 0}deg); border-color:${escapePremiumPdfHtml(item.color || '#F7B84B')};">
          <strong>${escapePremiumPdfHtml(item.number || '')}</strong>
          <span>${escapePremiumPdfHtml(item.fenceType)}</span>
        </div>
      `,
    )
    .join('');

  return `
    <section class="sheet-section">
      <div class="section-heading">
        <span>Competition Course Map</span>
        <strong>${obstacles.length} fence${obstacles.length === 1 ? '' : 's'}</strong>
      </div>
      <div class="course-map">${connectors}${points}</div>
    </section>
  `;
};

const renderObstacleTable = (obstacles: CourseMapObstacle[]) => `
  <section class="sheet-section">
    <div class="section-heading">
      <span>Obstacle Table</span>
      <strong>Fence plan</strong>
    </div>
    <table class="obstacle-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Fence Type</th>
          <th>Strides</th>
          <th>Line</th>
          <th>Rider Notes</th>
          <th>Map Notes</th>
        </tr>
      </thead>
      <tbody>
        ${
          obstacles.length
            ? obstacles
                .map(
                  item => `
                    <tr>
                      <td>${escapePremiumPdfHtml(item.number || '')}</td>
                      <td>${escapePremiumPdfHtml(cleanText(item.fenceType, 'Vertical'))}</td>
                      <td>${escapePremiumPdfHtml(cleanText(item.strides, 'N/A'))}</td>
                      <td>${escapePremiumPdfHtml(cleanText(item.line, 'Straight'))}</td>
                      <td>${escapePremiumPdfHtml(cleanText(item.riderNotes, '-'))}</td>
                      <td>${escapePremiumPdfHtml(cleanText(item.mapNote, '-'))}</td>
                    </tr>
                  `,
                )
                .join('')
            : '<tr><td colspan="6">No obstacles have been added yet.</td></tr>'
        }
      </tbody>
    </table>
  </section>
`;

const renderMentionList = (mentions: string[] = []) => {
  if (!mentions.length) return '';
  return `<div class="mention-row">${mentions
    .map(mention => `<span>@${escapePremiumPdfHtml(mention)}</span>`)
    .join('')}</div>`;
};

type NormalizedCoachComment = ReturnType<typeof normalizeCoachComments<CoachCollaborationComment>>[number];

const renderCoachComments = (comments: NormalizedCoachComment[]) => {
  if (!comments.length) {
    return `
      <section class="sheet-section">
        <div class="section-heading">
          <span>Coach Comments</span>
          <strong>No feedback yet</strong>
        </div>
        <div class="empty-box">Coach feedback, replies, mentions, and resolved notes will print here.</div>
      </section>
    `;
  }

  return `
    <section class="sheet-section">
      <div class="section-heading">
        <span>Coach Comments</span>
        <strong>${comments.length} thread${comments.length === 1 ? '' : 's'}</strong>
      </div>
      ${comments
        .map(comment => {
          const replies = comment.replies || [];

          return `
            <article class="comment-card ${comment.resolved ? 'resolved' : 'open'}">
              <div class="comment-meta-row">
                <div>
                  <strong>${escapePremiumPdfHtml(cleanText(comment.author, 'Coach'))}</strong>
                  <span>${escapePremiumPdfHtml(formatPdfDate(comment.createdAt, 'Just now'))}</span>
                </div>
                <div class="comment-badges">
                  <span>${escapePremiumPdfHtml(comment.category || 'Line')}</span>
                  <span>${comment.resolved ? 'Resolved' : 'Open'}</span>
                  ${comment.pending ? '<span>Pending</span>' : ''}
                </div>
              </div>
              <p>${escapePremiumPdfHtml(comment.text)}</p>
              ${renderMentionList(comment.mentions)}
              ${
                replies.length
                  ? `<div class="reply-list">${replies
                      .map(
                        reply => `
                          <div class="reply-card">
                            <strong>${escapePremiumPdfHtml(cleanText(reply.author, 'Coach'))}</strong>
                            <span>${escapePremiumPdfHtml(formatPdfDate(reply.createdAt, 'Just now'))}${reply.pending ? ' | Pending' : ''}</span>
                            <p>${escapePremiumPdfHtml(reply.text)}</p>
                            ${renderMentionList(reply.mentions)}
                          </div>
                        `,
                      )
                      .join('')}</div>`
                  : ''
              }
            </article>
          `;
        })
        .join('')}
    </section>
  `;
};

const renderTrainingDiary = (attempts: TrainingDiaryAttempt[] = []) => {
  if (!attempts.length) {
    return `
      <section class="sheet-section">
        <div class="section-heading">
          <span>Training Diary</span>
          <strong>No attempts logged</strong>
        </div>
        <div class="empty-box">Logged attempts, rider notes, improvements, and next work will print here.</div>
      </section>
    `;
  }

  const sorted = [...attempts].sort(
    (a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime(),
  );

  return `
    <section class="sheet-section">
      <div class="section-heading">
        <span>Training Diary</span>
        <strong>${sorted.length} attempt${sorted.length === 1 ? '' : 's'}</strong>
      </div>
      <table class="training-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time</th>
            <th>Faults</th>
            <th>Refusals</th>
            <th>Notes</th>
            <th>Improved</th>
            <th>Next Work</th>
          </tr>
        </thead>
        <tbody>
          ${sorted
            .map(
              attempt => `
                <tr>
                  <td>${escapePremiumPdfHtml(formatTrainingDiaryDate(attempt.attemptedAt))}</td>
                  <td>${escapePremiumPdfHtml(formatTrainingDiaryTime(attempt.actualTimeSeconds))}</td>
                  <td>${escapePremiumPdfHtml(attempt.faults)}</td>
                  <td>${escapePremiumPdfHtml(attempt.refusals)}</td>
                  <td>${escapePremiumPdfHtml(cleanText(attempt.notes, '-'))}</td>
                  <td>${escapePremiumPdfHtml(cleanText(attempt.improved, '-'))}</td>
                  <td>${escapePremiumPdfHtml(cleanText(attempt.nextWork, '-'))}</td>
                </tr>
              `,
            )
            .join('')}
        </tbody>
      </table>
    </section>
  `;
};

const renderSignatureBlock = (preparedBy: string, generatedAt: Date) => `
  <section class="sheet-section signature-section">
    <div class="section-heading">
      <span>Rider Notes & Sign-Off</span>
      <strong>${escapePremiumPdfHtml(formatPdfDateTime(generatedAt))}</strong>
    </div>
    <div class="notes-grid">
      <div class="notes-box">
        <strong>Rider notes</strong>
        <span></span><span></span><span></span>
      </div>
      <div class="notes-box">
        <strong>Official notes</strong>
        <span></span><span></span><span></span>
      </div>
    </div>
    <div class="signature-grid">
      <div><span></span><strong>Prepared by</strong><small>${escapePremiumPdfHtml(preparedBy)}</small></div>
      <div><span></span><strong>Rider signature</strong><small>Date</small></div>
      <div><span></span><strong>Coach signature</strong><small>Date</small></div>
    </div>
  </section>
`;

export const buildPremiumCoursePdfHtml = ({
  course,
  logoBase64,
  preparedBy = 'Course Walk',
  mediaUri,
  mediaType,
  imageAnnotationMarks = [],
  mediaAnnotationLayers = [],
  mapObstacles,
  coachComments,
  trainingDiaryAttempts = [],
  includeQrCode = true,
  includeSignatureBlock = true,
  generatedAt = new Date(),
}: PremiumPdfCourseInput) => {
  const normalizedObstacles = normalizeCourseMapObstacles(
    (mapObstacles !== undefined ? mapObstacles : course.obstacles) || [],
  );
  const normalizedComments = normalizeCoachComments(
    ((coachComments !== undefined ? coachComments : course.reviewComments) || []) as CoachCollaborationComment[],
  );
  const commentTotals = getCoachCommentTotals(normalizedComments);
  const courseName = cleanText(course.name, 'Untitled Course');
  const courseId = cleanText(course._id, 'local-course');
  const qrUrl = includeQrCode ? buildCourseQrUrl(course._id) : '';
  const qrDataUrl = includeQrCode ? buildCourseQrDataUrl(course._id) : '';
  const selectedMediaUri = mediaUri ?? course.courseImage ?? '';
  const selectedMediaType = getMediaType(selectedMediaUri, mediaType);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    @page { margin: 22px; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #f3f4f1;
      color: #101114;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 13px;
      line-height: 1.45;
    }
    .pdf-shell { background: #f3f4f1; padding: 0; }
    .cover-header {
      background: #09090a;
      color: #fff;
      border-radius: 22px;
      padding: 24px;
      position: relative;
      overflow: hidden;
    }
    .cover-header:after {
      content: "";
      position: absolute;
      right: -70px;
      top: -60px;
      width: 220px;
      height: 220px;
      border: 34px solid rgba(247,184,75,0.2);
      border-radius: 50%;
    }
    .brand-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      position: relative;
      z-index: 1;
    }
    .brand-lockup { display: flex; align-items: center; gap: 14px; }
    .brand-logo {
      width: 58px;
      height: 58px;
      object-fit: contain;
      border-radius: 16px;
      background: #fff;
      padding: 6px;
    }
    .brand-label { color: #f7b84b; font-size: 11px; letter-spacing: 1.8px; text-transform: uppercase; font-weight: 700; }
    h1 { margin: 10px 0 8px; font-size: 34px; line-height: 1.05; }
    .subtitle { margin: 0; color: #d9d9d9; max-width: 620px; }
    .qr-card {
      width: 168px;
      background: #fff;
      color: #101114;
      border-radius: 18px;
      padding: 12px;
      text-align: center;
      box-shadow: 0 12px 28px rgba(0,0,0,0.2);
    }
    .qr-card img { width: 118px; height: 118px; display: block; margin: 0 auto 8px; }
    .qr-card strong { display: block; font-size: 11px; }
    .qr-card span { display: block; color: #60636b; font-size: 9px; word-break: break-all; margin-top: 4px; }
    .hero-metrics {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      margin-top: 22px;
      position: relative;
      z-index: 1;
    }
    .hero-metric {
      background: rgba(255,255,255,0.09);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 16px;
      padding: 12px;
      min-height: 72px;
    }
    .hero-metric span { color: #b7b7b7; display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.8px; }
    .hero-metric strong { color: #fff; display: block; font-size: 16px; margin-top: 8px; }
    .sheet-section {
      background: #fff;
      border: 1px solid #e6e1d7;
      border-radius: 18px;
      padding: 18px;
      margin-top: 16px;
      page-break-inside: avoid;
    }
    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 14px;
      border-bottom: 1px solid #ebe7df;
      padding-bottom: 10px;
    }
    .section-heading span {
      color: #c9781b;
      font-weight: 700;
      letter-spacing: 1.4px;
      text-transform: uppercase;
      font-size: 10px;
    }
    .section-heading strong { color: #101114; font-size: 13px; }
    .media-img {
      display: block;
      width: 100%;
      max-height: 540px;
      object-fit: contain;
      border-radius: 16px;
      background: #101114;
    }
    .media-annotation-frame {
      position: relative;
      width: 100%;
      margin: 0 auto;
      page-break-inside: avoid;
    }
    .media-annotation-frame .annotated-media-img {
      width: 100%;
      max-height: 540px;
      object-fit: contain;
    }
    .media-annotation-svg {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      pointer-events: none;
    }
    .video-card {
      border-radius: 16px;
      background: #101114;
      color: #fff;
      padding: 18px;
    }
    .video-card p { margin: 0 0 8px; color: #d9d9d9; }
    .video-card a { color: #f7b84b; word-break: break-all; }
    .video-annotation-summary {
      margin-top: 12px;
      padding: 14px 16px;
      border: 1px solid #f7b84b;
      border-radius: 14px;
      background: #fff8e8;
    }
    .video-annotation-summary h3 { margin: 0 0 8px; }
    .video-annotation-summary ul { margin: 0; padding-left: 18px; }
    .course-map {
      position: relative;
      height: 430px;
      border-radius: 18px;
      overflow: hidden;
      border: 2px solid #101114;
      background:
        linear-gradient(90deg, rgba(16,17,20,0.09) 1px, transparent 1px),
        linear-gradient(rgba(16,17,20,0.09) 1px, transparent 1px),
        #f7f7f4;
      background-size: 62px 62px;
    }
    .map-connector {
      position: absolute;
      height: 4px;
      background: rgba(16,17,20,0.36);
      transform-origin: 0 50%;
      border-radius: 99px;
    }
    .map-point {
      position: absolute;
      width: 78px;
      min-height: 54px;
      background: #fff;
      border: 4px solid #f7b84b;
      border-radius: 16px;
      text-align: center;
      padding: 7px 6px;
      box-shadow: 0 10px 20px rgba(16,17,20,0.18);
    }
    .map-point strong { display: block; font-size: 18px; line-height: 1; }
    .map-point span { display: block; font-size: 9px; color: #60636b; margin-top: 4px; transform: rotate(0deg); }
    table { width: 100%; border-collapse: collapse; }
    th {
      background: #101114;
      color: #fff;
      font-size: 10px;
      letter-spacing: 0.6px;
      text-transform: uppercase;
    }
    th, td {
      border: 1px solid #ddd7ce;
      padding: 9px;
      vertical-align: top;
      text-align: left;
    }
    td:first-child, th:first-child { text-align: center; width: 42px; }
    tbody tr:nth-child(even) { background: #fbf7ef; }
    .comment-card {
      border: 1px solid #e6e1d7;
      border-radius: 16px;
      padding: 14px;
      margin-top: 10px;
    }
    .comment-card.resolved { background: #f6f6f2; }
    .comment-meta-row {
      display: flex;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 8px;
    }
    .comment-meta-row span { display: block; color: #60636b; font-size: 11px; margin-top: 2px; }
    .comment-badges { text-align: right; white-space: nowrap; }
    .comment-badges span,
    .mention-row span {
      display: inline-block;
      border-radius: 999px;
      padding: 4px 8px;
      margin-left: 4px;
      margin-bottom: 4px;
      background: #ffe0a3;
      color: #101114;
      font-size: 10px;
      font-weight: 700;
    }
    .reply-list { margin-top: 10px; border-left: 3px solid #f7b84b; padding-left: 10px; }
    .reply-card {
      background: #f7f7f4;
      border-radius: 12px;
      padding: 10px;
      margin-top: 8px;
    }
    .reply-card span { display: block; color: #60636b; font-size: 10px; margin-top: 2px; }
    .empty-box {
      border: 1px dashed #d9c6a2;
      border-radius: 14px;
      padding: 18px;
      color: #60636b;
      background: #fffaf0;
      text-align: center;
    }
    .notes-grid, .signature-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }
    .notes-box {
      border: 1px solid #e6e1d7;
      border-radius: 14px;
      padding: 12px;
      min-height: 120px;
    }
    .notes-box strong { display: block; margin-bottom: 12px; }
    .notes-box span {
      display: block;
      border-bottom: 1px solid #cfc7ba;
      height: 24px;
      margin-top: 8px;
    }
    .signature-grid {
      grid-template-columns: repeat(3, 1fr);
      margin-top: 18px;
    }
    .signature-grid div {
      min-height: 78px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }
    .signature-grid span { border-bottom: 2px solid #101114; display: block; margin-bottom: 8px; }
    .signature-grid strong { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; }
    .signature-grid small { color: #60636b; margin-top: 4px; }
    .footer-note {
      margin: 18px 4px 0;
      color: #60636b;
      font-size: 10px;
      text-align: center;
    }
  </style>
</head>
<body>
  <main class="pdf-shell">
    <section class="cover-header">
      <div class="brand-row">
        <div>
          <div class="brand-lockup">
            ${logoBase64 ? `<img class="brand-logo" src="${escapePremiumPdfHtml(logoBase64)}" alt="Course Walk logo"/>` : ''}
            <div>
              <div class="brand-label">Course Walk Competition Sheet</div>
              <h1>${escapePremiumPdfHtml(courseName)}</h1>
              <p class="subtitle">${escapePremiumPdfHtml(cleanText(course.venue, 'Venue not set'))} | ${escapePremiumPdfHtml(formatPdfDate(course.date))} | Designed by ${escapePremiumPdfHtml(cleanText(course.courseDesigner, 'Not set'))}</p>
            </div>
          </div>
        </div>
        ${includeQrCode ? `
          <div class="qr-card">
            <img src="${qrDataUrl}" alt="Course QR code"/>
            <strong>Scan for course</strong>
            <span>${escapePremiumPdfHtml(qrUrl)}</span>
          </div>
        ` : ''}
      </div>
      <div class="hero-metrics">
        ${renderHeroMetric('Course ID', courseId)}
        ${renderHeroMetric('Time Allowed', cleanText(course.timeAllowed))}
        ${renderHeroMetric('Obstacles', normalizedObstacles.length)}
        ${renderHeroMetric('Open Comments', commentTotals.open)}
        ${renderHeroMetric('Prepared', formatPdfDate(generatedAt))}
      </div>
    </section>

    ${renderMediaSection({
      mediaUri: selectedMediaUri,
      mediaType: selectedMediaType,
      imageAnnotationMarks,
      mediaAnnotationLayers,
    })}
    ${renderCourseMap(normalizedObstacles)}
    ${renderObstacleTable(normalizedObstacles)}
    ${renderTrainingDiary(trainingDiaryAttempts)}
    ${renderCoachComments(normalizedComments)}
    ${includeSignatureBlock ? renderSignatureBlock(preparedBy, generatedAt) : ''}
    <p class="footer-note">Generated by Course Walk. Verify measurements, fence positions, and event rules before riding.</p>
  </main>
</body>
</html>`;
};
