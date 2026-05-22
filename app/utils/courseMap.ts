export type CourseMapLine = 'Straight' | 'Broken' | 'Bend';

export type CourseMapObstacle = {
  id?: string;
  fenceType: string;
  strides: string;
  line: string;
  riderNotes: string;
  number?: number;
  x?: number;
  y?: number;
  rotation?: number;
  scale?: number;
  color?: string;
  connectedToNext?: boolean;
  mapNote?: string;
};

const DEFAULT_COLORS = ['#F7B84B', '#61A5C2', '#7CC58A', '#E17760', '#A78BFA'];
const URI_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const VIDEO_EXTENSION_PATTERN = /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)$/i;

export const resolveCourseMapBackgroundUri = (uri?: string) => {
  if (!uri || VIDEO_EXTENSION_PATTERN.test(uri)) {
    return undefined;
  }

  return URI_SCHEME_PATTERN.test(uri) ? uri : `file://${uri}`;
};

export const createCourseMapId = () =>
  `map_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const toFiniteNumber = (value: unknown) => {
  const next = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(next) ? next : undefined;
};

const autoPosition = (index: number, total: number) => {
  const columns = Math.max(2, Math.ceil(Math.sqrt(Math.max(total, 1))));
  const row = Math.floor(index / columns);
  const col = index % columns;
  const xStep = 72 / Math.max(columns - 1, 1);
  const yStep = 56 / Math.max(Math.ceil(total / columns) - 1, 1);

  return {
    x: clamp(14 + col * xStep, 8, 92),
    y: clamp(20 + row * yStep, 12, 88),
  };
};

export const normalizeCourseMapObstacles = (
  obstacles: CourseMapObstacle[] = [],
): CourseMapObstacle[] => {
  return obstacles.map((obstacle, index) => {
    const fallback = autoPosition(index, obstacles.length);
    const number = toFiniteNumber(obstacle.number) ?? index + 1;
    const x = toFiniteNumber(obstacle.x);
    const y = toFiniteNumber(obstacle.y);
    const rotation = toFiniteNumber(obstacle.rotation);
    const scale = toFiniteNumber(obstacle.scale);

    return {
      ...obstacle,
      id: obstacle.id || createCourseMapId(),
      number,
      x: x !== undefined ? clamp(x, 5, 95) : fallback.x,
      y: y !== undefined ? clamp(y, 8, 92) : fallback.y,
      rotation: rotation !== undefined ? rotation : 0,
      scale: scale !== undefined ? clamp(scale, 0.75, 1.4) : 1,
      color: obstacle.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
      connectedToNext: obstacle.connectedToNext ?? index < obstacles.length - 1,
      line: obstacle.line || 'Straight',
      riderNotes: obstacle.riderNotes || '',
      strides: obstacle.strides || 'N/A',
      fenceType: obstacle.fenceType || 'Vertical',
    };
  });
};

export const renumberCourseMapObstacles = (
  obstacles: CourseMapObstacle[],
): CourseMapObstacle[] =>
  obstacles.map((obstacle, index) => ({
    ...obstacle,
    number: index + 1,
    connectedToNext: obstacle.connectedToNext ?? index < obstacles.length - 1,
  }));

export const hasCourseMapLayout = (obstacles: CourseMapObstacle[] = []) =>
  obstacles.some(
    obstacle =>
      toFiniteNumber(obstacle.x) !== undefined &&
      toFiniteNumber(obstacle.y) !== undefined,
  );

export const buildCourseMapObstacle = (
  fenceType: string,
  index: number,
  total: number,
): CourseMapObstacle => {
  const position = autoPosition(index, total);

  return {
    id: createCourseMapId(),
    fenceType,
    strides: 'N/A',
    line: 'Straight',
    riderNotes: '',
    number: index + 1,
    x: position.x,
    y: position.y,
    rotation: 0,
    scale: 1,
    color: DEFAULT_COLORS[index % DEFAULT_COLORS.length],
    connectedToNext: index < total - 1,
  };
};
