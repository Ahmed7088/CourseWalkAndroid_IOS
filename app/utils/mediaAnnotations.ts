import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DashboardCourse } from './courseDashboard';

export const MEDIA_ANNOTATIONS_STORAGE_KEY = 'coursewalk:mediaAnnotations';

export type MediaAnnotationTool = 'arrow' | 'circle' | 'number' | 'note';
export type MediaAnnotationType = 'image' | 'video';

export type MediaAnnotationTarget = {
  courseId?: string;
  courseFingerprint?: string;
  mediaUri: string;
  mediaType: MediaAnnotationType;
  videoTimestampSeconds?: number;
};

export type MediaAnnotationMark = {
  id: string;
  tool: MediaAnnotationTool;
  x: number;
  y: number;
  endX?: number;
  endY?: number;
  width?: number;
  height?: number;
  color: string;
  label?: string;
  text?: string;
  createdAt: string;
  updatedAt: string;
};

export type MediaAnnotationLayer = {
  id: string;
  target: MediaAnnotationTarget;
  marks: MediaAnnotationMark[];
  createdAt: string;
  updatedAt: string;
};

export type MediaAnnotationStore = Record<string, MediaAnnotationLayer[]>;

export type MediaAnnotationCounts = {
  total: number;
  image: number;
  video: number;
  timestamps: number[];
};

const URI_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const DEFAULT_COLOR = '#F7B84B';
const VIDEO_TIMESTAMP_TOLERANCE = 0.49;

const normalizeComparable = (value?: string | number | null) =>
  String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const createMediaAnnotationId = (prefix = 'annotation') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, value));

const toFiniteNumber = (value: unknown) => {
  const next = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(next) ? next : undefined;
};

const normalizeOptionalPercent = (value: unknown) => {
  const numberValue = toFiniteNumber(value);
  return numberValue === undefined ? undefined : clamp(numberValue);
};

const normalizeTimestamp = (value: unknown) => {
  const numberValue = toFiniteNumber(value);
  if (numberValue === undefined || numberValue < 0) return undefined;
  return Number(numberValue.toFixed(1));
};

const normalizeColor = (value: unknown) => {
  const next = String(value || '').trim();
  return next || DEFAULT_COLOR;
};

const normalizeMediaUri = (value?: string | null) => {
  const uri = String(value ?? '').trim();
  if (!uri) return '';
  return URI_SCHEME_PATTERN.test(uri) ? uri : `file://${uri}`;
};

const escapeHtml = (value?: string | number | null) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const resolveMediaAnnotationMediaUri = normalizeMediaUri;

export const createMediaAnnotationCourseFingerprint = (course?: DashboardCourse) => {
  const parts = [
    course?.name,
    course?.date,
    course?.venue,
    course?.courseDesigner,
  ].map(normalizeComparable);
  const hasValue = parts.some(Boolean);

  return hasValue ? `fingerprint:${parts.join('|')}` : undefined;
};

export const getMediaAnnotationCourseKeys = (course?: DashboardCourse) => {
  const keys: string[] = [];
  const courseId = course?._id ? String(course._id).trim() : '';
  const fingerprint = createMediaAnnotationCourseFingerprint(course);

  if (courseId) keys.push(`id:${courseId}`);
  if (fingerprint && !keys.includes(fingerprint)) keys.push(fingerprint);

  return keys;
};

export const createMediaAnnotationTarget = ({
  course,
  mediaUri,
  mediaType,
  videoTimestampSeconds,
}: {
  course?: DashboardCourse;
  mediaUri?: string;
  mediaType: MediaAnnotationType;
  videoTimestampSeconds?: number;
}): MediaAnnotationTarget => ({
  courseId: course?._id ? String(course._id) : undefined,
  courseFingerprint: createMediaAnnotationCourseFingerprint(course),
  mediaUri: normalizeMediaUri(mediaUri),
  mediaType,
  videoTimestampSeconds:
    mediaType === 'video' ? normalizeTimestamp(videoTimestampSeconds) ?? 0 : undefined,
});

export const formatMediaAnnotationTimestamp = (seconds?: number) => {
  const totalSeconds = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
};

const targetsMatch = (a: MediaAnnotationTarget, b: MediaAnnotationTarget) => {
  if (a.mediaType !== b.mediaType) return false;
  if (normalizeMediaUri(a.mediaUri) !== normalizeMediaUri(b.mediaUri)) return false;

  if (a.mediaType === 'video') {
    return (
      Math.abs((a.videoTimestampSeconds || 0) - (b.videoTimestampSeconds || 0)) <=
      VIDEO_TIMESTAMP_TOLERANCE
    );
  }

  return true;
};

