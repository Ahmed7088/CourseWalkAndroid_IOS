import {
  buildCourseQrDataUrl,
  buildCourseQrUrl,
  buildPremiumCoursePdfHtml,
  escapePremiumPdfHtml,
} from '../app/utils/premiumPdfExport';

describe('premium PDF export builder', () => {
  const course = {
    _id: 'course-123',
    name: 'Grand Prix <Final>',
    date: '2026-06-01T09:00:00.000Z',
    venue: 'Royal & Main Arena',
    courseDesigner: 'Coach Lee',
    courseImage: 'file://course.jpg',
    timeAllowed: '72s',
    obstacles: [
      {
        number: 1,
        fenceType: 'Vertical',
        strides: '5',
        line: 'Straight',
        riderNotes: 'Keep rhythm <soft>',
        mapNote: 'Inside track',
        x: 18,
        y: 30,
        rotation: 0,
        color: '#F7B84B',
      },
      {
        number: 2,
        fenceType: 'Oxer',
        strides: '6',
        line: 'Bend',
        riderNotes: 'Look early',
        mapNote: 'Outside turn',
        x: 62,
        y: 55,
        rotation: 12,
        color: '#61A5C2',
      },
    ],
    reviewComments: [
      {
        id: 'comment-1',
        text: 'Shorten the line @rider',
        author: 'Coach A',
        category: 'Line',
        createdAt: '2026-05-20T10:00:00.000Z',
        mentions: ['rider'],
        resolved: false,
        replies: [
          {
            id: 'reply-1',
            text: 'Adjusted in second attempt',
            author: 'Rider B',
            createdAt: '2026-05-20T10:05:00.000Z',
            mentions: [],
          },
        ],
      },
    ],
  };

  it('builds future-safe QR links and an SVG data URL', () => {
    expect(buildCourseQrUrl('course 123')).toBe(
      'https://coursewalk.inovat8.com/courses/course%20123',
    );
    expect(buildCourseQrDataUrl('course-123')).toContain('data:image/svg+xml');
  });

  it('renders the branded competition sheet structure', () => {
    const html = buildPremiumCoursePdfHtml({
      course,
      logoBase64: 'data:image/png;base64,abc',
      preparedBy: 'Ahmed',
      generatedAt: new Date('2026-05-21T10:00:00.000Z'),
    });

    expect(html).toContain('Course Walk Competition Sheet');
    expect(html).toContain('https://coursewalk.inovat8.com/courses/course-123');
    expect(html).toContain('Rider Notes & Sign-Off');
    expect(html).toContain('Competition Course Map');
    expect(html).toContain('Obstacle Table');
    expect(html).toContain('Coach Comments');
    expect(html).toContain('Prepared by');
  });

  it('escapes user-entered text in course fields, notes, and comments', () => {
    const html = buildPremiumCoursePdfHtml({ course });

    expect(escapePremiumPdfHtml('A&B <C> "D"')).toBe('A&amp;B &lt;C&gt; &quot;D&quot;');
    expect(html).toContain('Grand Prix &lt;Final&gt;');
    expect(html).toContain('Royal &amp; Main Arena');
    expect(html).toContain('Keep rhythm &lt;soft&gt;');
    expect(html).toContain('Shorten the line @rider');
    expect(html).not.toContain('Grand Prix <Final>');
  });

  it('includes image annotations and video timestamp summaries', () => {
    const imageHtml = buildPremiumCoursePdfHtml({
      course,
      mediaUri: 'file://course.jpg',
      mediaType: 'image',
      imageAnnotationMarks: [
        {
          id: 'mark-1',
          tool: 'number',
          x: 25,
          y: 35,
          color: '#F7B84B',
          label: '1',
          createdAt: '2026-05-20T10:00:00.000Z',
          updatedAt: '2026-05-20T10:00:00.000Z',
        },
      ],
    });

    expect(imageHtml).toContain('media-annotation-frame');
    expect(imageHtml).toContain('1 annotation');

    const videoHtml = buildPremiumCoursePdfHtml({
      course: { ...course, courseImage: 'file://course.mp4' },
      mediaUri: 'file://course.mp4',
      mediaType: 'video',
      mediaAnnotationLayers: [
        {
          id: 'layer-1',
          target: {
            mediaUri: 'file://course.mp4',
            mediaType: 'video',
            videoTimestampSeconds: 14,
          },
          marks: [
            {
              id: 'mark-1',
              tool: 'circle',
              x: 50,
              y: 50,
              width: 20,
              height: 20,
              color: '#61A5C2',
              createdAt: '2026-05-20T10:00:00.000Z',
              updatedAt: '2026-05-20T10:00:00.000Z',
            },
          ],
          createdAt: '2026-05-20T10:00:00.000Z',
          updatedAt: '2026-05-20T10:00:00.000Z',
        },
      ],
    });

    expect(videoHtml).toContain('Video Annotations');
    expect(videoHtml).toContain('0:14');
  });

  it('includes training diary attempts in the premium sheet', () => {
    const html = buildPremiumCoursePdfHtml({
      course,
      trainingDiaryAttempts: [
        {
          id: 'attempt-1',
          courseId: 'course-123',
          attemptedAt: '2026-05-21T08:30:00.000Z',
          actualTimeSeconds: 72.45,
          faults: 4,
          refusals: 1,
          notes: 'Rushed the final line <review>',
          improved: 'Better rhythm',
          nextWork: 'Hold outside rein',
          createdAt: '2026-05-21T08:30:00.000Z',
          updatedAt: '2026-05-21T08:30:00.000Z',
        },
      ],
    });

    expect(html).toContain('Training Diary');
    expect(html).toContain('1 attempt');
    expect(html).toContain('72.45s');
    expect(html).toContain('Rushed the final line &lt;review&gt;');
    expect(html).toContain('Better rhythm');
    expect(html).toContain('Hold outside rein');
  });

  it('can omit QR and signature blocks from export preferences', () => {
    const html = buildPremiumCoursePdfHtml({
      course,
      includeQrCode: false,
      includeSignatureBlock: false,
    });

    expect(html).not.toContain('Scan for course');
    expect(html).not.toContain('Rider Notes & Sign-Off');
  });

  it('handles missing media, obstacles, comments, and offline ids', () => {
    const html = buildPremiumCoursePdfHtml({
      course: {
        _id: 'local_1',
        name: 'Offline Course',
        obstacles: [],
        reviewComments: [],
        courseImage: '',
      },
    });

    expect(html).toContain('No media attached');
    expect(html).toContain('No mapped fences');
    expect(html).toContain('No obstacles have been added yet.');
    expect(html).toContain('No feedback yet');
    expect(html).toContain('https://coursewalk.inovat8.com/courses/local_1');
  });
});
