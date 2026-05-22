import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';

import Courses from '../app/screens/tabs/course/Courses';
import {
  getCoursesByUser,
  requeueDeadLetterCourseOperations,
  syncPendingCourseOperations,
} from '../app/redux/features/courseSlice';

const mockBottomSheetOpen = jest.fn();
const mockSyncCenterOpen = jest.fn();
const mockFilterSheetOpen = jest.fn();
const mockOrganizationSheetOpen = jest.fn();

jest.mock('react-native', () => {
  const React = require('react');
  const RN = jest.requireActual('react-native');

  const FlatList = ({
    data = [],
    renderItem,
    keyExtractor,
    ListHeaderComponent,
    ListEmptyComponent,
    ...props
  }: any) => {
    const header =
      typeof ListHeaderComponent === 'function'
        ? React.createElement(ListHeaderComponent)
        : ListHeaderComponent;
    const empty =
      typeof ListEmptyComponent === 'function'
        ? React.createElement(ListEmptyComponent)
        : ListEmptyComponent;

    return React.createElement(
      RN.View,
      props,
      header,
      data.length
        ? data.map((item: any, index: number) =>
            React.createElement(
              RN.View,
              { key: keyExtractor ? keyExtractor(item, index) : index },
              renderItem({ item, index }),
            ),
          )
        : empty,
    );
  };

  return new Proxy(RN, {
    get(target, property) {
      if (property === 'FlatList') return FlatList;
      return target[property];
    },
  });
});

jest.mock('react-redux', () => ({
  useDispatch: jest.fn(),
  useSelector: jest.fn(),
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: jest.fn(),
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(() => jest.fn()),
  },
}));

jest.mock('../assets', () => ({
  arrow: 1,
  emptyIconRider: 1,
}));

jest.mock('../app/components', () => {
  const React = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    BottomSheet: ({ bottomSheetRef }: any) => {
      React.useEffect(() => {
        if (bottomSheetRef) {
          bottomSheetRef.current = {
            open: mockBottomSheetOpen,
            close: jest.fn(),
          };
        }
      }, [bottomSheetRef]);
      return null;
    },
    Cards: ({ item, syncStatus, organization, onToggleFavorite, onOrganize }: any) =>
      React.createElement(
        React.Fragment,
        null,
        React.createElement(Text, { testID: `course-card-${item?._id}` }, item?.name || 'Card'),
        syncStatus === 'pending' ? React.createElement(Text, null, 'Pending sync') : null,
        syncStatus === 'failed' ? React.createElement(Text, null, 'Sync failed') : null,
        organization?.favorite ? React.createElement(Text, null, 'Favorite') : null,
        organization?.difficulty
          ? React.createElement(Text, null, `Level ${organization.difficulty}`)
          : null,
        ...(organization?.tags || []).map((tag: string) => React.createElement(Text, { key: tag }, tag)),
        React.createElement(
          TouchableOpacity,
          {
            testID: `favorite-toggle-${item?._id}`,
            onPress: () => onToggleFavorite?.(item),
          },
          React.createElement(Text, null, 'Toggle favorite'),
        ),
        React.createElement(
          TouchableOpacity,
          {
            testID: `organize-course-${item?._id}`,
            onPress: () => onOrganize?.(item),
          },
          React.createElement(Text, null, 'Organize'),
        ),
      ),
    CustomBottomComponent: React.forwardRef(({ children }: any, ref: any) => {
      React.useImperativeHandle(ref, () => ({
        open: mockFilterSheetOpen,
        close: jest.fn(),
      }));
      return React.createElement(React.Fragment, null, children);
    }),
    CourseOrganizationSheet: ({ bottomSheetRef, onSave }: any) => {
      React.useEffect(() => {
        if (bottomSheetRef) {
          bottomSheetRef.current = {
            open: mockOrganizationSheetOpen,
            close: jest.fn(),
          };
        }
      }, [bottomSheetRef]);

      return React.createElement(
        TouchableOpacity,
        {
          testID: 'mock-organization-save',
          onPress: () =>
            onSave?.({
              favorite: true,
              difficulty: 3,
              tags: ['Schooling'],
              updatedAt: '2026-05-20T10:00:00.000Z',
            }),
        },
        React.createElement(Text, null, 'Save Organization'),
      );
    },
    CourseSegmentedControls: ({ segments, selected, onChange }: any) =>
      React.createElement(
        React.Fragment,
        null,
        segments.map((segment: any) =>
          React.createElement(
            TouchableOpacity,
            {
              key: segment.key,
              testID: `course-segment-${segment.key}`,
              onPress: () => onChange(segment.key),
            },
            React.createElement(
              Text,
              null,
              `${segment.label}${selected === segment.key ? ' selected' : ''}`,
            ),
          ),
        ),
      ),
    CourseEmptyState: ({ hasFilters, onClearFilters, onCreate, onImportPhoto, onTrySample }: any) =>
      React.createElement(
        React.Fragment,
        null,
        React.createElement(Text, null, hasFilters ? 'No matching courses.' : 'Create your first course.'),
        React.createElement(
          TouchableOpacity,
          { testID: 'empty-clear-filters', onPress: onClearFilters },
          React.createElement(Text, null, 'Clear filters'),
        ),
        React.createElement(
          TouchableOpacity,
          { testID: 'empty-create-course', onPress: onCreate },
          React.createElement(Text, null, 'Create your first course'),
        ),
        React.createElement(
          TouchableOpacity,
          { testID: 'empty-import-photo', onPress: onImportPhoto },
          React.createElement(Text, null, 'Import from photo'),
        ),
        React.createElement(
          TouchableOpacity,
          { testID: 'empty-try-sample', onPress: onTrySample },
          React.createElement(Text, null, 'Try sample course'),
        ),
      ),
    Header: ({ Title }: any) => React.createElement(Text, null, Title),
    Loader: () => React.createElement(Text, null, 'Loading'),
    Modal: () => null,
    OfflineSyncCenter: ({
      bottomSheetRef,
      failedCount,
      syncError,
      onRetryFailed,
      onSyncNow,
    }: any) => {
      React.useEffect(() => {
        if (bottomSheetRef) {
          bottomSheetRef.current = {
            open: mockSyncCenterOpen,
            close: jest.fn(),
          };
        }
      }, [bottomSheetRef]);

      const actionLabel = failedCount > 0
        ? 'Retry failed items'
        : syncError
          ? 'Retry sync'
          : 'Sync now';

      return React.createElement(
        React.Fragment,
        null,
        React.createElement(Text, null, 'Offline Sync Center'),
        React.createElement(
          TouchableOpacity,
          {
            testID: 'offline-sync-primary-action',
            onPress: failedCount > 0 ? onRetryFailed : onSyncNow,
          },
          React.createElement(Text, null, actionLabel),
        ),
      );
    },
  };
});

