// screens/Courses.tsx
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  ImageBackground,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import Icon from 'react-native-vector-icons/Ionicons';

import { useDispatch, useSelector } from 'react-redux';
import { barnAuthHero, barnEmptyCourses } from '../../../../assets';
import {
  BottomSheet,
  Cards,
  CourseEmptyState,
  CourseOrganizationSheet,
  CourseSegmentedControls,
  CustomBottomComponent,
  Header,
  Modal,
  OfflineSyncCenter,
} from '../../../components';
import type { CustomBottomSheetRef } from '../../../components/CustomBottomComponent';
import {
  deleteCourse,
  getCoursesByUser,
  requeueDeadLetterCourseOperations,
  syncPendingCourseOperations,
} from '../../../redux/features/courseSlice';
import { AppDispatch, RootState } from '../../../redux/store';
import { Colors } from '../../../theme';
import {
  Fonts,
  Screens,
  getMediaAnnotationLayersForCourse,
  loadMediaAnnotationStore,
  loadTrainingDiaryStore,
  type MediaAnnotationStore,
  type TrainingDiaryStore,
} from '../../../utils';
import {
  exportPremiumCoursePdf,
  openExportedCoursePdf,
} from '../../../utils/coursePdfExport';
import {
  DashboardCourse,
  FavoriteVenue,
  formatDashboardDate,
  getDashboardTotals,
  getFavoriteVenues,
  getOfflineSyncDisplayState,
  getRecentCourses,
  getCourseSyncStatus,
  getUpcomingCourses,
} from '../../../utils/courseDashboard';
import {
  COURSE_DIFFICULTY_LEVELS,
  DEFAULT_COURSE_FILTER_STATE,
  applyCourseFilters,
  countActiveCourseFilters,
  createDefaultCourseOrganizationMetadata,
  deriveCourseFilterOptions,
  filterCourseFilterOptions,
  getCourseOrganizationMetadata,
  getRecentOrganizationTags,
  hasActiveCourseFilters,
  loadCourseOrganizationStore,
  saveCourseOrganizationForCourse,
  toggleFilterValue,
  type CourseDifficulty,
  type CourseFilterOption,
  type CourseFilterState,
  type CourseOrganizationMetadata,
  type CourseOrganizationStore,
} from '../../../utils/courseFilters';
import type {
  CourseCardSyncStatus,
  CourseMediaType,
} from '../../../utils/courseDashboard';

const isSelectedFilterValue = <T extends string | number>(values: T[], value: T) =>
  values.some(item => String(item).trim().toLowerCase() === String(value).trim().toLowerCase());

