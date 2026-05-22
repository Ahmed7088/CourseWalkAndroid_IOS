import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { barnProfileHero } from '../../../assets';
import Header from '../../components/Header';
import {
  getCoursesByUser,
  requeueDeadLetterCourseOperations,
  syncPendingCourseOperations,
} from '../../redux/features/courseSlice';
import { AppDispatch, RootState } from '../../redux/store';
import { Colors } from '../../theme';
import {
  buildNotifications,
  createMediaAnnotationNotificationEvent,
  createTrainingDiaryNotificationEvent,
  deleteNotificationIds,
  filterNotifications,
  formatNotificationTime,
  getMediaAnnotationLayersForCourse,
  getNotificationUnreadCount,
  getTrainingDiaryAttemptsForCourse,
  groupNotifications,
  loadMediaAnnotationStore,
  loadDeletedNotificationIds,
  loadNotificationEvents,
  loadPendingEmailConfirmation,
  loadReadNotificationIds,
  loadTrainingDiaryStore,
  markNotificationIdsRead,
  Screens,
  type MediaAnnotationStore,
  type NotificationFilter,
  type NotificationItem,
  type StoredNotificationEvent,
  type TrainingDiaryStore,
} from '../../utils';
import { Fonts } from '../../utils';

type Props = {
  navigation: any;
};

const FILTERS: Array<{ key: NotificationFilter; label: string; icon: string }> = [
  { key: 'all', label: 'All', icon: 'sparkles-outline' },
  { key: 'comments', label: 'Comments', icon: 'chatbubbles-outline' },
  { key: 'sync', label: 'Sync', icon: 'cloud-upload-outline' },
  { key: 'account', label: 'Account', icon: 'person-circle-outline' },
  { key: 'activity', label: 'Activity', icon: 'share-social-outline' },
  { key: 'course-added', label: 'Add Course', icon: 'add-circle-outline' },
  { key: 'course-updated', label: 'Course Updates', icon: 'create-outline' },
  { key: 'course-deleted', label: 'Deleted', icon: 'trash-outline' },
  { key: 'media-annotation', label: 'Annotations', icon: 'brush-outline' },
  { key: 'training-diary', label: 'Diary', icon: 'journal-outline' },
];

const toneConfig = {
  comment: {
    icon: 'chatbubble-ellipses-outline',
    background: 'rgba(247, 184, 75, 0.16)',
    color: Colors.accentDeep,
  },
  warning: {
    icon: 'alert-circle-outline',
    background: 'rgba(196, 77, 61, 0.13)',
    color: Colors.danger,
  },
  success: {
    icon: 'checkmark-circle-outline',
    background: 'rgba(31, 138, 91, 0.13)',
    color: Colors.success,
  },
  account: {
    icon: 'person-circle-outline',
    background: 'rgba(16, 17, 20, 0.08)',
    color: Colors.ink,
  },
  activity: {
    icon: 'share-social-outline',
    background: 'rgba(247, 184, 75, 0.16)',
    color: Colors.accentDeep,
  },
};

