import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Notification from '../app/screens/tabs/Notification';
import {
  PENDING_EMAIL_CONFIRMATION_KEY,
  NOTIFICATION_EVENTS_KEY,
  createCourseAddedNotificationEvent,
  createCourseDeletedNotificationEvent,
  createCourseSharedNotificationEvent,
  createCourseUpdatedNotificationEvent,
  createMediaAnnotationNotificationEvent,
  createTrainingDiaryNotificationEvent,
} from '../app/utils/notifications';
import { MEDIA_ANNOTATIONS_STORAGE_KEY } from '../app/utils/mediaAnnotations';
import { TRAINING_DIARY_STORAGE_KEY } from '../app/utils/trainingDiary';

const mockDispatch = jest.fn(async (action: any) => action);
const mockNavigate = jest.fn();
const mockParentNavigate = jest.fn();

let mockState: any;

jest.mock('react-native', () => {
  const React = require('react');
  const RN = jest.requireActual('react-native');

  const SectionList = ({
      sections = [],
      renderItem,
      renderSectionHeader,
      ListHeaderComponent,
      ListEmptyComponent,
    }: any) =>
      React.createElement(
        RN.View,
        null,
        typeof ListHeaderComponent === 'function'
          ? React.createElement(ListHeaderComponent)
          : ListHeaderComponent,
        sections.length === 0
          ? typeof ListEmptyComponent === 'function'
            ? React.createElement(ListEmptyComponent)
            : ListEmptyComponent
          : sections.map((section: any) =>
              React.createElement(
                RN.View,
                { key: section.title },
                renderSectionHeader({ section }),
                section.data.map((item: any, index: number) =>
                  React.createElement(
                    RN.View,
                    { key: item.id },
                    renderItem({ item, index, section }),
                  ),
                ),
              ),
            ),
      );

  return new Proxy(RN, {
    get(target, property) {
      if (property === 'SectionList') return SectionList;
      return target[property];
    },
  });
});

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: any) => selector(mockState),
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (callback: any) => {
    const React = require('react');
    React.useEffect(() => callback(), [callback]);
  },
}));

jest.mock('../app/components/Header', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return ({ Title }: { Title: string }) => React.createElement(Text, null, Title);
});

jest.mock('../app/redux/features/courseSlice', () => ({
  getCoursesByUser: jest.fn(() => ({ type: 'course/getCoursesByUser' })),
  requeueDeadLetterCourseOperations: jest.fn(() => ({ type: 'course/requeueDeadLetterCourseOperations' })),
  syncPendingCourseOperations: jest.fn(() => ({ type: 'course/syncPendingCourseOperations' })),
}));

const createNavigation = () => ({
  navigate: mockNavigate,
  getParent: () => ({
    navigate: mockParentNavigate,
  }),
});

const createBaseState = (overrides?: any) => ({
  course: {
    courses: [],
    syncPendingCount: 0,
    deadLetterCount: 0,
    syncError: null,
    ...overrides?.course,
  },
  user: {
    status: 'idle',
    error: null,
    ...overrides?.user,
  },
});

const flushAsyncEffects = () => new Promise(resolve => setTimeout(resolve, 0));

const renderNotification = async () => {
  let renderer: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<Notification navigation={createNavigation()} />);
  });
  await act(async () => {
    await flushAsyncEffects();
  });
  await act(async () => {
    await flushAsyncEffects();
  });
  return renderer!;
};