const normalizeMark = (value: unknown): MediaAnnotationMark | undefined => {
  if (!isRecord(value)) return undefined;

  const tool = value.tool as MediaAnnotationTool;
  if (!['arrow', 'circle', 'number', 'note'].includes(tool)) return undefined;

  const x = normalizeOptionalPercent(value.x);
  const y = normalizeOptionalPercent(value.y);
  if (x === undefined || y === undefined) return undefined;

  const now = new Date().toISOString();
  const base: MediaAnnotationMark = {
    id: typeof value.id === 'string' && value.id ? value.id : createMediaAnnotationId('mark'),
    tool,
    x,
    y,
    color: normalizeColor(value.color),
    label: typeof value.label === 'string' ? value.label.trim() : undefined,
    text: typeof value.text === 'string' ? value.text.trim() : undefined,
    createdAt:
      typeof value.createdAt === 'string' && Number.isFinite(new Date(value.createdAt).getTime())
        ? value.createdAt
        : now,
    updatedAt:
      typeof value.updatedAt === 'string' && Number.isFinite(new Date(value.updatedAt).getTime())
        ? value.updatedAt
        : now,
  };

  if (tool === 'arrow') {
    base.endX = normalizeOptionalPercent(value.endX) ?? clamp(x + 16);
    base.endY = normalizeOptionalPercent(value.endY) ?? y;
  }

  if (tool === 'circle') {
    base.width = clamp(toFiniteNumber(value.width) ?? 18, 3, 100);
    base.height = clamp(toFiniteNumber(value.height) ?? base.width, 3, 100);
  }

  if (tool === 'number') {
    base.label = base.label || '1';
  }

  if (tool === 'note' && !base.text) {
    return undefined;
  }

  return base;
};

const normalizeTarget = (value: unknown): MediaAnnotationTarget | undefined => {
  if (!isRecord(value)) return undefined;
  const mediaType = value.mediaType === 'video' ? 'video' : value.mediaType === 'image' ? 'image' : undefined;
  const mediaUri = normalizeMediaUri(String(value.mediaUri || ''));
  if (!mediaType || !mediaUri) return undefined;

  return {
    courseId: typeof value.courseId === 'string' && value.courseId ? value.courseId : undefined,
    courseFingerprint:
      typeof value.courseFingerprint === 'string' && value.courseFingerprint
        ? value.courseFingerprint
        : undefined,
    mediaUri,
    mediaType,
    videoTimestampSeconds:
      mediaType === 'video' ? normalizeTimestamp(value.videoTimestampSeconds) ?? 0 : undefined,
  };
};

const normalizeLayer = (value: unknown): MediaAnnotationLayer | undefined => {
  if (!isRecord(value)) return undefined;
  const target = normalizeTarget(value.target);
  if (!target) return undefined;

  const now = new Date().toISOString();
  const marks = Array.isArray(value.marks)
    ? value.marks
        .map(normalizeMark)
        .filter((mark): mark is MediaAnnotationMark => Boolean(mark))
    : [];

  return {
    id: typeof value.id === 'string' && value.id ? value.id : createMediaAnnotationId('layer'),
    target,
    marks,
    createdAt:
      typeof value.createdAt === 'string' && Number.isFinite(new Date(value.createdAt).getTime())
        ? value.createdAt
        : now,
    updatedAt:
      typeof value.updatedAt === 'string' && Number.isFinite(new Date(value.updatedAt).getTime())
        ? value.updatedAt
        : now,
  };
};

export const loadMediaAnnotationStore = async (): Promise<MediaAnnotationStore> => {
  const raw = await AsyncStorage.getItem(MEDIA_ANNOTATIONS_STORAGE_KEY);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (!isRecord(parsed)) return {};

    return Object.entries(parsed).reduce<MediaAnnotationStore>((next, [key, value]) => {
      next[key] = Array.isArray(value)
        ? value
            .map(normalizeLayer)
            .filter((layer): layer is MediaAnnotationLayer => Boolean(layer))
        : [];
      return next;
    }, {});
  } catch {
    return {};
  }
};

export const saveMediaAnnotationStore = async (store: MediaAnnotationStore) => {
  await AsyncStorage.setItem(MEDIA_ANNOTATIONS_STORAGE_KEY, JSON.stringify(store));
};

export const getMediaAnnotationLayersForCourse = (
  course?: DashboardCourse,
  store: MediaAnnotationStore = {},
) => {
  const keys = getMediaAnnotationCourseKeys(course);
  const seen = new Set<string>();

  return keys
    .flatMap(key => store[key] || [])
    .filter(layer => {
      if (seen.has(layer.id)) return false;
      seen.add(layer.id);
      return true;
    });
};