function Notification({ navigation }: Props): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const courses = useSelector((state: RootState) => state.course.courses);
  const syncPendingCount = useSelector((state: RootState) => state.course.syncPendingCount);
  const deadLetterCount = useSelector((state: RootState) => state.course.deadLetterCount);
  const syncError = useSelector((state: RootState) => state.course.syncError);
  const userStatus = useSelector((state: RootState) => state.user.status);
  const userError = useSelector((state: RootState) => state.user.error);
  const [events, setEvents] = useState<StoredNotificationEvent[]>([]);
  const [mediaAnnotationStore, setMediaAnnotationStore] = useState<MediaAnnotationStore>({});
  const [trainingDiaryStore, setTrainingDiaryStore] = useState<TrainingDiaryStore>({});
  const [readIds, setReadIds] = useState<string[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [pendingEmail, setPendingEmail] = useState<{ email: string; createdAt: string } | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<NotificationFilter>('all');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadLocalNotificationState = useCallback(async () => {
    setLoading(true);
    try {
      const [
        nextEvents,
        nextReadIds,
        nextDeletedIds,
        nextPendingEmail,
        nextMediaAnnotationStore,
        nextTrainingDiaryStore,
      ] = await Promise.all([
        loadNotificationEvents(),
        loadReadNotificationIds(),
        loadDeletedNotificationIds(),
        loadPendingEmailConfirmation(),
        loadMediaAnnotationStore(),
        loadTrainingDiaryStore(),
      ]);
      setEvents(nextEvents);
      setReadIds(nextReadIds);
      setDeletedIds(nextDeletedIds);
      setPendingEmail(nextPendingEmail);
      setMediaAnnotationStore(nextMediaAnnotationStore);
      setTrainingDiaryStore(nextTrainingDiaryStore);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const load = async () => {
        await loadLocalNotificationState();
      };

      if (isActive) {
        load();
      }

      return () => {
        isActive = false;
      };
    }, [loadLocalNotificationState]),
  );

  const derivedCourseActivityEvents = useMemo(
    () =>
      courses.flatMap(course => {
        const annotationEvents = getMediaAnnotationLayersForCourse(course, mediaAnnotationStore)
          .filter(layer => layer.marks.length > 0)
          .map(layer =>
            createMediaAnnotationNotificationEvent({
              courseId: course?._id,
              courseName: course?.name,
              annotationCount: layer.marks.length,
              mediaType: layer.target.mediaType,
              videoTimestampSeconds: layer.target.videoTimestampSeconds,
              createdAt: layer.updatedAt,
            }),
          );

        const diaryEvents = getTrainingDiaryAttemptsForCourse(course, trainingDiaryStore).map(attempt =>
          createTrainingDiaryNotificationEvent({
            courseId: course?._id,
            courseName: course?.name,
            actualTimeSeconds: attempt.actualTimeSeconds,
            faults: attempt.faults,
            refusals: attempt.refusals,
            isUpdate: attempt.updatedAt !== attempt.createdAt,
            createdAt: attempt.updatedAt,
          }),
        );

        return [...annotationEvents, ...diaryEvents];
      }),
    [courses, mediaAnnotationStore, trainingDiaryStore],
  );

  const notifications = useMemo(
    () =>
      buildNotifications({
        courses,
        events: [...events, ...derivedCourseActivityEvents],
        readIds,
        deletedIds,
        pendingEmailConfirmation: pendingEmail,
        syncPendingCount,
        deadLetterCount,
        syncError,
        accountError: userStatus === 'failed' ? userError : null,
      }),
    [
      courses,
      deadLetterCount,
      deletedIds,
      derivedCourseActivityEvents,
      events,
      pendingEmail,
      readIds,
      syncError,
      syncPendingCount,
      userError,
      userStatus,
    ],
  );
  const filteredNotifications = useMemo(
    () => filterNotifications(notifications, selectedFilter),
    [notifications, selectedFilter],
  );
  const visibleNotificationIds = useMemo(
    () => filteredNotifications.map(item => item.id),
    [filteredNotifications],
  );
  const selectedNotificationSet = useMemo(
    () => new Set(selectedNotificationIds),
    [selectedNotificationIds],
  );
  const selectedVisibleCount = selectedNotificationIds.filter(id =>
    visibleNotificationIds.includes(id),
  ).length;
  const allVisibleSelected =
    visibleNotificationIds.length > 0 &&
    visibleNotificationIds.every(id => selectedNotificationSet.has(id));
  const sections = useMemo(
    () => groupNotifications(filteredNotifications),
    [filteredNotifications],
  );
  const unreadCount = getNotificationUnreadCount(notifications);

  const markAsRead = async (ids: string[]) => {
    const nextReadIds = await markNotificationIdsRead(ids);
    setReadIds(nextReadIds);
  };

  const handleMarkAllRead = async () => {
    await markAsRead(notifications.map(item => item.id));
  };

  const enterSelectionMode = () => {
    setSelectionMode(true);
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedNotificationIds([]);
  };

  const toggleNotificationSelection = (id: string) => {
    setSelectedNotificationIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedNotificationIds(current =>
        current.filter(id => !visibleNotificationIds.includes(id)),
      );
      return;
    }

    setSelectedNotificationIds(current =>
      Array.from(new Set([...current, ...visibleNotificationIds])),
    );
  };

  const handleDeleteSelectedNotifications = async () => {
    if (!selectedNotificationIds.length) return;

    const idsToDelete = [...selectedNotificationIds];
    const nextDeletedIds = await deleteNotificationIds(idsToDelete);
    setDeletedIds(nextDeletedIds);
    setEvents(current => current.filter(event => !idsToDelete.includes(event.id)));
    exitSelectionMode();
  };

  const handleSyncAction = async () => {
    setSyncing(true);
    try {
      if (deadLetterCount > 0) {
        await dispatch(requeueDeadLetterCourseOperations());
      }
      await dispatch(syncPendingCourseOperations());
      await dispatch(getCoursesByUser());
      await loadLocalNotificationState();
    } finally {
      setSyncing(false);
    }
  };

  const openCourse = (item: NotificationItem) => {
    const course = courses.find(current => current._id === item.courseId);
    if (!course) return;

    navigation.navigate(Screens.CourseStack, {
      screen: Screens.CourseDetails,
      params: { course },
    });
  };

  const openEmailConfirmation = (email?: string) => {
    if (!email) return;

    const parentNavigation = navigation.getParent?.();
    if (parentNavigation) {
      parentNavigation.navigate(Screens.EmailConfirmation, { email });
      return;
    }

    navigation.navigate(Screens.EmailConfirmation, { email });
  };

  const handleNotificationPress = async (item: NotificationItem) => {
    await markAsRead([item.id]);

    if (item.kind === 'sync-failed') {
      await handleSyncAction();
      return;
    }

    if (item.kind === 'email-confirmation') {
      openEmailConfirmation(item.email);
      return;
    }

    if (item.kind === 'course-deleted') {
      return;
    }

    if (item.courseId) {
      openCourse(item);
    }
  };

  const renderFilter = ({ key, label, icon }: (typeof FILTERS)[number]) => {
    const isActive = selectedFilter === key;

    return (
      <TouchableOpacity
        key={key}
        testID={`notification-filter-${key}`}
        style={[styles.filterChip, isActive && styles.filterChipActive]}
        onPress={() => setSelectedFilter(key)}
      >
        <Icon
          name={icon}
          size={hp(1.6)}
          color={isActive ? Colors.ink : Colors.inkMuted}
        />
        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const tone = toneConfig[item.tone];
    const selected = selectedNotificationSet.has(item.id);

    return (
      <TouchableOpacity
        testID={`notification-card-${item.id}`}
        activeOpacity={0.85}
        style={[
          styles.notificationCard,
          !item.read && styles.notificationCardUnread,
          selected && styles.notificationCardSelected,
        ]}
        onLongPress={() => {
          setSelectionMode(true);
          toggleNotificationSelection(item.id);
        }}
        onPress={() => {
          if (selectionMode) {
            toggleNotificationSelection(item.id);
            return;
          }
          handleNotificationPress(item);
        }}
      >
        {selectionMode && (
          <View
            testID={`notification-select-indicator-${item.id}`}
            style={[styles.selectionCircle, selected && styles.selectionCircleSelected]}
          >
            {selected && <Icon name="checkmark" size={hp(1.7)} color={Colors.ink} />}
          </View>
        )}
        <View style={[styles.iconWrap, { backgroundColor: tone.background }]}>
          <Icon name={tone.icon} size={hp(2.5)} color={tone.color} />
        </View>
        <View style={styles.notificationBody}>
          <View style={styles.notificationTitleRow}>
            <Text numberOfLines={1} style={styles.notificationTitle}>{item.title}</Text>
            {!item.read && <View testID="notification-unread-dot" style={styles.unreadDot} />}
          </View>
          <Text numberOfLines={2} style={styles.notificationMessage}>{item.message}</Text>
          <View style={styles.notificationFooter}>
            <Text style={styles.notificationTime}>{formatNotificationTime(item.createdAt)}</Text>
            {item.courseName && (
              <Text numberOfLines={1} style={styles.courseLabel}>{item.courseName}</Text>
            )}
            {item.actionLabel && (
              <Text style={styles.actionLabel}>{syncing && item.kind === 'sync-failed' ? 'Working...' : item.actionLabel}</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View testID="notifications-empty-state" style={styles.emptyState}>
      <Image source={barnProfileHero} resizeMode="cover" style={styles.emptyImage} />
      <View style={styles.emptyIconWrap}>
        <Icon name="checkmark-done-circle-outline" size={hp(4.5)} color={Colors.accent} />
      </View>
      <Text style={styles.emptyTitle}>Everything important is handled</Text>
      <Text style={styles.emptyText}>
        Coach feedback, sync health, account reminders, and course activity will appear here.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Header
        backIcon={false}
        Title="Notifications"
        navigation={navigation}
        onPressBack={() => navigation.navigate('Courses')}
      />
      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        renderItem={renderNotification}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>{section.title}</Text>
        )}
        ListHeaderComponent={(
          <View style={styles.headerContent}>
            <View style={styles.hero}>
              <View>
                <Text style={styles.heroEyebrow}>Notification Center</Text>
                <Text style={styles.heroTitle}>
                  {unreadCount > 0
                    ? `${unreadCount} update${unreadCount === 1 ? '' : 's'} ${unreadCount === 1 ? 'needs' : 'need'} attention`
                    : 'You are all caught up'}
                </Text>
              </View>
              <View style={styles.headerActionStack}>
                <TouchableOpacity
                  testID="notification-mark-all-read"
                  disabled={notifications.length === 0}
                  style={[
                    styles.markReadButton,
                    notifications.length === 0 && styles.markReadButtonDisabled,
                  ]}
                  onPress={handleMarkAllRead}
                >
                  <Icon name="checkmark-done-outline" size={hp(1.8)} color={Colors.ink} />
                  <Text style={styles.markReadText}>Mark all read</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="notification-select-mode"
                  disabled={notifications.length === 0}
                  style={[
                    styles.selectModeButton,
                    notifications.length === 0 && styles.markReadButtonDisabled,
                  ]}
                  onPress={selectionMode ? exitSelectionMode : enterSelectionMode}
                >
                  <Icon
                    name={selectionMode ? 'close-outline' : 'checkbox-outline'}
                    size={hp(1.8)}
                    color={Colors.neutral1}
                  />
                  <Text style={styles.selectModeText}>{selectionMode ? 'Cancel' : 'Select'}</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.filterRow}>{FILTERS.map(renderFilter)}</View>
            {selectionMode && (
              <View style={styles.selectionToolbar}>
                <Text style={styles.selectionToolbarText}>
                  {selectedVisibleCount} selected
                </Text>
                <TouchableOpacity
                  testID="notification-select-all"
                  style={styles.selectionToolbarButton}
                  onPress={toggleSelectAllVisible}
                >
                  <Text style={styles.selectionToolbarButtonText}>
                    {allVisibleSelected ? 'Clear' : 'Select all'}
                  </Text>
                </TouchableOpacity>
                {selectedNotificationIds.length > 0 && (
                  <TouchableOpacity
                    testID="notification-delete-selected"
                    style={styles.selectionDeleteButton}
                    onPress={handleDeleteSelectedNotifications}
                  >
                    <Icon name="trash-outline" size={hp(1.6)} color={Colors.neutral1} />
                    <Text style={styles.selectionDeleteText}>Delete</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={loading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={Colors.accent} />
          </View>
        ) : renderEmptyState}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  listContent: {
    paddingBottom: hp(12),
  },
  headerContent: {
    paddingHorizontal: wp(5),
    paddingTop: hp(1.4),
  },
  hero: {
    backgroundColor: Colors.secondary3,
    borderRadius: hp(2.6),
    padding: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
    elevation: 5,
  },
  heroEyebrow: {
    color: Colors.accent,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.05),
    width: wp(48),
    marginTop: hp(0.4),
  },
  headerActionStack: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: wp(2),
  },
  markReadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: hp(1.6),
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.8),
  },
  markReadButtonDisabled: {
    opacity: 0.45,
  },
  markReadText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(0.8),
  },
  selectModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDeep,
    borderRadius: hp(1.6),
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.8),
    marginTop: hp(0.75),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  selectModeText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(0.8),
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.4),
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: hp(1.5),
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.7),
    marginRight: wp(1.2),
    marginBottom: hp(0.8),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.08)',
  },
  filterChipActive: {
    backgroundColor: Colors.secondary2,
    borderColor: Colors.accent,
  },
  filterText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginLeft: wp(0.8),
  },
  filterTextActive: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  selectionToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.8),
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.9),
    marginTop: hp(0.6),
    marginBottom: hp(0.4),
  },
  selectionToolbarText: {
    flex: 1,
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
  },
  selectionToolbarButton: {
    borderRadius: hp(1.4),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.65),
    marginLeft: wp(1.2),
  },
  selectionToolbarButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
  },
  selectionDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.4),
    backgroundColor: Colors.danger,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.65),
    marginLeft: wp(1.2),
  },
  selectionDeleteText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(0.6),
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.9),
    marginTop: hp(1.6),
    marginBottom: hp(0.7),
    paddingHorizontal: wp(5),
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: hp(2),
    marginHorizontal: wp(5),
    marginBottom: hp(1),
    padding: wp(3.2),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  notificationCardUnread: {
    borderColor: 'rgba(247, 184, 75, 0.72)',
  },
  notificationCardSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.secondary2,
  },
  selectionCircle: {
    width: hp(2.7),
    height: hp(2.7),
    borderRadius: hp(1.35),
    borderWidth: 1.5,
    borderColor: Colors.inkMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(2),
    marginTop: hp(0.9),
    backgroundColor: Colors.surface,
  },
  selectionCircleSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accent,
  },
  iconWrap: {
    width: hp(4.6),
    height: hp(4.6),
    borderRadius: hp(2.3),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(3),
  },
  notificationBody: {
    flex: 1,
  },
  notificationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
    flex: 1,
  },
  unreadDot: {
    width: hp(0.9),
    height: hp(0.9),
    borderRadius: hp(0.45),
    backgroundColor: Colors.accent,
    marginLeft: wp(1),
  },
  notificationMessage: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.42),
    lineHeight: hp(2.05),
    marginTop: hp(0.45),
  },
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: hp(0.8),
  },
  notificationTime: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.22),
    marginRight: wp(2),
  },
  courseLabel: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.22),
    maxWidth: wp(28),
    marginRight: wp(2),
  },
  actionLabel: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
  },
  emptyState: {
    marginHorizontal: wp(5),
    marginTop: hp(5),
    borderRadius: hp(2.6),
    backgroundColor: Colors.surface,
    alignItems: 'center',
    paddingHorizontal: wp(7),
    paddingVertical: hp(4),
    overflow: 'hidden',
  },
  emptyImage: {
    width: '100%',
    height: hp(13),
    borderRadius: hp(1.8),
    marginBottom: hp(1.4),
  },
  emptyIconWrap: {
    width: hp(7),
    height: hp(7),
    borderRadius: hp(3.5),
    backgroundColor: Colors.secondary3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(1.4),
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
    textAlign: 'center',
  },
  emptyText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.45),
    textAlign: 'center',
    lineHeight: hp(2.1),
    marginTop: hp(0.8),
  },
  loadingState: {
    paddingTop: hp(8),
  },
});

export default Notification;
