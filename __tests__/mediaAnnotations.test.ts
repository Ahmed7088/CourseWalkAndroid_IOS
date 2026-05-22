import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  MEDIA_ANNOTATIONS_STORAGE_KEY,
  buildAnnotatedImagePdfHtml,
  buildMediaAnnotationSvg,
  buildVideoAnnotationSummaryHtml,
  clearMediaAnnotationLayer,
  deleteMediaAnnotationMark,
  formatMediaAnnotationTimestamp,
  getMediaAnnotationCounts,
  getMediaAnnotationLayer,
  getMediaAnnotationLayersForCourse,
  loadMediaAnnotationStore,
  saveMediaAnnotationStore,
  upsertMediaAnnotationMark,
} from '../app/utils/mediaAnnotations';

describe('media annotation helpers', () => {
  const course = {
    _id: 'course-1',
    name: 'Arena Course',
    date: '2026-06-01',
    venue: 'Arena A',
    courseDesigner: 'Coach Lee',
    courseImage: 'file://course.jpg',
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('loads malformed and valid stores safely', async () => {
    await AsyncStorage.setItem(MEDIA_ANNOTATIONS_STORAGE_KEY, '{bad json');
    await expect(loadMediaAnnotationStore()).resolves.toEqual({});

    const first = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.jpg', mediaType: 'image' },
      mark: { tool: 'number', x: 25, y: 35, label: '1', color: '#F7B84B' },
    });

    await saveMediaAnnotationStore(first.store);
    const loaded = await loadMediaAnnotationStore();
    expect(getMediaAnnotationLayersForCourse(course, loaded)).toHaveLength(1);
  });

  it('matches annotations by course id and fingerprint fallback', () => {
    const first = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: '/storage/emulated/0/course.jpg', mediaType: 'image' },
      mark: { tool: 'arrow', x: 10, y: 20, endX: 120, endY: -4, color: '#F7B84B' },
    });

    const remappedCourse = { ...course, _id: 'server-course-1' };
    const layer = getMediaAnnotationLayer(
      remappedCourse,
      { mediaUri: 'file:///storage/emulated/0/course.jpg', mediaType: 'image' },
      first.store,
    );

    expect(layer?.marks[0]).toMatchObject({
      tool: 'arrow',
      x: 10,
      y: 20,
      endX: 100,
      endY: 0,
    });
  });

  it('matches video layers by timestamp and counts annotation types', () => {
    const first = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.mp4', mediaType: 'video', videoTimestampSeconds: 14.04 },
      mark: { tool: 'circle', x: 50, y: 50, width: 24, height: 18, color: '#61A5C2' },
    });
    const second = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.mp4', mediaType: 'video', videoTimestampSeconds: 63 },
      mark: { tool: 'note', x: 40, y: 35, text: 'Open right rein', color: '#F7B84B' },
      store: first.store,
    });

    expect(
      getMediaAnnotationLayer(
        course,
        { mediaUri: 'file://course.mp4', mediaType: 'video', videoTimestampSeconds: 14.2 },
        second.store,
      )?.marks,
    ).toHaveLength(1);

    expect(getMediaAnnotationCounts(getMediaAnnotationLayersForCourse(course, second.store))).toEqual({
      total: 2,
      image: 0,
      video: 2,
      timestamps: [14, 63],
    });
  });

  it('updates, deletes, and clears marks without duplicating layers', () => {
    const first = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.jpg', mediaType: 'image' },
      mark: { tool: 'number', x: 20, y: 20, label: '1', color: '#F7B84B' },
    });
    const markId = first.mark.id;
    const updated = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.jpg', mediaType: 'image' },
      mark: { tool: 'number', x: 42, y: 44, label: '2', color: '#F7B84B' },
      store: first.store,
      existingId: markId,
    });

    expect(getMediaAnnotationLayer(course, { mediaUri: 'file://course.jpg', mediaType: 'image' }, updated.store)?.marks).toHaveLength(1);
    expect(updated.mark).toMatchObject({ id: markId, x: 42, y: 44, label: '2' });

    const deleted = deleteMediaAnnotationMark(
      course,
      { mediaUri: 'file://course.jpg', mediaType: 'image' },
      markId,
      updated.store,
    );
    expect(getMediaAnnotationLayer(course, { mediaUri: 'file://course.jpg', mediaType: 'image' }, deleted)?.marks).toHaveLength(0);

    const cleared = clearMediaAnnotationLayer(
      course,
      { mediaUri: 'file://course.jpg', mediaType: 'image' },
      deleted,
    );
    expect(getMediaAnnotationLayer(course, { mediaUri: 'file://course.jpg', mediaType: 'image' }, cleared)?.marks).toHaveLength(0);
  });

  it('generates PDF-safe overlay and timestamp summary HTML', () => {
    const first = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.jpg', mediaType: 'image' },
      mark: { tool: 'note', x: 18, y: 22, text: '<inside>', color: '#F7B84B' },
    });
    const video = upsertMediaAnnotationMark({
      course,
      target: { mediaUri: 'file://course.mp4', mediaType: 'video', videoTimestampSeconds: 72 },
      mark: { tool: 'number', x: 50, y: 50, label: '3', color: '#F7B84B' },
      store: first.store,
    });
    const imageLayer = getMediaAnnotationLayer(
      course,
      { mediaUri: 'file://course.jpg', mediaType: 'image' },
      video.store,
    );

    expect(buildMediaAnnotationSvg(imageLayer?.marks || [])).toContain('&lt;inside&gt;');
    expect(buildAnnotatedImagePdfHtml('file://course.jpg', imageLayer?.marks || [])).toContain('media-annotation-frame');
    expect(buildVideoAnnotationSummaryHtml(getMediaAnnotationLayersForCourse(course, video.store))).toContain('1:12');
    expect(formatMediaAnnotationTimestamp(72)).toBe('1:12');
  });
});