export const getMediaAnnotationLayer = (
  course: DashboardCourse | undefined,
  target: Pick<MediaAnnotationTarget, 'mediaUri' | 'mediaType' | 'videoTimestampSeconds'>,
  store: MediaAnnotationStore = {},
) => {
  const normalizedTarget = createMediaAnnotationTarget({
    course,
    mediaUri: target.mediaUri,
    mediaType: target.mediaType,
    videoTimestampSeconds: target.videoTimestampSeconds,
  });

  return getMediaAnnotationLayersForCourse(course, store).find(layer =>
    targetsMatch(layer.target, normalizedTarget),
  );
};

export const getMediaAnnotationCounts = (
  layers: MediaAnnotationLayer[] = [],
): MediaAnnotationCounts => {
  const timestamps = new Set<number>();

  const counts = layers.reduce(
    (next, layer) => {
      const count = layer.marks.length;
      next.total += count;
      if (layer.target.mediaType === 'video') {
        next.video += count;
        timestamps.add(layer.target.videoTimestampSeconds || 0);
      } else {
        next.image += count;
      }
      return next;
    },
    { total: 0, image: 0, video: 0 },
  );

  return {
    ...counts,
    timestamps: Array.from(timestamps).sort((a, b) => a - b),
  };
};

const removeLayerFromStore = (store: MediaAnnotationStore, layerId: string) =>
  Object.entries(store).reduce<MediaAnnotationStore>((next, [key, layers]) => {
    next[key] = (layers || []).filter(layer => layer.id !== layerId);
    return next;
  }, {});

export const saveMediaAnnotationLayer = (
  course: DashboardCourse,
  layer: MediaAnnotationLayer,
  store: MediaAnnotationStore = {},
): MediaAnnotationStore => {
  const keys = getMediaAnnotationCourseKeys(course);
  if (!keys.length) {
    throw new Error('Course is required to save media annotations.');
  }

  const cleaned = removeLayerFromStore(store, layer.id);
  const normalizedLayer = normalizeLayer({
    ...layer,
    target: {
      ...layer.target,
      courseId: course?._id ? String(course._id) : layer.target.courseId,
      courseFingerprint:
        createMediaAnnotationCourseFingerprint(course) || layer.target.courseFingerprint,
    },
  });

  if (!normalizedLayer) {
    throw new Error('Unable to save invalid media annotation layer.');
  }

  return keys.reduce<MediaAnnotationStore>((next, key) => {
    next[key] = [...(next[key] || []), normalizedLayer];
    return next;
  }, cleaned);
};

export const upsertMediaAnnotationMark = ({
  course,
  target,
  mark,
  store = {},
  existingId,
}: {
  course: DashboardCourse;
  target: Pick<MediaAnnotationTarget, 'mediaUri' | 'mediaType' | 'videoTimestampSeconds'>;
  mark: Partial<MediaAnnotationMark> & Pick<MediaAnnotationMark, 'tool' | 'x' | 'y'>;
  store?: MediaAnnotationStore;
  existingId?: string;
}): { store: MediaAnnotationStore; layer: MediaAnnotationLayer; mark: MediaAnnotationMark } => {
  const normalizedTarget = createMediaAnnotationTarget({
    course,
    mediaUri: target.mediaUri,
    mediaType: target.mediaType,
    videoTimestampSeconds: target.videoTimestampSeconds,
  });
  const existingLayer = getMediaAnnotationLayer(course, normalizedTarget, store);
  const now = new Date().toISOString();
  const existingMark = existingId
    ? existingLayer?.marks.find(item => item.id === existingId)
    : undefined;
  const normalizedMark = normalizeMark({
    ...existingMark,
    ...mark,
    id: existingId || mark.id || createMediaAnnotationId('mark'),
    color: mark.color || existingMark?.color || DEFAULT_COLOR,
    createdAt: existingMark?.createdAt || now,
    updatedAt: now,
  });

  if (!normalizedMark) {
    throw new Error('Invalid media annotation mark.');
  }

  const layer: MediaAnnotationLayer = {
    id: existingLayer?.id || createMediaAnnotationId('layer'),
    target: normalizedTarget,
    createdAt: existingLayer?.createdAt || now,
    updatedAt: now,
    marks: existingLayer
      ? existingLayer.marks
          .filter(item => item.id !== normalizedMark.id)
          .concat(normalizedMark)
      : [normalizedMark],
  };

  return {
    store: saveMediaAnnotationLayer(course, layer, store),
    layer,
    mark: normalizedMark,
  };
};

