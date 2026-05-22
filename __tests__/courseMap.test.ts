import {
  buildCourseMapObstacle,
  hasCourseMapLayout,
  normalizeCourseMapObstacles,
  renumberCourseMapObstacles,
  resolveCourseMapBackgroundUri,
} from '../app/utils/courseMap';

describe('course map helpers', () => {
  it('adds stable map metadata to legacy obstacles', () => {
    const normalized = normalizeCourseMapObstacles([
      {
        fenceType: 'Vertical',
        line: 'Straight',
        riderNotes: 'Keep rhythm',
        strides: '2',
      },
    ]);

    expect(normalized).toHaveLength(1);
    expect(normalized[0].id).toEqual(expect.stringContaining('map_'));
    expect(normalized[0].number).toBe(1);
    expect(normalized[0].x).toBeGreaterThan(0);
    expect(normalized[0].y).toBeGreaterThan(0);
    expect(normalized[0].riderNotes).toBe('Keep rhythm');
  });

  it('preserves existing layout details while renumbering', () => {
    const arranged = renumberCourseMapObstacles(
      normalizeCourseMapObstacles([
        {
          id: 'existing',
          fenceType: 'Oxer',
          line: 'Bend',
          riderNotes: '',
          strides: '4',
          number: 8,
          x: 120,
          y: -5,
          rotation: 45,
          color: '#61A5C2',
        },
      ]),
    );

    expect(arranged[0]).toMatchObject({
      id: 'existing',
      fenceType: 'Oxer',
      line: 'Bend',
      strides: '4',
      number: 1,
      x: 95,
      y: 8,
      rotation: 45,
      color: '#61A5C2',
    });
  });

  it('detects when a course already has map layout', () => {
    expect(
      hasCourseMapLayout([
        { fenceType: 'Vertical', line: 'Straight', riderNotes: '', strides: '1' },
      ]),
    ).toBe(false);

    expect(
      hasCourseMapLayout([
        buildCourseMapObstacle('Water', 0, 1),
      ]),
    ).toBe(true);

    expect(
      hasCourseMapLayout([
        {
          fenceType: 'Oxer',
          line: 'Straight',
          riderNotes: '',
          strides: '2',
          x: '42',
          y: '58',
        } as any,
      ]),
    ).toBe(true);
  });

  it('keeps API-provided numeric string map positions', () => {
    const normalized = normalizeCourseMapObstacles([
      {
        fenceType: 'Vertical',
        line: 'Straight',
        riderNotes: '',
        strides: '1',
        number: '3',
        x: '36.5',
        y: '72',
        rotation: '15',
      } as any,
    ]);

    expect(normalized[0]).toMatchObject({
      number: 3,
      x: 36.5,
      y: 72,
      rotation: 15,
    });
  });

  it('resolves Android image URIs without breaking content providers', () => {
    expect(resolveCourseMapBackgroundUri('content://media/external/images/12')).toBe(
      'content://media/external/images/12',
    );
    expect(resolveCourseMapBackgroundUri('/storage/emulated/0/course.jpg')).toBe(
      'file:///storage/emulated/0/course.jpg',
    );
    expect(resolveCourseMapBackgroundUri('/storage/emulated/0/course.mp4')).toBeUndefined();
  });
});