jest.mock('../app/redux/features/courseSlice', () => {
  const syncAction: any = () => ({ type: 'course/syncPendingCourseOperations' });
  syncAction.fulfilled = { match: (a: any) => a?.type === 'course/sync/fulfilled' };
  syncAction.rejected = { match: (a: any) => a?.type === 'course/sync/rejected' };

  const getCoursesAction: any = () => ({ type: 'course/getCoursesByUser' });
  getCoursesAction.fulfilled = { match: () => true };
  getCoursesAction.rejected = { match: () => false };

  const requeueDeadLetterAction: any = () => ({
    type: 'course/requeueDeadLetterCourseOperations',
  });

  const deleteAction: any = () => ({ type: 'course/deleteCourse' });
  deleteAction.fulfilled = { match: () => false };
  deleteAction.rejected = { match: () => false };

  return {
    syncPendingCourseOperations: syncAction,
    getCoursesByUser: getCoursesAction,
    requeueDeadLetterCourseOperations: requeueDeadLetterAction,
    deleteCourse: deleteAction,
  };
});

describe('Courses sync status UI', () => {
  const mockDispatch = jest.fn();

  const renderWithState = async (courseState: any) => {
    (useDispatch as unknown as jest.Mock).mockReturnValue(mockDispatch);
    (useSelector as unknown as jest.Mock).mockImplementation((selector: any) =>
      selector({ course: courseState }),
    );

    const navigation = { navigate: jest.fn() } as any;
    let renderer: TestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = TestRenderer.create(<Courses navigation={navigation} />);
    });

    return renderer!;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockDispatch.mockResolvedValue({ type: 'course/get/fulfilled' });
  });

  it('opens quick add and shows dashboard empty CTA', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    const addCourseText = renderer.root.findAllByProps({ children: 'Add Course' })[0];
    let clickable: any = addCourseText;
    while (clickable && typeof clickable.props?.onPress !== 'function') {
      clickable = clickable.parent;
    }

    await act(async () => {
      clickable.props.onPress();
    });

    expect(mockBottomSheetOpen).toHaveBeenCalled();
    const textNodes = renderer.root.findAllByType(Text);
    const allText = textNodes.map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Create your first course.');
  });

  it('filters visible courses from an auto favorite venue chip', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-1',
          name: 'Alpha Track',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
        },
        {
          _id: 'course-2',
          name: 'Beta Track',
          date: 'Mon Jun 02 2026',
          venue: 'Arena B',
          obstacles: [],
          courseImage: '',
        },
        {
          _id: 'course-3',
          name: 'Gamma Track',
          date: 'Mon Jun 03 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    const arenaChip = renderer.root.findByProps({ testID: 'venue-chip-arena a' });

    await act(async () => {
      arenaChip.props.onPress();
    });

    const textNodes = renderer.root.findAllByType(Text);
    const allText = textNodes.map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Alpha Track');
    expect(allText).toContain('Gamma Track');
    expect(allText).toContain('Arena A Courses');
    expect(allText).toMatch(/2\s+shown/);
  });

  it('passes per-course pending sync status to smart course cards', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-pending',
          name: 'Queued Update',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 1,
      deadLetterCount: 0,
      syncPendingCourseIds: ['course-pending'],
      syncDeadLetterCourseIds: [],
      syncLastSuccessAt: null,
      syncError: null,
    });

    const textNodes = renderer.root.findAllByType(Text);
    const allText = textNodes.map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Queued Update');
    expect(allText).toContain('Pending sync');
  });

  it('filters the dashboard list from segmented controls', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-pending',
          name: 'Queued Update',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
        },
        {
          _id: 'course-synced',
          name: 'Synced Course',
          date: 'Mon Jun 02 2026',
          venue: 'Arena B',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 1,
      deadLetterCount: 0,
      syncPendingCourseIds: ['course-pending'],
      syncDeadLetterCourseIds: [],
      syncLastSuccessAt: null,
      syncError: null,
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'course-segment-pending' }).props.onPress();
    });

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Pending Courses');
    expect(allText).toMatch(/1\s+shown/);
  });

  it('shows pending sync count and last sync timestamp', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 2,
      deadLetterCount: 0,
      syncLastSuccessAt: '2026-05-15T12:00:00.000Z',
      syncError: null,
    });

    const textNodes = renderer.root.findAllByType(Text);
    const allText = textNodes.map(node => node.props.children).flat().join(' ');

    expect(allText).toMatch(/2\s+changes pending/);
    expect(allText).toContain('Offline Sync Center');
  });

  it('opens the offline sync center from the dashboard pill', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: '2026-05-20T10:00:00.000Z',
      syncError: null,
    });

    const syncPill = renderer.root.findByProps({ testID: 'offline-sync-pill' });

    await act(async () => {
      syncPill.props.onPress();
    });

    expect(mockSyncCenterOpen).toHaveBeenCalled();
  });

  it('opens the course filter sheet from the dashboard pill', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    const filterPill = renderer.root.findByProps({ testID: 'course-filter-pill' });

    await act(async () => {
      filterPill.props.onPress();
    });

    expect(mockFilterSheetOpen).toHaveBeenCalled();
  });

  it('applies media filters from the filter sheet', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-image',
          name: 'Image Course',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          courseDesigner: 'Coach A',
          obstacles: [],
          courseImage: 'file://course.jpg',
        },
        {
          _id: 'course-video',
          name: 'Video Course',
          date: 'Mon Jun 02 2026',
          venue: 'Arena B',
          courseDesigner: 'Coach B',
          obstacles: [],
          courseImage: 'file://course.mp4',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'filter-media-video' }).props.onPress();
    });
    await act(async () => {
      renderer.root.findByProps({ testID: 'filter-apply' }).props.onPress();
    });

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Filtered Courses');
    expect(allText).toMatch(/1\s+shown/);
  });

  it('filters venue options inside the filter sheet without filtering the dashboard list', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-a',
          name: 'Arena A Course',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          courseDesigner: 'Coach A',
          obstacles: [],
          courseImage: '',
        },
        {
          _id: 'course-b',
          name: 'Arena B Course',
          date: 'Mon Jun 02 2026',
          venue: 'Arena B',
          courseDesigner: 'Coach B',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'filter-venue-search' }).props.onChangeText('arena b');
    });

    expect(renderer.root.findAllByProps({ testID: 'filter-venue-arena a' })).toHaveLength(0);
    expect(renderer.root.findAllByProps({ testID: 'filter-venue-arena b' }).length).toBeGreaterThan(0);

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Arena A Course');
    expect(allText).toContain('Arena B Course');
    expect(allText).toMatch(/2\s+shown/);
  });

  it('toggles favorite locally and filters favorites only', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-favorite',
          name: 'Favorite Track',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          courseDesigner: 'Coach A',
          obstacles: [],
          courseImage: '',
        },
        {
          _id: 'course-regular',
          name: 'Regular Track',
          date: 'Mon Jun 02 2026',
          venue: 'Arena B',
          courseDesigner: 'Coach B',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'favorite-toggle-course-favorite' }).props.onPress();
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'filter-favorites-only' }).props.onPress();
    });
    await act(async () => {
      renderer.root.findByProps({ testID: 'filter-apply' }).props.onPress();
    });

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Favorite');
    expect(allText).toMatch(/1\s+shown/);
  });

  it('opens organize action and saves difficulty plus tags to the card', async () => {
    const renderer = await renderWithState({
      courses: [
        {
          _id: 'course-organize',
          name: 'Organized Track',
          date: 'Mon Jun 01 2026',
          venue: 'Arena A',
          courseDesigner: 'Coach A',
          obstacles: [],
          courseImage: '',
        },
      ],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    await act(async () => {
      renderer.root.findByProps({ testID: 'organize-course-course-organize' }).props.onPress();
    });
    expect(mockOrganizationSheetOpen).toHaveBeenCalled();

    await act(async () => {
      renderer.root.findByProps({ testID: 'mock-organization-save' }).props.onPress();
    });

    const allText = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(allText).toContain('Level 3');
    expect(allText).toContain('Schooling');
  });

  it('dispatches sync and refresh from the sync center primary action', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 1,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: null,
    });

    const action = renderer.root.findByProps({ testID: 'offline-sync-primary-action' });

    await act(async () => {
      action.props.onPress();
    });

    const dispatchedTypes = mockDispatch.mock.calls.map(call => call[0]?.type);
    expect(dispatchedTypes).toContain(syncPendingCourseOperations().type);
    expect(dispatchedTypes).toContain(getCoursesByUser().type);
  });

  it('shows retry button and dispatches sync + refresh actions on retry', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 1,
      deadLetterCount: 0,
      syncLastSuccessAt: null,
      syncError: 'Sync failed',
    });

    const retryText = renderer.root.findByProps({ children: 'Retry sync' });
    let clickable: any = retryText;
    while (clickable && typeof clickable.props?.onPress !== 'function') {
      clickable = clickable.parent;
    }

    await act(async () => {
      clickable.props.onPress();
    });

    expect(mockDispatch).toHaveBeenCalled();

    const dispatchedTypes = mockDispatch.mock.calls.map(call => call[0]?.type);
    expect(dispatchedTypes).toContain(syncPendingCourseOperations().type);
    expect(dispatchedTypes).toContain(getCoursesByUser().type);
  });

  it('shows dead-letter warning and dispatches requeue flow', async () => {
    const renderer = await renderWithState({
      courses: [],
      status: 'succeeded',
      error: null,
      syncPendingCount: 0,
      deadLetterCount: 3,
      syncLastSuccessAt: null,
      syncError: null,
    });

    const textNodes = renderer.root.findAllByType(Text);
    const allText = textNodes
      .map(node => node.props.children)
      .flat()
      .filter(Boolean)
      .join(' ');
    expect(allText).toContain('Retry failed items');

    const clickable = renderer.root.findByProps({ testID: 'offline-sync-primary-action' });

    await act(async () => {
      clickable.props.onPress();
    });

    const dispatchedTypes = mockDispatch.mock.calls.map(call => call[0]?.type);
    expect(dispatchedTypes).toContain(requeueDeadLetterCourseOperations().type);
    expect(dispatchedTypes).toContain(syncPendingCourseOperations().type);
    expect(dispatchedTypes).toContain(getCoursesByUser().type);
  });
});
