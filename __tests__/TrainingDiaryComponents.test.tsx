import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import TrainingDiaryAttemptSheet from '../app/components/TrainingDiaryAttemptSheet';
import TrainingDiaryPanel from '../app/components/TrainingDiaryPanel';
import type { TrainingDiaryAttempt } from '../app/utils/trainingDiary';

jest.mock('../app/components/CustomBottomComponent', () => {
  const React = require('react');
  return React.forwardRef(({ children }: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      open: jest.fn(),
      close: jest.fn(),
      isOpen: jest.fn(() => true),
      toggle: jest.fn(),
    }));
    return React.createElement(React.Fragment, null, children);
  });
});

describe('Training diary components', () => {
  const attempt: TrainingDiaryAttempt = {
    id: 'attempt-1',
    courseId: 'course-1',
    courseFingerprint: 'fingerprint:course',
    attemptedAt: '2026-06-02T00:00:00.000Z',
    actualTimeSeconds: 72.4,
    faults: 4,
    refusals: 1,
    notes: 'First round felt steady.',
    improved: 'Better rhythm.',
    nextWork: 'Tighter rollback.',
    createdAt: '2026-06-02T00:00:00.000Z',
    updatedAt: '2026-06-02T00:00:00.000Z',
  };

  const render = async (element: React.ReactElement) => {
    let renderer: TestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = TestRenderer.create(element);
    });

    return renderer!;
  };

  it('renders the empty state and log attempt action', async () => {
    const onAdd = jest.fn();
    const renderer = await render(
      <TrainingDiaryPanel
        attempts={[]}
        onAddAttempt={onAdd}
        onEditAttempt={jest.fn()}
        onDeleteAttempt={jest.fn()}
      />,
    );

    expect(renderer.root.findByProps({ testID: 'training-diary-empty' })).toBeTruthy();

    act(() => {
      renderer.root.findByProps({ testID: 'training-diary-log-attempt' }).props.onPress();
    });

    expect(onAdd).toHaveBeenCalled();
  });

  it('renders stats, trend bars, edit, and delete actions', async () => {
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const renderer = await render(
      <TrainingDiaryPanel
        attempts={[
          attempt,
          {
            ...attempt,
            id: 'attempt-2',
            attemptedAt: '2026-06-04T00:00:00.000Z',
            actualTimeSeconds: 68,
            faults: 0,
            refusals: 0,
          },
        ]}
        onAddAttempt={jest.fn()}
        onEditAttempt={onEdit}
        onDeleteAttempt={onDelete}
      />,
    );

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('2');
    expect(allText).toContain('68s');
    expect(renderer.root.findAllByProps({ testID: 'training-diary-trend-time-0' }).length).toBeGreaterThan(0);
    expect(renderer.root.findAllByProps({ testID: 'training-diary-trend-faults-0' }).length).toBeGreaterThan(0);

    act(() => {
      renderer.root.findByProps({ testID: 'training-diary-edit-attempt-1' }).props.onPress();
      renderer.root.findByProps({ testID: 'training-diary-delete-attempt-1' }).props.onPress();
    });

    expect(onEdit).toHaveBeenCalledWith(attempt);
    expect(onDelete).toHaveBeenCalledWith(attempt);
  });

  it('validates attempt sheet fields before saving', async () => {
    const onSave = jest.fn();
    const sheetRef = React.createRef<any>();
    const renderer = await render(
      <TrainingDiaryAttemptSheet
        bottomSheetRef={sheetRef}
        courseName="Training Course"
        onSave={onSave}
      />,
    );

    await act(async () => {
      renderer.root.findByProps({ testID: 'training-diary-save-attempt' }).props.onPress();
    });

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Actual time must be a positive number.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves new and edited attempts from the sheet', async () => {
    const onSave = jest.fn();
    const sheetRef = React.createRef<any>();
    const renderer = await render(
      <TrainingDiaryAttemptSheet
        bottomSheetRef={sheetRef}
        courseName="Training Course"
        editingAttempt={attempt}
        onSave={onSave}
      />,
    );

    await act(async () => {
      renderer.root
        .findByProps({ testID: 'training-diary-input-actualTimeSeconds' })
        .props.onChangeText('69.5');
    });
    await act(async () => {
      renderer.root.findByProps({ testID: 'training-diary-save-attempt' }).props.onPress();
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        actualTimeSeconds: '69.5',
        faults: '4',
        refusals: '1',
      }),
      'attempt-1',
    );
  });
});