export const deleteMediaAnnotationMark = (
  course: DashboardCourse,
  target: Pick<MediaAnnotationTarget, 'mediaUri' | 'mediaType' | 'videoTimestampSeconds'>,
  markId: string,
  store: MediaAnnotationStore = {},
) => {
  const layer = getMediaAnnotationLayer(course, target, store);
  if (!layer) return store;

  return saveMediaAnnotationLayer(
    course,
    {
      ...layer,
      marks: layer.marks.filter(mark => mark.id !== markId),
      updatedAt: new Date().toISOString(),
    },
    store,
  );
};

export const clearMediaAnnotationLayer = (
  course: DashboardCourse,
  target: Pick<MediaAnnotationTarget, 'mediaUri' | 'mediaType' | 'videoTimestampSeconds'>,
  store: MediaAnnotationStore = {},
) => {
  const layer = getMediaAnnotationLayer(course, target, store);
  if (!layer) return store;

  return saveMediaAnnotationLayer(
    course,
    {
      ...layer,
      marks: [],
      updatedAt: new Date().toISOString(),
    },
    store,
  );
};

export const buildMediaAnnotationSvg = (
  marks: MediaAnnotationMark[] = [],
  options: { width?: number; height?: number } = {},
) => {
  const width = options.width || 1000;
  const height = options.height || 700;
  const x = (value = 0) => (clamp(value) / 100) * width;
  const y = (value = 0) => (clamp(value) / 100) * height;
  const arrowHead = (x1: number, y1: number, x2: number, y2: number) => {
    const size = 34;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const left = angle + Math.PI * 0.82;
    const right = angle - Math.PI * 0.82;

    return [
      [x2, y2],
      [x2 + Math.cos(left) * size, y2 + Math.sin(left) * size],
      [x2 + Math.cos(right) * size, y2 + Math.sin(right) * size],
    ]
      .map(point => point.join(','))
      .join(' ');
  };

  const body = marks
    .map(mark => {
      const color = escapeHtml(mark.color || DEFAULT_COLOR);

      if (mark.tool === 'arrow') {
        const x1 = x(mark.x);
        const y1 = y(mark.y);
        const x2 = x(mark.endX);
        const y2 = y(mark.endY);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="8" stroke-linecap="round" /><polygon points="${arrowHead(x1, y1, x2, y2)}" fill="${color}" />`;
      }

      if (mark.tool === 'circle') {
        return `<ellipse cx="${x(mark.x)}" cy="${y(mark.y)}" rx="${(clamp(mark.width || 18) / 100) * width / 2}" ry="${(clamp(mark.height || mark.width || 18) / 100) * height / 2}" fill="none" stroke="${color}" stroke-width="8" />`;
      }

      if (mark.tool === 'number') {
        return `<g><circle cx="${x(mark.x)}" cy="${y(mark.y)}" r="30" fill="${color}" stroke="#101114" stroke-width="4" /><text x="${x(mark.x)}" y="${y(mark.y) + 11}" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#101114">${escapeHtml(mark.label || '')}</text></g>`;
      }

      return `<g><rect x="${x(mark.x)}" y="${y(mark.y)}" width="230" height="74" rx="18" fill="rgba(16,17,20,0.88)" stroke="${color}" stroke-width="4" /><text x="${x(mark.x) + 18}" y="${y(mark.y) + 45}" font-family="Arial" font-size="28" font-weight="700" fill="#fff">${escapeHtml(mark.text || '')}</text></g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${body}</svg>`;
};

export const buildAnnotatedImagePdfHtml = (
  imageUri: string,
  marks: MediaAnnotationMark[] = [],
) => {
  if (!marks.length) {
    return `<img class="media-img" src="${escapeHtml(imageUri)}" alt="Course Image"/>`;
  }

  return `
  <div class="media-annotation-frame">
    <img class="media-img annotated-media-img" src="${escapeHtml(imageUri)}" alt="Course Image"/>
    <div class="media-annotation-svg">
      ${buildMediaAnnotationSvg(marks)}
    </div>
  </div>`;
};

export const buildVideoAnnotationSummaryHtml = (layers: MediaAnnotationLayer[] = []) => {
  const videoLayers = layers
    .filter(layer => layer.target.mediaType === 'video' && layer.marks.length > 0)
    .sort((a, b) => (a.target.videoTimestampSeconds || 0) - (b.target.videoTimestampSeconds || 0));

  if (!videoLayers.length) return '';

  return `
  <div class="video-annotation-summary">
    <h3>Video Annotations</h3>
    <ul>
      ${videoLayers
        .map(
          layer =>
            `<li><strong>${formatMediaAnnotationTimestamp(layer.target.videoTimestampSeconds)}</strong> - ${layer.marks.length} annotation${layer.marks.length === 1 ? '' : 's'}</li>`,
        )
        .join('')}
    </ul>
  </div>`;
};
