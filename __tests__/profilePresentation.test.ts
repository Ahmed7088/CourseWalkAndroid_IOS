import {
  cleanProfileText,
  countTrainingDiaryAttempts,
  getProfileCompletion,
  getProfileDisplayName,
  getProfileInitials,
  splitProfileLines,
} from '../app/utils/profilePresentation';

describe('profile presentation helpers', () => {
  it('cleans stored placeholder values and builds display names', () => {
    expect(cleanProfileText(' null ')).toBe('');
    expect(getProfileDisplayName({ firstname: 'Ava', lastname: 'Stone' })).toBe('Ava Stone');
    expect(getProfileDisplayName({ firstname: '', lastname: '' })).toBe('Course Walk Rider');
    expect(getProfileInitials({ firstname: 'Ava', lastname: 'Stone' })).toBe('AS');
  });

  it('splits chip text by lines or commas and dedupes case-insensitively', () => {
    expect(splitProfileLines('Pace\nTurns, pace, Course Memory')).toEqual([
      'Pace',
      'Turns',
      'Course Memory',
    ]);
  });

  it('calculates profile completion from user-visible fields', () => {
    const completion = getProfileCompletion({
      firstname: 'Ava',
      lastname: 'Stone',
      email: 'ava@example.com',
      skill: 'Pace',
      goal: '',
    });

    expect(completion.total).toBe(7);
    expect(completion.completed).toBe(3);
    expect(completion.remainingLabels).toContain('Photo');
    expect(completion.remainingLabels).toContain('Goals');
  });

  it('counts locally stored training diary attempts', () => {
    expect(
      countTrainingDiaryAttempts({
        courseA: [{ id: 'a' } as any, { id: 'b' } as any],
        courseB: [{ id: 'c' } as any],
      }),
    ).toBe(3);
  });
});