describe('Notification tab', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockState = createBaseState();
  });

  it('renders the empty state when there are no notifications', async () => {
    const renderer = await renderNotification();

    expect(renderer.root.findByProps({ testID: 'notifications-empty-state' })).toBeTruthy();
    expect(renderer.root.findByProps({ children: 'Everything important is handled' })).toBeTruthy();
  });

  it('renders unread count and filters comment notifications', async () => {
    mockState = createBaseState({
      course: {
        courses: [
          {
            _id: 'course-1',
            name: 'Arena Lines',
            reviewComments: [
              {
                id: 'comment-1',
                text: 'Tighten the pace.',
                author: 'Coach Umair',
                createdAt: '2026-05-20T10:00:00.000Z',
              },
            ],
          },
        ],
      },
    });

    const renderer = await renderNotification();

    expect(renderer.root.findByProps({ children: '1 update needs attention' })).toBeTruthy();
    expect(renderer.root.findByProps({ children: 'Coach Umair left feedback' })).toBeTruthy();

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-comments' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Coach Umair left feedback' })).toBeTruthy();
  });

  it('marks all notifications as read locally', async () => {
    await AsyncStorage.setItem(
      NOTIFICATION_EVENTS_KEY,
      JSON.stringify([
        createCourseSharedNotificationEvent({
          courseId: 'course-1',
          courseName: 'Shared Course',
          createdAt: '2026-05-20T10:00:00.000Z',
        }),
      ]),
    );

    const renderer = await renderNotification();

    await act(async () => {
      await renderer.root.findByProps({ testID: 'notification-mark-all-read' }).props.onPress();
    });

    const readIds = await AsyncStorage.getItem('coursewalk:readNotifications');
    expect(readIds).toContain('course-shared:course-1:2026-05-20T10:00:00.000Z');
  });

  it('dispatches retry flow from a sync failure notification', async () => {
    mockState = createBaseState({
      course: {
        deadLetterCount: 2,
      },
    });

    const renderer = await renderNotification();

    await act(async () => {
      await renderer.root.findByProps({ testID: 'notification-card-sync-failed:dead-letter' }).props.onPress();
    });

    expect(mockDispatch).toHaveBeenCalledWith({ type: 'course/requeueDeadLetterCourseOperations' });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'course/syncPendingCourseOperations' });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'course/getCoursesByUser' });
  });

  it('opens email confirmation from a pending email reminder', async () => {
    await AsyncStorage.setItem(
      PENDING_EMAIL_CONFIRMATION_KEY,
      JSON.stringify({
        email: 'rider@example.com',
        createdAt: '2026-05-20T10:00:00.000Z',
      }),
    );

    const renderer = await renderNotification();

    await act(async () => {
      await renderer.root
        .findByProps({ testID: 'notification-card-email-confirmation:rider@example.com' })
        .props.onPress();
    });

    expect(mockParentNavigate).toHaveBeenCalledWith('EmailConfirmation', {
      email: 'rider@example.com',
    });
  });

  it('opens course details from a course notification', async () => {
    const course = {
      _id: 'course-1',
      name: 'Arena Lines',
      reviewComments: [
        {
          id: 'comment-1',
          text: 'Tighten the pace.',
          author: 'Coach Umair',
          createdAt: '2026-05-20T10:00:00.000Z',
        },
      ],
    };

    mockState = createBaseState({
      course: {
        courses: [course],
      },
    });

    const renderer = await renderNotification();

    await act(async () => {
      await renderer.root.findByProps({ testID: 'notification-card-coach-comment:course-1:comment-1' }).props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('CourseStack', {
      screen: 'CourseDetails',
      params: { course },
    });
  });

  it('filters course add, course update, and course delete notifications', async () => {
    await AsyncStorage.setItem(
      NOTIFICATION_EVENTS_KEY,
      JSON.stringify([
        createCourseAddedNotificationEvent({
          courseId: 'course-1',
          courseName: 'New Course',
          createdAt: '2026-05-20T10:00:00.000Z',
        }),
        createCourseUpdatedNotificationEvent({
          courseId: 'course-2',
          courseName: 'Edited Course',
          createdAt: '2026-05-20T11:00:00.000Z',
        }),
        createCourseDeletedNotificationEvent({
          courseId: 'course-3',
          courseName: 'Deleted Course',
          createdAt: '2026-05-20T12:00:00.000Z',
        }),
      ]),
    );

    const renderer = await renderNotification();

    expect(renderer.root.findByProps({ testID: 'notification-filter-course-added' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'notification-filter-course-updated' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'notification-filter-course-deleted' })).toBeTruthy();

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-course-added' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Course added' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Course updated' })).toHaveLength(0);

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-course-updated' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Course updated' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Course added' })).toHaveLength(0);

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-course-deleted' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Course deleted' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Course updated' })).toHaveLength(0);
  });

  it('filters media annotation and training diary notifications', async () => {
    await AsyncStorage.setItem(
      NOTIFICATION_EVENTS_KEY,
      JSON.stringify([
        createMediaAnnotationNotificationEvent({
          courseId: 'course-1',
          courseName: 'Annotated Course',
          annotationCount: 2,
          createdAt: '2026-05-20T10:00:00.000Z',
        }),
        createTrainingDiaryNotificationEvent({
          courseId: 'course-1',
          courseName: 'Annotated Course',
          actualTimeSeconds: 68.5,
          faults: 0,
          refusals: 0,
          createdAt: '2026-05-20T11:00:00.000Z',
        }),
      ]),
    );

    const renderer = await renderNotification();

    expect(renderer.root.findByProps({ testID: 'notification-filter-media-annotation' })).toBeTruthy();
    expect(renderer.root.findByProps({ testID: 'notification-filter-training-diary' })).toBeTruthy();

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-media-annotation' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Media annotations saved' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Training attempt logged' })).toHaveLength(0);

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-filter-training-diary' }).props.onPress();
    });

    expect(renderer.root.findByProps({ children: 'Training attempt logged' })).toBeTruthy();
    expect(renderer.root.findAllByProps({ children: 'Media annotations saved' })).toHaveLength(0);
  });

  it('derives existing local annotation and diary activity when no event was recorded yet', async () => {
    const course = {
      _id: 'course-activity',
      name: 'Activity Course',
      courseImage: 'file://course.jpg',
    };

    mockState = createBaseState({
      course: {
        courses: [course],
      },
    });

    await AsyncStorage.setItem(
      MEDIA_ANNOTATIONS_STORAGE_KEY,
      JSON.stringify({
        'id:course-activity': [
          {
            id: 'layer-1',
            target: {
              courseId: 'course-activity',
              mediaUri: 'file://course.jpg',
              mediaType: 'image',
            },
            marks: [
              {
                id: 'mark-1',
                tool: 'arrow',
                x: 10,
                y: 20,
                endX: 30,
                endY: 20,
                color: '#F7B84B',
                createdAt: '2026-05-20T09:00:00.000Z',
                updatedAt: '2026-05-20T09:00:00.000Z',
              },
            ],
            createdAt: '2026-05-20T09:00:00.000Z',
            updatedAt: '2026-05-20T09:00:00.000Z',
          },
        ],
      }),
    );
    await AsyncStorage.setItem(
      TRAINING_DIARY_STORAGE_KEY,
      JSON.stringify({
        'id:course-activity': [
          {
            id: 'attempt-1',
            courseId: 'course-activity',
            attemptedAt: '2026-05-20T10:00:00.000Z',
            actualTimeSeconds: 72,
            faults: 1,
            refusals: 0,
            notes: '',
            improved: '',
            nextWork: '',
            createdAt: '2026-05-20T10:00:00.000Z',
            updatedAt: '2026-05-20T10:00:00.000Z',
          },
        ],
      }),
    );

    const renderer = await renderNotification();

    expect(renderer.root.findByProps({ children: 'Media annotations saved' })).toBeTruthy();
    expect(renderer.root.findByProps({ children: 'Training attempt logged' })).toBeTruthy();
  });

  it('selects all and deletes selected notifications from the feed', async () => {
    await AsyncStorage.setItem(
      NOTIFICATION_EVENTS_KEY,
      JSON.stringify([
        createCourseAddedNotificationEvent({
          courseId: 'course-1',
          courseName: 'New Course',
          createdAt: '2026-05-20T10:00:00.000Z',
        }),
        createCourseDeletedNotificationEvent({
          courseId: 'course-2',
          courseName: 'Deleted Course',
          createdAt: '2026-05-20T12:00:00.000Z',
        }),
      ]),
    );

    const renderer = await renderNotification();

    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-select-mode' }).props.onPress();
    });
    await act(async () => {
      renderer.root.findByProps({ testID: 'notification-select-all' }).props.onPress();
    });
    await act(async () => {
      await renderer.root.findByProps({ testID: 'notification-delete-selected' }).props.onPress();
    });

    expect(renderer.root.findAllByProps({ children: 'Course added' })).toHaveLength(0);
    expect(renderer.root.findAllByProps({ children: 'Course deleted' })).toHaveLength(0);
    const deletedIds = await AsyncStorage.getItem('coursewalk:deletedNotifications');
    expect(deletedIds).toContain('course-added:course-1:2026-05-20T10:00:00.000Z');
    expect(deletedIds).toContain('course-deleted:course-2:2026-05-20T12:00:00.000Z');
  });
});
