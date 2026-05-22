import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  TRAINING_DIARY_STORAGE_KEY,
  deleteTrainingDiaryAttempt,
  formatTrainingDiaryTime,
  getTrainingDiaryAttemptsForCourse,
  getTrainingDiaryStats,
  loadTrainingDiaryStore,
  saveTrainingDiaryAttempt,
  saveTrainingDiaryStore,
  validateTrainingDiaryDraft,
} from '../app/utils/trainingDiary';

describe('training diary helpers', () => {
  const course = {
    _id: 'course-1',
    name: 'Training Course',
    date: '2026-06-01',
    venue: 'Arena A',
    courseDesigner: 'Coach Lee',
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('saves, updates, deletes, and loads attempts from AsyncStorage', async () => {
    const first = saveTrainingDiaryAttempt(course, {
      attemptedAt: '2026-06-02',
      actualTimeSeconds: '72.4',
      faults: '4',
      refusals: '1',
      notes: 'First round',
      improved: 'Rhythm',
      nextWork: 'Tighter turn',
    });

    await saveTrainingDiaryStore(first.store);
    const loaded = await loadTrainingDiaryStore();
    const attempts = getTrainingDiaryAttemptsForCourse(course, loaded);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      actualTimeSeconds: 72.4,
      faults: 4,
      refusals: 1,
      notes: 'First round',
    });

    const updated = saveTrainingDiaryAttempt(
      course,
      {
        attemptedAt: '2026-06-03',
        actualTimeSeconds: 68,
        faults: 0,
        refusals: 0,
        notes: 'Cleaner',
        improved: 'Pace',
        nextWork: 'Maintain line',
      },
      loaded,
      attempts[0].id,
    );

    expect(getTrainingDiaryAttemptsForCourse(course, updated.store)).toHaveLength(1);
    expect(getTrainingDiaryAttemptsForCourse(course, updated.store)[0]).toMatchObject({
      id: attempts[0].id,
      actualTimeSeconds: 68,
      notes: 'Cleaner',
    });

    const deleted = deleteTrainingDiaryAttempt(course, attempts[0].id, updated.store);
    expect(getTrainingDiaryAttemptsForCourse(course, deleted)).toHaveLength(0);
  });

  it('uses course fingerprint fallback when the course id changes', () => {
    const result = saveTrainingDiaryAttempt(course, {
      attemptedAt: '2026-06-02',
      actualTimeSeconds: 72.4,
      faults: 4,
      refusals: 1,
    });

    const remappedCourse = { ...course, _id: 'server-course-1' };
    expect(getTrainingDiaryAttemptsForCourse(remappedCourse, result.store)).toHaveLength(1);
  });

  it('validates numeric fields and keeps scoring raw', () => {
    expect(
      validateTrainingDiaryDraft({
        attemptedAt: '2026-06-02',
        actualTimeSeconds: '0',
        faults: '-1',
        refusals: '1.5',
      }),
    ).toMatchObject({
      valid: false,
      errors: expect.arrayContaining([
        'Actual time must be a positive number.',
        'Faults must be a non-negative whole number.',
        'Refusals must be a non-negative whole number.',
      ]),
    });

    expect(
      validateTrainingDiaryDraft({
        attemptedAt: '2026-06-02',
        actualTimeSeconds: '72.45',
        faults: '4',
        refusals: '1',
      }),
    ).toMatchObject({
      valid: true,
      value: expect.objectContaining({
        actualTimeSeconds: 72.45,
        faults: 4,
        refusals: 1,
      }),
    });
  });

  it('calculates stats and mini-chart data safely', () => {
    const first = saveTrainingDiaryAttempt(course, {
      attemptedAt: '2026-06-01',
      actualTimeSeconds: 74,
      faults: 4,
      refusals: 1,
    });
    const second = saveTrainingDiaryAttempt(
      course,
      {
        attemptedAt: '2026-06-03',
        actualTimeSeconds: 68.5,
        faults: 0,
        refusals: 0,
      },
      first.store,
    );

    const attempts = getTrainingDiaryAttemptsForCourse(course, second.store);
    expect(attempts.map(attempt => attempt.actualTimeSeconds)).toEqual([68.5, 74]);
    expect(getTrainingDiaryStats(attempts)).toMatchObject({
      totalAttempts: 2,
      bestTimeSeconds: 68.5,
      averageFaults: 2,
      averageRefusals: 0.5,
      timeTrend: [74, 68.5],
      faultTrend: [5, 0],
    });
    expect(formatTrainingDiaryTime(68.5)).toBe('68.5s');
  });

  it('handles malformed storage without crashing', async () => {
    await AsyncStorage.setItem(TRAINING_DIARY_STORAGE_KEY, '{bad json');
    await expect(loadTrainingDiaryStore()).resolves.toEqual({});

    await AsyncStorage.setItem(
      TRAINING_DIARY_STORAGE_KEY,
      JSON.stringify({ 'id:course-1': [{ id: 'bad', actualTimeSeconds: -1 }] }),
    );
    await expect(loadTrainingDiaryStore()).resolves.toEqual({ 'id:course-1': [] });
  });
});