const DATE_PRESETS: Array<{ label: string; value: CourseFilterState['datePreset'] }> = [
  { label: 'All dates', value: 'all' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Past', value: 'past' },
  { label: 'Last 30d', value: 'last30' },
  { label: 'Next 30d', value: 'next30' },
];

const MEDIA_FILTERS: CourseMediaType[] = ['Image', 'Video', 'No media'];
const SYNC_FILTERS: Array<{ label: string; value: CourseCardSyncStatus }> = [
  { label: 'Synced', value: 'synced' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
];

type CourseDashboardSegment = 'all' | 'drafts' | 'pending' | 'synced' | 'favorites';

const isDraftCourse = (course: DashboardCourse) => {
  const id = String(course._id || '').trim().toLowerCase();
  return !id || id.startsWith('local_') || id.startsWith('local-');
};

const Courses = ({ navigation }: { navigation: any }) => {
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(true);
  const bottomSheetRef = useRef<any>(null);
  const syncCenterRef = useRef<CustomBottomSheetRef | null>(null);
  const filterSheetRef = useRef<CustomBottomSheetRef | null>(null);
  const organizationSheetRef = useRef<CustomBottomSheetRef | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const [showMessage, setShowMessage] = useState(false);
  const [message, setMessage] = useState(':');
  const { courses } = useSelector((state: RootState) => state.course);
  const syncPendingCount = useSelector(
    (state: RootState) => state.course.syncPendingCount,
  );
  const syncLastSuccessAt = useSelector(
    (state: RootState) => state.course.syncLastSuccessAt,
  );
  const syncError = useSelector((state: RootState) => state.course.syncError);
  const deadLetterCount = useSelector(
    (state: RootState) => state.course.deadLetterCount,
  );
  const syncPendingCourseIds = useSelector(
    (state: RootState) => state.course.syncPendingCourseIds || [],
  );
  const syncDeadLetterCourseIds = useSelector(
    (state: RootState) => state.course.syncDeadLetterCourseIds || [],
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedFilters, setAppliedFilters] = useState<CourseFilterState>(
    DEFAULT_COURSE_FILTER_STATE,
  );
  const [draftFilters, setDraftFilters] = useState<CourseFilterState>(
    DEFAULT_COURSE_FILTER_STATE,
  );
  const [venueFilterSearchTerm, setVenueFilterSearchTerm] = useState('');
  const [selectedSegment, setSelectedSegment] = useState<CourseDashboardSegment>('all');
  const [organizationStore, setOrganizationStore] = useState<CourseOrganizationStore>({});
  const [mediaAnnotationStore, setMediaAnnotationStore] = useState<MediaAnnotationStore>({});
  const [trainingDiaryStore, setTrainingDiaryStore] = useState<TrainingDiaryStore>({});
  const [organizingCourse, setOrganizingCourse] = useState<DashboardCourse | null>(null);
  const [exportingCourseId, setExportingCourseId] = useState<string | null>(null);

  const allCourses = useMemo<DashboardCourse[]>(
    () => (Array.isArray(courses) ? courses : []),
    [courses],
  );

  const dashboardTotals = useMemo(() => getDashboardTotals(allCourses), [allCourses]);
  const recentCourses = useMemo(() => getRecentCourses(allCourses, 5), [allCourses]);
  const upcomingCourses = useMemo(() => getUpcomingCourses(allCourses), [allCourses]);
  const favoriteVenues = useMemo(() => getFavoriteVenues(allCourses), [allCourses]);
  const filterOptions = useMemo(
    () => deriveCourseFilterOptions(allCourses, organizationStore),
    [allCourses, organizationStore],
  );
  const recentTags = useMemo(
    () => getRecentOrganizationTags(organizationStore),
    [organizationStore],
  );
  const filteredVenueOptions = useMemo(
    () => filterCourseFilterOptions(filterOptions.venues, venueFilterSearchTerm),
    [filterOptions.venues, venueFilterSearchTerm],
  );
  const activeFilters = useMemo(
    () => ({
      ...appliedFilters,
      searchTerm,
    }),
    [appliedFilters, searchTerm],
  );
  const activeFilterCount = useMemo(
    () => countActiveCourseFilters(activeFilters),
    [activeFilters],
  );
  const segmentCounts = useMemo(() => {
    return allCourses.reduce(
      (counts, course) => {
        const syncStatus = getCourseSyncStatus(
          course,
          syncPendingCourseIds,
          syncDeadLetterCourseIds,
        );
        const organization = getCourseOrganizationMetadata(course, organizationStore);

        counts.all += 1;
        if (isDraftCourse(course)) counts.drafts += 1;
        if (syncStatus === 'pending') counts.pending += 1;
        if (syncStatus === 'synced') counts.synced += 1;
        if (organization.favorite) counts.favorites += 1;
        return counts;
      },
      {
        all: 0,
        drafts: 0,
        pending: 0,
        synced: 0,
        favorites: 0,
      },
    );
  }, [allCourses, organizationStore, syncDeadLetterCourseIds, syncPendingCourseIds]);
  const courseSegments = useMemo(
    () => [
      { key: 'all' as const, label: 'All', count: segmentCounts.all },
      { key: 'drafts' as const, label: 'Drafts', count: segmentCounts.drafts },
      { key: 'pending' as const, label: 'Pending', count: segmentCounts.pending },
      { key: 'synced' as const, label: 'Synced', count: segmentCounts.synced },
      { key: 'favorites' as const, label: 'Favorites', count: segmentCounts.favorites },
    ],
    [segmentCounts],
  );
  const selectedSegmentLabel =
    courseSegments.find(segment => segment.key === selectedSegment)?.label || 'All';
  const syncDisplayState = useMemo(
    () =>
      getOfflineSyncDisplayState({
        pendingCount: syncPendingCount,
        deadLetterCount,
        syncError,
        lastSuccessAt: syncLastSuccessAt,
      }),
    [deadLetterCount, syncError, syncLastSuccessAt, syncPendingCount],
  );

  const segmentedCourses = useMemo(() => {
    if (selectedSegment === 'all') return allCourses;

    return allCourses.filter(course => {
      const syncStatus = getCourseSyncStatus(
        course,
        syncPendingCourseIds,
        syncDeadLetterCourseIds,
      );

      if (selectedSegment === 'drafts') return isDraftCourse(course);
      if (selectedSegment === 'pending') return syncStatus === 'pending';
      if (selectedSegment === 'synced') return syncStatus === 'synced';
      return getCourseOrganizationMetadata(course, organizationStore).favorite;
    });
  }, [
    allCourses,
    organizationStore,
    selectedSegment,
    syncDeadLetterCourseIds,
    syncPendingCourseIds,
  ]);

  const visibleCourses = useMemo(() => {
    return applyCourseFilters(segmentedCourses, activeFilters, organizationStore, {
      pendingCourseIds: syncPendingCourseIds,
      failedCourseIds: syncDeadLetterCourseIds,
    });
  }, [activeFilters, organizationStore, segmentedCourses, syncDeadLetterCourseIds, syncPendingCourseIds]);

  const syncNeedsAttention = syncDisplayState.tone === 'failed' || syncDisplayState.tone === 'pending';

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchCourses = async () => {
        try {
          setRefreshing(true);
          const organization = await loadCourseOrganizationStore();
          if (isActive) setOrganizationStore(organization);
          const annotations = await loadMediaAnnotationStore();
          if (isActive) setMediaAnnotationStore(annotations);
          const trainingDiary = await loadTrainingDiaryStore();
          if (isActive) setTrainingDiaryStore(trainingDiary);
          const resultAction = await dispatch(getCoursesByUser());
          if (!isActive) return;
          if (!getCoursesByUser.fulfilled.match(resultAction)) {
            if ((resultAction?.payload as any)?.error === 'jwt expired') {
              setMessage('2: Your session has expired. Please log in again.');
              setShowMessage(true);
            }
          }
        } catch {
          if (!isActive) return;
          setMessage('2: Unexpected error occurred.');
          setShowMessage(true);
        } finally {
          if (isActive) setRefreshing(false);
        }
      };

      fetchCourses();

      return () => {
        isActive = false;
        bottomSheetRef?.current?.close();
      };
    }, [dispatch]),
  );

  React.useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      if (state.isConnected) {
        dispatch(syncPendingCourseOperations());
      }
    });

    return unsubscribe;
  }, [dispatch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await dispatch(syncPendingCourseOperations());
    await dispatch(getCoursesByUser());
    setRefreshing(false);
  };

  const handleRetrySync = async () => {
    setRefreshing(true);
    await dispatch(syncPendingCourseOperations());
    await dispatch(getCoursesByUser());
    setRefreshing(false);
  };

  const handleRequeueDeadLetter = async () => {
    setRefreshing(true);
    await dispatch(requeueDeadLetterCourseOperations());
    await dispatch(syncPendingCourseOperations());
    await dispatch(getCoursesByUser());
    setRefreshing(false);
  };

  const handleToggleBottomSheet = useCallback(() => {
    bottomSheetRef.current?.open();
  }, []);

  const handleNoMediaAdd = useCallback(() => {
    navigation.navigate(Screens.AddCourse, { image: '' });
  }, [navigation]);

  const handleTrySampleCourse = useCallback(() => {
    navigation.navigate(Screens.AddCourse, {
      image: '',
      courseDraft: {
        name: 'Sample Training Course',
        date: new Date().toISOString(),
        courseDesigner: 'Coach Sample',
        venue: 'Training Arena',
        timeAllowed: '72s',
      },
      mapObstacles: [
        {
          fenceType: 'Vertical',
          strides: '5',
          line: 'Straight',
          riderNotes: 'Establish rhythm early.',
          number: 1,
          x: 18,
          y: 30,
          rotation: 0,
          color: Colors.accent,
        },
        {
          fenceType: 'Oxer',
          strides: '6',
          line: 'Bend',
          riderNotes: 'Look through the turn.',
          number: 2,
          x: 58,
          y: 46,
          rotation: 16,
          color: '#61A5C2',
        },
        {
          fenceType: 'Vertical',
          strides: '4',
          line: 'Broken',
          riderNotes: 'Keep the canter balanced.',
          number: 3,
          x: 78,
          y: 72,
          rotation: -12,
          color: '#7CC58A',
        },
      ],
      mapUpdatedAt: Date.now(),
    });
  }, [navigation]);

  const clearFilters = () => {
    Keyboard.dismiss();
    setSearchTerm('');
    setAppliedFilters(DEFAULT_COURSE_FILTER_STATE);
    setDraftFilters(DEFAULT_COURSE_FILTER_STATE);
  };

  const clearDashboardView = () => {
    clearFilters();
    setSelectedSegment('all');
  };

  const handleVenueFilter = (venue: string) => {
    Keyboard.dismiss();
    setSearchTerm('');
    setAppliedFilters(current => ({
      ...current,
      venues: toggleFilterValue(current.venues, venue),
    }));
    setDraftFilters(current => ({
      ...current,
      venues: toggleFilterValue(current.venues, venue),
    }));
  };

  const openFilterSheet = () => {
    setDraftFilters(appliedFilters);
    setVenueFilterSearchTerm('');
    filterSheetRef.current?.open();
  };

  const applyDraftFilters = () => {
    Keyboard.dismiss();
    setAppliedFilters(draftFilters);
    filterSheetRef.current?.close();
  };

  const resetDraftFilters = () => {
    setDraftFilters(DEFAULT_COURSE_FILTER_STATE);
    setVenueFilterSearchTerm('');
  };

  const clearAllFilters = () => {
    clearDashboardView();
    filterSheetRef.current?.close();
  };

  const updateDraftFilters = (updater: (current: CourseFilterState) => CourseFilterState) => {
    setDraftFilters(current => updater(current));
  };

  const updateDraftArrayFilter = <T extends string | number>(
    key: keyof Pick<CourseFilterState, 'venues' | 'designers' | 'mediaTypes' | 'syncStatuses' | 'difficulties' | 'tags'>,
    value: T,
  ) => {
    updateDraftFilters(current => ({
      ...current,
      [key]: toggleFilterValue((current[key] as T[]) || [], value),
    }));
  };

  const openOrganizationSheet = (course: DashboardCourse) => {
    setOrganizingCourse(course);
    organizationSheetRef.current?.open();
  };

  const saveOrganizationMetadata = async (metadata: CourseOrganizationMetadata) => {
    if (!organizingCourse) return;

    const next = await saveCourseOrganizationForCourse(
      organizingCourse,
      metadata,
      organizationStore,
    );
    setOrganizationStore(next);
  };

  const toggleCourseFavorite = async (course: DashboardCourse) => {
    const current = getCourseOrganizationMetadata(course, organizationStore);
    const next = await saveCourseOrganizationForCourse(
      course,
      {
        ...current,
        favorite: !current.favorite,
        updatedAt: new Date().toISOString(),
      },
      organizationStore,
    );
    setOrganizationStore(next);
  };

  const handleExportCoursePdf = async (course: DashboardCourse) => {
    const courseKey = String(course?._id || course?.name || 'course');
    if (exportingCourseId) return;

    setExportingCourseId(courseKey);
    try {
      const result = await exportPremiumCoursePdf({
        course: course as DashboardCourse & { timeAllowed?: string; [key: string]: unknown },
        mediaAnnotationStore,
        trainingDiaryStore,
      });
      await openExportedCoursePdf(result);
    } catch (error: any) {
      Alert.alert('Export failed', error?.message || 'Could not create or open PDF');
    } finally {
      setExportingCourseId(null);
    }
  };

  const handleDeleteCourse = async (type: string) => {
    if (type === 'course') {
      setShowMessage(false);
      setRefreshing(true);
      try {
        const result = await dispatch(deleteCourse(selectedCourse?._id));
        if (deleteCourse.fulfilled.match(result)) {
          setMessage('1:Course deleted Successfully!');
        } else if (
          (result as any)?.message === 'Network Error' ||
          (result as any)?.message === 'Network request failed' ||
          (result as any)?.code === 'ERR_NETWORK'
        ) {
          setMessage('2:Network error. Please check your internet connection.');
        } else if (deleteCourse.rejected.match(result)) {
          setMessage('2:Failed to delete course. Please try again.');
        }
      } catch {
        setMessage('2:Something went wrong. Please try again.');
      } finally {
        setRefreshing(false);
        setShowMessage(true);
      }
      return;
    }

    setShowMessage(false);
    setMessage('11:Are you sure you want to delete this course?');
    setShowMessage(true);
  };

  const openCourseOptions = (course: DashboardCourse) => {
    setSelectedCourse(course);
    setShowMessage(true);
    setMessage('5:Do you want to Edit or delete ' + course.name);
  };

  const handleEditCourse = () => {
    setShowMessage(false);
    navigation.navigate(Screens.EditCourse, { course: selectedCourse });
  };

  const openCourseDetails = (course: DashboardCourse) => {
    navigation.navigate(Screens.CourseDetails, { course });
  };

  const renderCourseItem = ({ item }: { item: DashboardCourse }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => openCourseDetails(item)}
      onLongPress={() => openCourseOptions(item)}>
      <Cards
        navigation={navigation}
        item={item as any}
        syncStatus={getCourseSyncStatus(item, syncPendingCourseIds, syncDeadLetterCourseIds)}
        organization={getCourseOrganizationMetadata(item, organizationStore)}
        annotationLayers={getMediaAnnotationLayersForCourse(item, mediaAnnotationStore)}
        onToggleFavorite={toggleCourseFavorite as any}
        onOrganize={openOrganizationSheet as any}
        onExport={handleExportCoursePdf as any}
        exporting={exportingCourseId === String(item?._id || item?.name || 'course')}
      />
    </TouchableOpacity>
  );

  const renderStat = (label: string, value: string | number, icon: string) => (
    <View style={styles.statItem}>
      <View style={styles.statIcon}>
        <Icon name={icon} size={hp(2.1)} color={Colors.ink} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>{label}</Text>
    </View>
  );

  const renderMiniCourse = (course: DashboardCourse) => (
    <TouchableOpacity
      key={course._id || `${course.name}-${course.date}`}
      activeOpacity={0.88}
      style={styles.miniCourse}
      onPress={() => openCourseDetails(course)}>
      <Text numberOfLines={1} style={styles.miniCourseTitle}>{course.name || 'Untitled Course'}</Text>
      <Text numberOfLines={1} style={styles.miniCourseMeta}>{formatDashboardDate(course.date)}</Text>
      <Text numberOfLines={1} style={styles.miniCourseVenue}>{course.venue || 'No venue'}</Text>
    </TouchableOpacity>
  );

  const renderUpcomingCourse = (course: DashboardCourse) => (
    <TouchableOpacity
      key={course._id || `${course.name}-${course.date}`}
      activeOpacity={0.88}
      style={styles.upcomingItem}
      onPress={() => openCourseDetails(course)}>
      <View style={styles.upcomingDateBadge}>
        <Icon name="calendar-outline" size={hp(2)} color={Colors.ink} />
      </View>
      <View style={styles.upcomingText}>
        <Text numberOfLines={1} style={styles.upcomingTitle}>{course.name || 'Untitled Course'}</Text>
        <Text numberOfLines={1} style={styles.upcomingMeta}>
          {formatDashboardDate(course.date)} • {course.venue || 'No venue'}
        </Text>
      </View>
      <Icon name="chevron-forward" size={hp(2.2)} color={Colors.inkMuted} />
    </TouchableOpacity>
  );

  const renderVenue = (venue: FavoriteVenue) => {
    const selected = isSelectedFilterValue(appliedFilters.venues, venue.name);

    return (
      <TouchableOpacity
        key={venue.name}
        testID={`venue-chip-${venue.name.toLowerCase()}`}
        activeOpacity={0.86}
        style={[styles.venueChip, selected && styles.venueChipSelected]}
        onPress={() => handleVenueFilter(venue.name)}>
        <Icon
          name={selected ? 'star' : 'star-outline'}
          size={hp(1.8)}
          color={selected ? Colors.ink : Colors.accentDeep}
        />
        <Text numberOfLines={1} style={[styles.venueText, selected && styles.venueTextSelected]}>
          {venue.name}
        </Text>
        <Text style={[styles.venueCount, selected && styles.venueCountSelected]}>{venue.count}</Text>
      </TouchableOpacity>
    );
  };

  const renderSyncMiniBanner = () => (
    <TouchableOpacity
      testID="sync-mini-banner"
      activeOpacity={0.86}
      style={[
        styles.syncMiniBanner,
        syncNeedsAttention ? styles.syncMiniBannerAttention : styles.syncMiniBannerHealthy,
      ]}
      onPress={() => syncCenterRef.current?.open()}
    >
      <View style={styles.syncMiniIcon}>
        <Icon
          name={syncDisplayState.icon}
          size={hp(2.1)}
          color={syncNeedsAttention ? Colors.ink : Colors.accent}
        />
      </View>
      <View style={styles.syncMiniTextBlock}>
        <Text style={[styles.syncMiniTitle, !syncNeedsAttention && styles.syncMiniTitleDark]}>
          {syncDisplayState.label}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.syncMiniMessage, !syncNeedsAttention && styles.syncMiniMessageDark]}
        >
          {syncDisplayState.statusMessage}
        </Text>
      </View>
      <Icon
        name="chevron-forward"
        size={hp(2)}
        color={syncNeedsAttention ? Colors.ink : Colors.neutral3}
      />
    </TouchableOpacity>
  );

  const renderFilterOption = <T extends string | number>(
    option: CourseFilterOption<T>,
    selected: boolean,
    onPress: () => void,
    testID: string,
  ) => (
    <TouchableOpacity
      key={String(option.value)}
      testID={testID}
      activeOpacity={0.86}
      style={[styles.sheetChip, selected && styles.sheetChipActive]}
      onPress={onPress}
    >
      <Text style={[styles.sheetChipText, selected && styles.sheetChipTextActive]}>
        {option.label}
      </Text>
      <Text style={[styles.sheetChipCount, selected && styles.sheetChipTextActive]}>
        {option.count}
      </Text>
    </TouchableOpacity>
  );

  const renderFilterSection = (title: string, children: React.ReactNode, emptyCopy?: string) => (
    <View style={styles.sheetSection}>
      <Text style={styles.sheetSectionTitle}>{title}</Text>
      {children || (emptyCopy ? <Text style={styles.sheetEmptyText}>{emptyCopy}</Text> : null)}
    </View>
  );

  const renderFilterSheet = () => (
    <CustomBottomComponent
      ref={filterSheetRef}
      heightRatio={0.88}
      backgroundColor={Colors.secondary3}
      backdropColor={Colors.overlay}
      cornerRadiusDp={hp(2.8)}
      bottomOffsetDp={hp(9.4)}
    >
      <ScrollView
        testID="course-filter-sheet"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.sheetContent}
      >
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetKicker}>Course Filters</Text>
            <Text style={styles.sheetTitle}>Find the right course.</Text>
          </View>
          <TouchableOpacity style={styles.sheetCloseButton} onPress={() => filterSheetRef.current?.close()}>
            <Icon name="close" size={hp(2.4)} color={Colors.neutral1} />
          </TouchableOpacity>
        </View>

        {renderFilterSection(
          'Venue',
          filterOptions.venues.length ? (
            <>
              <View style={styles.venueSearchBar}>
                <Icon name="search-outline" size={hp(1.8)} color={Colors.neutral3} />
                <TextInput
                  testID="filter-venue-search"
                  value={venueFilterSearchTerm}
                  onChangeText={setVenueFilterSearchTerm}
                  placeholder="Search venues"
                  placeholderTextColor={Colors.neutral3}
                  style={styles.venueSearchInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                />
                {venueFilterSearchTerm ? (
                  <TouchableOpacity
                    testID="filter-venue-search-clear"
                    activeOpacity={0.82}
                    onPress={() => setVenueFilterSearchTerm('')}
                    style={styles.venueSearchClear}
                  >
                    <Icon name="close" size={hp(1.5)} color={Colors.neutral1} />
                  </TouchableOpacity>
                ) : null}
              </View>
              {filteredVenueOptions.length ? (
                <View style={styles.sheetChipRow}>
                  {filteredVenueOptions.map(option =>
                    renderFilterOption(
                      option,
                      isSelectedFilterValue(draftFilters.venues, option.value),
                      () => updateDraftArrayFilter('venues', option.value),
                      `filter-venue-${option.value.toLowerCase()}`,
                    ),
                  )}
                </View>
              ) : (
                <Text style={styles.sheetEmptyText}>No venues match that search.</Text>
              )}
            </>
          ) : null,
          'Venues appear after courses are added.',
        )}

        {renderFilterSection(
          'Designer',
          filterOptions.designers.length ? (
            <View style={styles.sheetChipRow}>
              {filterOptions.designers.map(option =>
                renderFilterOption(
                  option,
                  isSelectedFilterValue(draftFilters.designers, option.value),
                  () => updateDraftArrayFilter('designers', option.value),
                  `filter-designer-${option.value.toLowerCase()}`,
                ),
              )}
            </View>
          ) : null,
          'Designers appear after courses are added.',
        )}

        {renderFilterSection(
          'Date',
          <>
            <View style={styles.sheetChipRow}>
              {DATE_PRESETS.map(preset => {
                const selected =
                  draftFilters.datePreset === preset.value &&
                  !draftFilters.dateFrom &&
                  !draftFilters.dateTo;
                return (
                  <TouchableOpacity
                    key={preset.value}
                    testID={`filter-date-${preset.value}`}
                    activeOpacity={0.86}
                    style={[styles.sheetChip, selected && styles.sheetChipActive]}
                    onPress={() =>
                      updateDraftFilters(current => ({
                        ...current,
                        datePreset: preset.value,
                        dateFrom: '',
                        dateTo: '',
                      }))
                    }
                  >
                    <Text style={[styles.sheetChipText, selected && styles.sheetChipTextActive]}>
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.dateRangeRow}>
              <TextInput
                testID="filter-date-from"
                value={draftFilters.dateFrom}
                onChangeText={value =>
                  updateDraftFilters(current => ({
                    ...current,
                    datePreset: 'all',
                    dateFrom: value,
                  }))
                }
                placeholder="From YYYY-MM-DD"
                placeholderTextColor={Colors.neutral3}
                style={styles.dateInput}
              />
              <TextInput
                testID="filter-date-to"
                value={draftFilters.dateTo}
                onChangeText={value =>
                  updateDraftFilters(current => ({
                    ...current,
                    datePreset: 'all',
                    dateTo: value,
                  }))
                }
                placeholder="To YYYY-MM-DD"
                placeholderTextColor={Colors.neutral3}
                style={styles.dateInput}
              />
            </View>
          </>,
        )}

        {renderFilterSection(
          'Media',
          <View style={styles.sheetChipRow}>
            {MEDIA_FILTERS.map(mediaType => {
              const selected = draftFilters.mediaTypes.includes(mediaType);
              return (
                <TouchableOpacity
                  key={mediaType}
                  testID={`filter-media-${mediaType.toLowerCase().replace(/\s+/g, '-')}`}
                  activeOpacity={0.86}
                  style={[styles.sheetChip, selected && styles.sheetChipActive]}
                  onPress={() => updateDraftArrayFilter('mediaTypes', mediaType)}
                >
                  <Text style={[styles.sheetChipText, selected && styles.sheetChipTextActive]}>
                    {mediaType}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>,
        )}

        {renderFilterSection(
          'Offline Status',
          <View style={styles.sheetChipRow}>
            {SYNC_FILTERS.map(option => {
              const selected = draftFilters.syncStatuses.includes(option.value);
              return (
                <TouchableOpacity
                  key={option.value}
                  testID={`filter-sync-${option.value}`}
                  activeOpacity={0.86}
                  style={[styles.sheetChip, selected && styles.sheetChipActive]}
                  onPress={() => updateDraftArrayFilter('syncStatuses', option.value)}
                >
                  <Text style={[styles.sheetChipText, selected && styles.sheetChipTextActive]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>,
        )}

        {renderFilterSection(
          'Favorites',
          <TouchableOpacity
            testID="filter-favorites-only"
            activeOpacity={0.86}
            style={[styles.favoriteFilter, draftFilters.favoritesOnly && styles.favoriteFilterActive]}
            onPress={() =>
              updateDraftFilters(current => ({
                ...current,
                favoritesOnly: !current.favoritesOnly,
              }))
            }
          >
            <Icon
              name={draftFilters.favoritesOnly ? 'star' : 'star-outline'}
              size={hp(2.1)}
              color={draftFilters.favoritesOnly ? Colors.ink : Colors.neutral1}
            />
            <Text
              style={[
                styles.favoriteFilterText,
                draftFilters.favoritesOnly && styles.favoriteFilterTextActive,
              ]}
            >
              Favorites only
            </Text>
          </TouchableOpacity>,
        )}

        {renderFilterSection(
          'Difficulty',
          <View style={styles.sheetChipRow}>
            {COURSE_DIFFICULTY_LEVELS.map(level => {
              const option = filterOptions.difficulties.find(item => item.value === level) || {
                label: `Level ${level}`,
                value: level,
                count: 0,
              };
              return renderFilterOption(
                option,
                draftFilters.difficulties.includes(level),
                () => updateDraftArrayFilter('difficulties', level),
                `filter-difficulty-${level}`,
              );
            })}
          </View>,
        )}

        {renderFilterSection(
          'Tags',
          filterOptions.tags.length ? (
            <View style={styles.sheetChipRow}>
              {filterOptions.tags.map(option =>
                renderFilterOption(
                  option,
                  isSelectedFilterValue(draftFilters.tags, option.value),
                  () => updateDraftArrayFilter('tags', option.value),
                  `filter-tag-${option.value.toLowerCase()}`,
                ),
              )}
            </View>
          ) : null,
          'Tags appear after you organize courses.',
        )}

        <View style={styles.sheetActions}>
          <TouchableOpacity testID="filter-reset" style={styles.resetButton} onPress={resetDraftFilters}>
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="filter-clear-all" style={styles.clearAllButton} onPress={clearAllFilters}>
            <Text style={styles.clearAllButtonText}>Clear all</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="filter-apply" style={styles.applyButton} onPress={applyDraftFilters}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </CustomBottomComponent>
  );

  const ListHeaderComponent = () => (
    <View style={styles.dashboardHeader}>
      <ImageBackground
        source={barnAuthHero}
        resizeMode="cover"
        imageStyle={styles.heroImage}
        style={styles.hero}
      >
        <View style={styles.heroShade} />
        <View style={styles.heroContent}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroKicker}>Course Dashboard</Text>
              <Text style={styles.heroTitle}>Plan the next ride.</Text>
            </View>
            <TouchableOpacity
              testID="offline-sync-pill"
              activeOpacity={0.84}
              style={[
                styles.syncPill,
                syncNeedsAttention ? styles.syncPillAttention : styles.syncPillHealthy,
              ]}
              onPress={() => syncCenterRef.current?.open()}>
              <Icon
                name={syncDisplayState.icon}
                size={hp(1.8)}
                color={syncNeedsAttention ? Colors.ink : Colors.neutral1}
              />
              <Text style={[styles.syncPillText, !syncNeedsAttention && styles.syncPillTextDark]}>
                {syncDisplayState.label}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroStats}>
            {renderStat('Courses', dashboardTotals.totalCourses, 'albums-outline')}
            {renderStat('Fences', dashboardTotals.totalObstacles, 'trail-sign-outline')}
            {renderStat('Upcoming', upcomingCourses.length, 'calendar-outline')}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.primaryAction} onPress={handleToggleBottomSheet}>
              <Icon name="add-circle" size={hp(2.6)} color={Colors.ink} />
              <Text style={styles.primaryActionText}>Add Course</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryAction} onPress={handleNoMediaAdd}>
              <Icon name="document-text-outline" size={hp(2.2)} color={Colors.neutral1} />
              <Text style={styles.secondaryActionText}>No media</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>

      <View style={styles.filterToolbar}>
        <View style={styles.searchBar}>
          <Icon name="search" size={hp(2)} color={Colors.inkMuted} />
          <TextInput
            style={styles.input}
            placeholder="Search courses, venues, dates"
            returnKeyType="search"
            value={searchTerm}
            onChangeText={setSearchTerm}
            onSubmitEditing={Keyboard.dismiss}
            placeholderTextColor={Colors.inkMuted}
          />
          {activeFilterCount ? (
            <TouchableOpacity onPress={clearFilters}>
              <Icon name="close-circle" size={hp(2.3)} color={Colors.inkMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          testID="course-filter-pill"
          activeOpacity={0.86}
          style={[styles.filterPill, activeFilterCount > 0 && styles.filterPillActive]}
          onPress={openFilterSheet}
        >
          <Icon name="filter" size={hp(1.9)} color={activeFilterCount ? Colors.ink : Colors.neutral1} />
          <Text style={[styles.filterPillText, activeFilterCount > 0 && styles.filterPillTextActive]}>
            Filters
          </Text>
          {activeFilterCount > 0 ? (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <CourseSegmentedControls
        segments={courseSegments}
        selected={selectedSegment}
        onChange={setSelectedSegment}
      />

      {activeFilterCount > 0 ? (
        <View style={styles.activeFilterRow}>
          <Text numberOfLines={1} style={styles.activeFilterText}>
            {activeFilterCount} active filter{activeFilterCount === 1 ? '' : 's'}
          </Text>
          <TouchableOpacity onPress={clearFilters}>
            <Text style={styles.clearFilterText}>Clear all</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {recentCourses.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Courses</Text>
            <Text style={styles.sectionMeta}>Latest {recentCourses.length}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}>
            {recentCourses.map(renderMiniCourse)}
          </ScrollView>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Dates</Text>
          <Text style={styles.sectionMeta}>{upcomingCourses.length || 'None'}</Text>
        </View>
        {upcomingCourses.length > 0 ? (
          upcomingCourses.map(renderUpcomingCourse)
        ) : (
          <Text style={styles.emptyInline}>No upcoming course dates yet.</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Favorite Venues</Text>
          <Text style={styles.sectionMeta}>Auto-ranked</Text>
        </View>
        {favoriteVenues.length > 0 ? (
          <View style={styles.venueRow}>{favoriteVenues.map(renderVenue)}</View>
        ) : (
          <Text style={styles.emptyInline}>Venues will appear after you add courses.</Text>
        )}
      </View>

      <View style={styles.courseListHeader}>
        <Text style={styles.sectionTitle}>
          {appliedFilters.venues.length === 1
            ? `${appliedFilters.venues[0]} Courses`
            : selectedSegment !== 'all'
              ? `${selectedSegmentLabel} Courses`
              : activeFilterCount
              ? 'Filtered Courses'
              : 'All Courses'}
        </Text>
        <Text style={styles.sectionMeta}>{visibleCourses.length} shown</Text>
      </View>
    </View>
  );

  const EmptyListComponent = () => {
    const hasFilters = hasActiveCourseFilters(activeFilters) || selectedSegment !== 'all';

    return (
      <CourseEmptyState
        hasFilters={hasFilters}
        illustrationSource={barnEmptyCourses}
        onClearFilters={clearDashboardView}
        onCreate={handleNoMediaAdd}
        onImportPhoto={handleToggleBottomSheet}
        onTrySample={handleTrySampleCourse}
      />
    );
  };

  return (
    <View style={styles.container}>
      <Modal
        visible={showMessage}
        setShowMessage={setShowMessage}
        message={message}
        onEdit={handleEditCourse}
        onDelete={handleDeleteCourse}
      />
      <Header Title="Dashboard" backIcon={false} />
      {renderSyncMiniBanner()}
      <View style={styles.screenSurface}>
        <FlatList
          style={styles.courseList}
          contentContainerStyle={styles.courseListContent}
          showsVerticalScrollIndicator={false}
          data={visibleCourses}
          renderItem={renderCourseItem}
          keyExtractor={(item, index) => item._id?.toString() || `${item.name}-${index}`}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListHeaderComponent={ListHeaderComponent()}
          ListEmptyComponent={EmptyListComponent}
        />
      </View>
      <BottomSheet
        isSkip={true}
        setLoader={setRefreshing}
        bottomSheetRef={bottomSheetRef}
        navigation={navigation}
      />
      <OfflineSyncCenter
        bottomSheetRef={syncCenterRef}
        pendingCount={syncPendingCount}
        failedCount={deadLetterCount}
        syncError={syncError}
        lastSuccessAt={syncLastSuccessAt}
        isSyncing={refreshing}
        onSyncNow={handleRetrySync}
        onRetryFailed={handleRequeueDeadLetter}
      />
      {renderFilterSheet()}
      <CourseOrganizationSheet
        bottomSheetRef={organizationSheetRef}
        courseName={organizingCourse?.name}
        metadata={
          organizingCourse
            ? getCourseOrganizationMetadata(organizingCourse, organizationStore)
            : createDefaultCourseOrganizationMetadata()
        }
        recentTags={recentTags}
        onSave={saveOrganizationMetadata}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  screenSurface: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  syncMiniBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  syncMiniBannerAttention: {
    backgroundColor: Colors.accent,
    borderColor: 'rgba(16,17,20,0.12)',
  },
  syncMiniBannerHealthy: {
    backgroundColor: Colors.secondary3,
    borderColor: 'rgba(255,255,255,0.11)',
  },
  syncMiniIcon: {
    width: hp(3.5),
    height: hp(3.5),
    borderRadius: hp(1.75),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginRight: wp(2.5),
  },
  syncMiniTextBlock: {
    flex: 1,
    marginRight: wp(2),
  },
  syncMiniTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.5),
  },
  syncMiniTitleDark: {
    color: Colors.neutral1,
  },
  syncMiniMessage: {
    color: 'rgba(16,17,20,0.72)',
    fontFamily: Fonts.medium,
    fontSize: hp(1.24),
    marginTop: hp(0.18),
  },
  syncMiniMessageDark: {
    color: Colors.neutral3,
  },
  courseList: {
    flex: 1,
  },
  courseListContent: {
    paddingBottom: hp(13),
  },
  dashboardHeader: {
    paddingBottom: hp(0.8),
  },
  hero: {
    backgroundColor: Colors.secondary3,
    borderBottomLeftRadius: hp(3),
    borderBottomRightRadius: hp(3),
    overflow: 'hidden',
  },
  heroImage: {
    borderBottomLeftRadius: hp(3),
    borderBottomRightRadius: hp(3),
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7,7,8,0.68)',
  },
  heroContent: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2.2),
    paddingBottom: hp(2.4),
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3.2),
    marginTop: hp(0.5),
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: wp(42),
    borderRadius: hp(2),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
  },
  syncPillAttention: {
    backgroundColor: Colors.accent,
  },
  syncPillHealthy: {
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  syncPillText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(1),
  },
  syncPillTextDark: {
    color: Colors.neutral1,
  },
  heroStats: {
    flexDirection: 'row',
    marginTop: hp(2.2),
  },
  statItem: {
    flex: 1,
    marginRight: wp(2),
    borderRadius: hp(1.8),
    padding: wp(3),
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  statIcon: {
    width: hp(3.6),
    height: hp(3.6),
    borderRadius: hp(1.8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  statValue: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.5),
    marginTop: hp(1),
  },
  statLabel: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.3),
    marginTop: hp(0.2),
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: hp(2),
  },
  primaryAction: {
    flex: 1,
    height: hp(6),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: Colors.accent,
    marginRight: wp(2),
  },
  primaryActionText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.8),
    marginLeft: wp(1.4),
  },
  secondaryAction: {
    flex: 0.72,
    height: hp(6),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  secondaryActionText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
    marginLeft: wp(1),
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    borderRadius: hp(2.4),
    paddingHorizontal: wp(3),
    height: hp(5.8),
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  input: {
    flex: 1,
    fontSize: wp(3.3),
    color: Colors.ink,
    paddingHorizontal: wp(2),
    fontFamily: Fonts.regular,
  },
  filterToolbar: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(1.8),
  },
  filterPill: {
    height: hp(5.8),
    borderRadius: hp(2.2),
    backgroundColor: Colors.secondary3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(2.7),
    marginLeft: wp(2),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  filterPillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  filterPillText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginLeft: wp(0.8),
  },
  filterPillTextActive: {
    color: Colors.ink,
  },
  filterCountBadge: {
    minWidth: hp(2.2),
    height: hp(2.2),
    borderRadius: hp(1.1),
    backgroundColor: Colors.secondary3,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: wp(1),
    paddingHorizontal: wp(1),
  },
  filterCountText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.15),
  },
  activeFilterRow: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: hp(1.6),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    marginTop: hp(1),
  },
  activeFilterText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.4),
  },
  clearFilterText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(2),
  },
  section: {
    width: wp(90),
    alignSelf: 'center',
    marginTop: hp(1.8),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1),
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
  },
  sectionMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
  },
  horizontalList: {
    paddingRight: wp(5),
  },
  miniCourse: {
    width: wp(44),
    minHeight: hp(12),
    borderRadius: hp(2),
    backgroundColor: Colors.surface,
    padding: wp(3),
    marginRight: wp(3),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  miniCourseTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
  },
  miniCourseMeta: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginTop: hp(1.2),
  },
  miniCourseVenue: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.35),
    marginTop: hp(0.4),
  },
  upcomingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.8),
    backgroundColor: Colors.surface,
    padding: wp(3),
    marginBottom: hp(0.9),
  },
  upcomingDateBadge: {
    width: hp(4.4),
    height: hp(4.4),
    borderRadius: hp(2.2),
    backgroundColor: Colors.secondary2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upcomingText: {
    flex: 1,
    marginLeft: wp(3),
  },
  upcomingTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
  },
  upcomingMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.35),
    marginTop: hp(0.35),
  },
  venueRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  venueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: wp(82),
    borderRadius: hp(2),
    backgroundColor: Colors.surface,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.95),
    marginRight: wp(2),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.07)',
  },
  venueChipSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  venueText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    marginLeft: wp(1),
    maxWidth: wp(54),
  },
  venueTextSelected: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  venueCount: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(1.4),
  },
  venueCountSelected: {
    color: Colors.ink,
  },
  emptyInline: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.5),
    backgroundColor: Colors.surface,
    borderRadius: hp(1.8),
    padding: wp(3),
  },
  courseListHeader: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(1.8),
    marginBottom: hp(0.4),
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: wp(90),
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderRadius: hp(2.4),
    padding: wp(6),
    marginTop: hp(1.5),
  },
  emptyImage: {
    height: hp(11),
    resizeMode: 'contain',
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.2),
    marginTop: hp(1.5),
    textAlign: 'center',
  },
  emptyText: {
    fontSize: hp(1.5),
    lineHeight: hp(2.2),
    color: Colors.inkMuted,
    marginTop: hp(0.8),
    textAlign: 'center',
    fontFamily: Fonts.medium,
  },
  emptyButton: {
    backgroundColor: Colors.accent,
    borderRadius: hp(2),
    paddingHorizontal: wp(7),
    paddingVertical: hp(1.3),
    marginTop: hp(2),
  },
  emptyButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
  },
  secondaryEmptyButton: {
    backgroundColor: Colors.secondary3,
    borderRadius: hp(2),
    paddingHorizontal: wp(7),
    paddingVertical: hp(1.3),
    marginTop: hp(2),
  },
  secondaryEmptyButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
  },
  sheetContent: {
    paddingHorizontal: wp(5),
    paddingBottom: hp(4),
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: hp(0.8),
    marginBottom: hp(1.8),
  },
  sheetKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    textTransform: 'uppercase',
  },
  sheetTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.5),
    marginTop: hp(0.3),
  },
  sheetCloseButton: {
    width: hp(4.2),
    height: hp(4.2),
    borderRadius: hp(2.1),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceDeep,
  },
  sheetSection: {
    marginBottom: hp(1.9),
  },
  sheetSectionTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.85),
    marginBottom: hp(0.9),
  },
  venueSearchBar: {
    minHeight: hp(4.8),
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(2.5),
    marginBottom: hp(1),
  },
  venueSearchInput: {
    flex: 1,
    color: Colors.neutral1,
    fontFamily: Fonts.regular,
    fontSize: hp(1.42),
    paddingHorizontal: wp(2),
    paddingVertical: 0,
    minHeight: hp(4.5),
  },
  venueSearchClear: {
    width: hp(2.8),
    height: hp(2.8),
    borderRadius: hp(1.4),
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sheetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(2.8),
    paddingVertical: hp(0.75),
    marginRight: wp(1.3),
    marginBottom: hp(0.9),
  },
  sheetChipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  sheetChipText: {
    color: Colors.neutral1,
    fontFamily: Fonts.medium,
    fontSize: hp(1.42),
  },
  sheetChipTextActive: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  sheetChipCount: {
    color: Colors.neutral3,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.2),
    marginLeft: wp(1.2),
  },
  sheetEmptyText: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
  },
  dateRangeRow: {
    flexDirection: 'row',
  },
  dateInput: {
    flex: 1,
    minHeight: hp(5),
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceDeep,
    color: Colors.neutral1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(2.4),
    marginRight: wp(1.4),
    fontFamily: Fonts.regular,
    fontSize: hp(1.35),
  },
  favoriteFilter: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.8),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.9),
  },
  favoriteFilterActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  favoriteFilterText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginLeft: wp(1.2),
  },
  favoriteFilterTextActive: {
    color: Colors.ink,
  },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.6),
  },
  resetButton: {
    flex: 0.65,
    height: hp(5.4),
    borderRadius: hp(1.8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceDeep,
    marginRight: wp(1.5),
  },
  resetButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.5),
  },
  clearAllButton: {
    flex: 0.85,
    height: hp(5.4),
    borderRadius: hp(1.8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary2,
    marginRight: wp(1.5),
  },
  clearAllButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.5),
  },
  applyButton: {
    flex: 1,
    height: hp(5.4),
    borderRadius: hp(1.8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  applyButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
  },
});

export default Courses;
