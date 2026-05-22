import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useFocusEffect } from "@react-navigation/native";
import React, { useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from "react-native-responsive-screen";
import Icon from "react-native-vector-icons/Ionicons";
import { useDispatch, useSelector } from "react-redux";
import {
  AnnotatedCourseMedia,
  CourseDetailActionBar,
  CourseDetailStatChips,
  CourseMapPreview,
  CourseOrganizationSheet,
  Loader,
  ObstaclesHorizantal,
  TrainingDiaryAttemptSheet,
  TrainingDiaryPanel,
} from "../../../components";
import type { CustomBottomSheetRef } from "../../../components/CustomBottomComponent";
import Header from "../../../components/Header";
import {
  addCourseReviewComment,
  addCourseReviewReply,
  toggleCourseReviewResolved,
  type CourseReviewComment,
} from "../../../redux/features/courseSlice";
import { AppDispatch, RootState } from "../../../redux/store";
import { Colors } from "../../../theme";
import {
  COACH_COMMENT_CATEGORIES,
  addNotificationEvent,
  createTrainingDiaryNotificationEvent,
  DEFAULT_COACH_COMMENT_CATEGORY,
  extractCoachMentions,
  Fonts,
  Screens,
  createDefaultCourseOrganizationMetadata,
  getCoachCommentTotals,
  getCourseOrganizationMetadata,
  getRecentOrganizationTags,
  getTrainingDiaryAttemptsForCourse,
  getUser,
  loadCourseOrganizationStore,
  loadMediaAnnotationStore,
  loadTrainingDiaryStore,
  normalizeCoachComments,
  getMediaAnnotationLayer,
  getMediaAnnotationLayersForCourse,
  saveCourseOrganizationForCourse,
  saveTrainingDiaryAttempt,
  saveTrainingDiaryStore,
  deleteTrainingDiaryAttempt,
  type CoachCommentCategory,
  type CoachCommentFilter,
  type CourseOrganizationMetadata,
  type CourseOrganizationStore,
  type MediaAnnotationStore,
  type TrainingDiaryAttempt,
  type TrainingDiaryDraft,
  type TrainingDiaryStore,
} from "../../../utils";
import {
  exportPremiumCoursePdf,
  openExportedCoursePdf,
} from "../../../utils/coursePdfExport";
import { normalizeCourseMapObstacles } from "../../../utils/courseMap";
type RootStackParamList = {
  Home: undefined;
  ForgotPassword: undefined;
};

type HomeScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "Home"
>;

type Props = {
  navigation: HomeScreenNavigationProp;
  route: any;
};

const formatCommentDate = (value?: string) => {
  if (!value) return 'Just now';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'Just now';

  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDetailDate = (value?: string) => {
  if (!value) return 'No date';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return value;

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const CourseDetail = ({ navigation, route }: Props): React.JSX.Element => {
  const { course: routeCourse } = route.params || {};
  const dispatch = useDispatch<AppDispatch>();
  const course = useSelector((state: RootState) =>
    state.course.courses.find(item => item._id === routeCourse?._id),
  ) || routeCourse;
  const [loader, setLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CoachCommentCategory>(
    DEFAULT_COACH_COMMENT_CATEGORY,
  );
  const [commentFilter, setCommentFilter] = useState<CoachCommentFilter>('open');
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const organizationSheetRef = React.useRef<CustomBottomSheetRef | null>(null);
  const trainingDiarySheetRef = React.useRef<CustomBottomSheetRef | null>(null);
  const scrollViewRef = React.useRef<any>(null);
  const commentInputRef = React.useRef<TextInput | null>(null);
  const mainContainerYRef = React.useRef(0);
  const reviewCardYRef = React.useRef(0);
  const [organizationStore, setOrganizationStore] = useState<CourseOrganizationStore>({});
  const [trainingDiaryStore, setTrainingDiaryStore] = useState<TrainingDiaryStore>({});
  const [mediaAnnotationStore, setMediaAnnotationStore] = useState<MediaAnnotationStore>({});
  const [editingDiaryAttempt, setEditingDiaryAttempt] = useState<TrainingDiaryAttempt | null>(null);

  const mediaUrl: string = course.courseImage;
  const isMediaVideo = /\.(mp4|mov|avi|mkv|webm)$/i.test(mediaUrl);
  const courseObstacles = course.obstacles || [];
  const mapObstacles = useMemo(
    () => normalizeCourseMapObstacles(courseObstacles),
    [courseObstacles],
  );
  const shouldShowCourseMap = mapObstacles.length > 0;
  const coachComments = useMemo(
    () => normalizeCoachComments(course.reviewComments || []),
    [course.reviewComments],
  );
  const commentTotals = useMemo(() => getCoachCommentTotals(coachComments), [coachComments]);
  const filteredCoachComments = useMemo(
    () =>
      coachComments.filter(comment => {
        if (commentFilter === 'all') return true;
        if (commentFilter === 'resolved') return comment.resolved;
        return !comment.resolved;
      }),
    [coachComments, commentFilter],
  );
  const commentMentions = useMemo(() => extractCoachMentions(commentText), [commentText]);
  const organizationMetadata = useMemo(
    () => getCourseOrganizationMetadata(course, organizationStore),
    [course, organizationStore],
  );
  const recentTags = useMemo(
    () => getRecentOrganizationTags(organizationStore),
    [organizationStore],
  );
  const trainingDiaryAttempts = useMemo(
    () => getTrainingDiaryAttemptsForCourse(course, trainingDiaryStore),
    [course, trainingDiaryStore],
  );
  const mediaAnnotationLayers = useMemo(
    () => getMediaAnnotationLayersForCourse(course, mediaAnnotationStore),
    [course, mediaAnnotationStore],
  );
  const imageAnnotationLayer = useMemo(
    () =>
      getMediaAnnotationLayer(
        course,
        { mediaUri: mediaUrl, mediaType: 'image' },
        mediaAnnotationStore,
      ),
    [course, mediaAnnotationStore, mediaUrl],
  );
  const statChips = useMemo(
    () => [
      {
        label: 'Obstacles',
        value: courseObstacles.length,
        icon: 'trail-sign-outline',
      },
      {
        label: 'Time allowed',
        value: course.timeAllowed || 'Not set',
        icon: 'timer-outline',
      },
      {
        label: 'Venue',
        value: course.venue || 'No venue',
        icon: 'location-outline',
      },
      {
        label: 'Date',
        value: formatDetailDate(course.date),
        icon: 'calendar-outline',
      },
      {
        label: 'Comments',
        value: commentTotals.total,
        icon: 'chatbubble-ellipses-outline',
      },
    ],
    [commentTotals.total, course.date, course.timeAllowed, course.venue, courseObstacles.length],
  );

  React.useEffect(() => {
    let isActive = true;

    loadCourseOrganizationStore().then(store => {
      if (isActive) setOrganizationStore(store);
    });

    return () => {
      isActive = false;
    };
  }, [course?._id]);

  React.useEffect(() => {
    let isActive = true;

    loadTrainingDiaryStore().then(store => {
      if (isActive) setTrainingDiaryStore(store);
    });

    return () => {
      isActive = false;
    };
  }, [course?._id]);

  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;

      loadMediaAnnotationStore().then(store => {
        if (isActive) setMediaAnnotationStore(store);
      });

      return () => {
        isActive = false;
      };
    }, [course?._id, mediaUrl]),
  );

  const getCurrentAuthorName = async () => {
    const user: any = await getUser();
    return `${user?.firstname || ''} ${user?.lastname || ''}`.trim() || 'Coach';
  };

  const saveOrganizationMetadata = async (metadata: CourseOrganizationMetadata) => {
    const next = await saveCourseOrganizationForCourse(course, metadata, organizationStore);
    setOrganizationStore(next);
  };

  const openMediaAnnotationEditor = (videoTimestampSeconds?: number) => {
    if (!mediaUrl) {
      Alert.alert('Add course media before annotating.');
      return;
    }

    (navigation as any).navigate(Screens.MediaAnnotationEditor, {
      course,
      mediaUri: mediaUrl,
      mediaType: isMediaVideo ? 'video' : 'image',
      videoTimestampSeconds: isMediaVideo ? videoTimestampSeconds || 0 : undefined,
    });
  };

  const handleEditCourse = () => {
    (navigation as any).navigate(Screens.EditCourse, { course });
  };

  const handleFocusComments = () => {
    setCommentFilter('open');
    scrollViewRef.current?.scrollTo({
      y: Math.max(mainContainerYRef.current + reviewCardYRef.current - hp(2), 0),
      animated: true,
    });
    setTimeout(() => commentInputRef.current?.focus(), 320);
  };

  const openNewDiaryAttempt = () => {
    setEditingDiaryAttempt(null);
    trainingDiarySheetRef.current?.open();
  };

  const openEditDiaryAttempt = (attempt: TrainingDiaryAttempt) => {
    setEditingDiaryAttempt(attempt);
    trainingDiarySheetRef.current?.open();
  };

  const handleSaveDiaryAttempt = async (
    draft: TrainingDiaryDraft,
    existingId?: string,
  ) => {
    try {
      const result = saveTrainingDiaryAttempt(
        course,
        draft,
        trainingDiaryStore,
        existingId,
      );
      await saveTrainingDiaryStore(result.store);
      setTrainingDiaryStore(result.store);
      setEditingDiaryAttempt(null);
      await addNotificationEvent(
        createTrainingDiaryNotificationEvent({
          courseId: course?._id,
          courseName: course?.name,
          actualTimeSeconds: result.attempt.actualTimeSeconds,
          faults: result.attempt.faults,
          refusals: result.attempt.refusals,
          isUpdate: Boolean(existingId),
          createdAt: result.attempt.updatedAt,
        }),
      );
    } catch (error: any) {
      Alert.alert(error?.message || 'Failed to save training diary attempt.');
      throw error;
    }
  };

  const handleDeleteDiaryAttempt = (attempt: TrainingDiaryAttempt) => {
    Alert.alert(
      'Delete attempt?',
      'This removes the attempt from this device only.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const next = deleteTrainingDiaryAttempt(course, attempt.id, trainingDiaryStore);
            await saveTrainingDiaryStore(next);
            setTrainingDiaryStore(next);
          },
        },
      ],
    );
  };

  const handleExportCoursePdf = async () => {
    setLoading(true);
    try {
      const preparedBy = await getCurrentAuthorName();
      const result = await exportPremiumCoursePdf({
        course,
        preparedBy,
        mediaAnnotationStore,
        trainingDiaryStore,
      });
      await openExportedCoursePdf(result);
    } catch (err: any) {
      Alert.alert('Export failed', err?.message || 'Could not create or open PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCoachComment = async () => {
    const text = commentText.trim();
    if (!text) {
      Alert.alert('Please write a comment first.');
      return;
    }

    setLoading(true);
    try {
      const authorName = await getCurrentAuthorName();
      const result = await dispatch(
        addCourseReviewComment({
          courseId: course._id,
          text,
          author: authorName,
          category: selectedCategory,
          mentions: commentMentions,
        }),
      );

      if (addCourseReviewComment.fulfilled.match(result)) {
        setCommentText('');
      } else {
        Alert.alert('Failed to add comment. Please try again.');
      }
    } catch {
      Alert.alert('Failed to add comment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCoachReply = async (commentId: string) => {
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) {
      Alert.alert('Please write a reply first.');
      return;
    }

    setLoading(true);
    try {
      const authorName = await getCurrentAuthorName();
      const result = await dispatch(
        addCourseReviewReply({
          courseId: course._id,
          commentId,
          text,
          author: authorName,
          mentions: extractCoachMentions(text),
        }),
      );

      if (addCourseReviewReply.fulfilled.match(result)) {
        setReplyDrafts(current => ({ ...current, [commentId]: '' }));
        setActiveReplyId(null);
      } else {
        Alert.alert('Failed to add reply. Please try again.');
      }
    } catch {
      Alert.alert('Failed to add reply. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleResolved = async (comment: CourseReviewComment) => {
    setLoading(true);
    try {
      const authorName = await getCurrentAuthorName();
      const result = await dispatch(
        toggleCourseReviewResolved({
          courseId: course._id,
          commentId: comment.id,
          resolved: !comment.resolved,
          actor: authorName,
        }),
      );

      if (!toggleCourseReviewResolved.fulfilled.match(result)) {
        Alert.alert('Failed to update feedback. Please try again.');
      }
    } catch {
      Alert.alert('Failed to update feedback. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderMentionChips = (mentions: string[], compact = false) => {
    if (!mentions.length) return null;

    return (
      <View style={[styles.mentionRow, compact && styles.mentionRowCompact]}>
        {mentions.map(mention => (
          <View key={mention} style={styles.mentionChip}>
            <Text style={styles.mentionChipText}>@{mention}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderCoachComment = (comment: ReturnType<typeof normalizeCoachComments>[number]) => {
    const isReplyActive = activeReplyId === comment.id;
    const replyText = replyDrafts[comment.id] || '';
    const replyMentions = extractCoachMentions(replyText);

    return (
      <View key={comment.id} style={[styles.commentThread, comment.resolved && styles.commentThreadResolved]}>
        <View style={styles.commentTopRow}>
          <View style={styles.commentAuthorBlock}>
            <Text style={styles.commentAuthor}>{comment.author}</Text>
            <Text style={styles.commentMeta}>{formatCommentDate(comment.createdAt)}</Text>
          </View>
          <View style={styles.commentStatusRow}>
            <View style={[styles.categoryBadge, comment.resolved && styles.categoryBadgeResolved]}>
              <Text style={[styles.categoryBadgeText, comment.resolved && styles.categoryBadgeTextResolved]}>
                {comment.category}
              </Text>
            </View>
            <Text style={comment.pending ? styles.pendingBadge : styles.syncedBadge}>
              {comment.pending ? 'Pending' : 'Synced'}
            </Text>
          </View>
        </View>
        <Text style={styles.commentText}>{comment.text}</Text>
        {renderMentionChips(comment.mentions)}
        <View style={styles.commentActions}>
          <TouchableOpacity
            style={styles.commentActionButton}
            onPress={() => setActiveReplyId(isReplyActive ? null : comment.id)}
          >
            <Icon name="chatbubble-ellipses-outline" size={hp(1.55)} color={Colors.ink} />
            <Text style={styles.commentActionText}>Reply</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.commentActionButton,
              comment.resolved ? styles.reopenButton : styles.resolveButton,
            ]}
            onPress={() => handleToggleResolved(comment)}
          >
            <Icon
              name={comment.resolved ? 'refresh-outline' : 'checkmark-circle-outline'}
              size={hp(1.55)}
              color={comment.resolved ? Colors.ink : Colors.neutral1}
            />
            <Text style={[styles.commentActionText, !comment.resolved && styles.resolveButtonText]}>
              {comment.resolved ? 'Reopen' : 'Resolve'}
            </Text>
          </TouchableOpacity>
        </View>
        {comment.replies.length > 0 && (
          <View style={styles.replyList}>
            {comment.replies.map(reply => (
              <View key={reply.id} style={styles.replyItem}>
                <View style={styles.replyHeader}>
                  <Text style={styles.replyAuthor}>{reply.author}</Text>
                  <Text style={reply.pending ? styles.pendingBadge : styles.syncedBadge}>
                    {reply.pending ? 'Pending' : 'Synced'}
                  </Text>
                </View>
                <Text style={styles.replyMeta}>{formatCommentDate(reply.createdAt)}</Text>
                <Text style={styles.replyText}>{reply.text}</Text>
                {renderMentionChips(reply.mentions || [], true)}
              </View>
            ))}
          </View>
        )}
        {isReplyActive && (
          <View style={styles.replyComposer}>
            <TextInput
              value={replyText}
              onChangeText={value => setReplyDrafts(current => ({ ...current, [comment.id]: value }))}
              placeholder="Reply with coach feedback..."
              placeholderTextColor={Colors.neutral3}
              multiline
              style={styles.replyInput}
            />
            {renderMentionChips(replyMentions, true)}
            <TouchableOpacity style={styles.replySendButton} onPress={() => handleAddCoachReply(comment.id)}>
              <Text style={styles.replySendButtonText}>Send Reply</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.Container}>
      <Header Title="Course Details" navigation={navigation} />
      <Loader loading={loader} />
      <ScrollView
        ref={scrollViewRef}
        style={{ backgroundColor: Colors.surfaceMuted }}
        showsVerticalScrollIndicator={false}
      >
        <AnnotatedCourseMedia
          mediaUri={mediaUrl}
          mediaType={isMediaVideo ? 'video' : mediaUrl ? 'image' : 'none'}
          layers={mediaAnnotationLayers}
          editable
          onAnnotate={openMediaAnnotationEditor}
        />
        <View
          style={styles.MainContainer}
          onLayout={event => {
            mainContainerYRef.current = event.nativeEvent.layout.y;
          }}
        >
          <CourseDetailStatChips chips={statChips} />
          <View style={styles.CourseDetail}>
            <Text style={styles.textStyle}>Name:</Text>
            <Text numberOfLines={2} style={[styles.textStyle, styles.textStyle1]}>{course.name}</Text>
          </View>
          <View style={styles.CourseDetail}>
            <Text style={styles.textStyle}>Date:</Text>
            <Text numberOfLines={2} style={[styles.textStyle, styles.textStyle1]}>{course.date}</Text>
          </View>
          <View style={styles.CourseDetail}>
            <Text style={styles.textStyle}>Venue:</Text>
            <Text numberOfLines={2} style={[styles.textStyle, styles.textStyle1]}>{course.venue}</Text>
          </View>
          <View style={styles.CourseDetail}>
            <Text style={styles.textStyle}>Max. Time Allowed:</Text>
            <Text style={[styles.textStyle, styles.textStyle1]}>{course.timeAllowed}</Text>
          </View>
          <View style={styles.organizationCard}>
            <View style={styles.organizationHeader}>
              <View>
                <Text style={styles.organizationEyebrow}>Course Tags</Text>
                <Text style={styles.organizationTitle}>
                  {organizationMetadata.favorite ? 'Favorite course' : 'Organize this course'}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.86}
                style={styles.organizationButton}
                onPress={() => organizationSheetRef.current?.open()}
              >
                <Icon name="options-outline" size={hp(1.8)} color={Colors.ink} />
                <Text style={styles.organizationButtonText}>Organize</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.organizationChipRow}>
              {organizationMetadata.favorite && (
                <View style={styles.organizationChip}>
                  <Icon name="star" size={hp(1.45)} color={Colors.ink} />
                  <Text style={styles.organizationChipText}>Favorite</Text>
                </View>
              )}
              {organizationMetadata.difficulty && (
                <View style={styles.organizationChip}>
                  <Icon name="speedometer-outline" size={hp(1.45)} color={Colors.ink} />
                  <Text style={styles.organizationChipText}>Level {organizationMetadata.difficulty}</Text>
                </View>
              )}
              {organizationMetadata.tags.slice(0, 4).map(tag => (
                <View key={tag} style={styles.organizationTagChip}>
                  <Text style={styles.organizationTagText}>#{tag}</Text>
                </View>
              ))}
              {!organizationMetadata.favorite &&
                !organizationMetadata.difficulty &&
                organizationMetadata.tags.length === 0 && (
                  <Text style={styles.organizationEmptyText}>
                    Add favorite, level, or tags for faster filtering.
                  </Text>
                )}
            </View>
          </View>
          {shouldShowCourseMap && (
            <CourseMapPreview
              title="Interactive Course Map"
              obstacles={mapObstacles}
              backgroundImage={!isMediaVideo ? mediaUrl : undefined}
              compact
            />
          )}
          <ObstaclesHorizantal obstacles={course.obstacles} />
          <TrainingDiaryPanel
            attempts={trainingDiaryAttempts}
            onAddAttempt={openNewDiaryAttempt}
            onEditAttempt={openEditDiaryAttempt}
            onDeleteAttempt={handleDeleteDiaryAttempt}
          />
          <View
            style={styles.reviewCard}
            onLayout={event => {
              reviewCardYRef.current = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.reviewHeader}>
              <View>
                <Text style={styles.reviewEyebrow}>Coach Collaboration</Text>
                <Text style={styles.reviewTitle}>Threaded Feedback</Text>
              </View>
              <View style={styles.openCountPill}>
                <Text style={styles.openCountValue}>{commentTotals.open}</Text>
                <Text style={styles.openCountLabel}>open</Text>
              </View>
            </View>
            <View style={styles.filterRow}>
              {(['open', 'resolved', 'all'] as CoachCommentFilter[]).map(filter => (
                <TouchableOpacity
                  key={filter}
                  style={[styles.filterChip, commentFilter === filter && styles.filterChipActive]}
                  onPress={() => setCommentFilter(filter)}
                >
                  <Text style={[styles.filterChipText, commentFilter === filter && styles.filterChipTextActive]}>
                    {filter === 'all' ? `All ${commentTotals.total}` : filter === 'open' ? `Open ${commentTotals.open}` : `Resolved ${commentTotals.resolved}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.categoryRow}>
              {COACH_COMMENT_CATEGORIES.map(category => (
                <TouchableOpacity
                  key={category}
                  style={[styles.categoryButton, selectedCategory === category && styles.categoryButtonActive]}
                  onPress={() => setSelectedCategory(category)}
                >
                  <Text
                    style={[
                      styles.categoryButtonText,
                      selectedCategory === category && styles.categoryButtonTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {filteredCoachComments.length === 0 ? (
              <View style={styles.emptyReviewState}>
                <Icon name="chatbubbles-outline" size={hp(3.4)} color={Colors.accentDeep} />
                <Text style={styles.emptyReviewText}>
                  {coachComments.length === 0
                    ? 'No comments yet. Add the first coach note.'
                    : 'No feedback in this view.'}
                </Text>
              </View>
            ) : (
              filteredCoachComments.map(renderCoachComment)
            )}
            <TextInput
              ref={commentInputRef}
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Write coach feedback..."
              placeholderTextColor={Colors.neutral3}
              multiline
              style={styles.commentInput}
            />
            {renderMentionChips(commentMentions)}
            <TouchableOpacity style={styles.addCommentButton} onPress={handleAddCoachComment}>
              <Text style={styles.addCommentButtonText}>Add Comment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      <CourseDetailActionBar
        onEdit={handleEditCourse}
        onComment={handleFocusComments}
        onExport={handleExportCoursePdf}
        disabled={loader}
      />
      <CourseOrganizationSheet
        bottomSheetRef={organizationSheetRef}
        courseName={course?.name}
        metadata={course ? organizationMetadata : createDefaultCourseOrganizationMetadata()}
        recentTags={recentTags}
        onSave={saveOrganizationMetadata}
      />
      <TrainingDiaryAttemptSheet
        bottomSheetRef={trainingDiarySheetRef}
        courseName={course?.name}
        editingAttempt={editingDiaryAttempt}
        onSave={handleSaveDiaryAttempt}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  Container: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  MainContainer: {
    backgroundColor: Colors.surfaceMuted,
    marginBottom: hp(14),
    paddingHorizontal: wp(6),
    paddingTop: hp(1),
    paddingBottom: hp(4),
  },
  textStyle: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    width: '38%',
    fontSize: wp(3),
    color: Colors.ink,
  },
  textStyle1: {
    width: '58%',
    textAlign: 'right',
  },
  CourseDetail: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: hp(1),
    backgroundColor: Colors.surface,
    borderRadius: hp(1.8),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1.1),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  organizationCard: {
    backgroundColor: Colors.surface,
    borderRadius: hp(2),
    padding: wp(3.4),
    marginTop: hp(1.2),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  organizationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  organizationEyebrow: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.55),
    textTransform: 'uppercase',
  },
  organizationTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(3.8),
    marginTop: hp(0.25),
  },
  organizationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.75),
    marginLeft: wp(2),
  },
  organizationButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.8),
    marginLeft: wp(0.8),
  },
  organizationChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.2),
  },
  organizationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.4),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.45),
    marginRight: wp(1),
    marginBottom: hp(0.7),
  },
  organizationChipText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.65),
    marginLeft: wp(0.7),
  },
  organizationTagChip: {
    borderRadius: hp(1.4),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.48),
    marginRight: wp(1),
    marginBottom: hp(0.7),
  },
  organizationTagText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: wp(2.65),
  },
  organizationEmptyText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: wp(2.9),
  },
  pdfButton: {
    backgroundColor: Colors.accent,
    padding: hp(1.5),
    borderRadius: hp(2),
    marginTop: hp(2),
    alignItems: "center",
    marginBottom: hp(10)
  },
  pdfButtonText: {
    color: Colors.ink,
    fontSize: wp(4),
    fontWeight: "bold",
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: hp(2.4),
    marginTop: hp(2),
    padding: wp(3.5),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1.2),
  },
  reviewEyebrow: {
    color: Colors.accentDeep,
    fontFamily: Fonts.medium,
    fontSize: wp(2.6),
    textTransform: 'uppercase',
  },
  reviewTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(4.2),
    marginTop: hp(0.2),
  },
  openCountPill: {
    minWidth: wp(15),
    borderRadius: hp(1.8),
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.75),
    alignItems: 'center',
  },
  openCountValue: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(4),
  },
  openCountLabel: {
    color: Colors.neutral1,
    fontFamily: Fonts.medium,
    fontSize: wp(2.5),
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: hp(1),
  },
  filterChip: {
    borderRadius: hp(1.5),
    borderWidth: 1,
    borderColor: 'rgba(16, 17, 20, 0.1)',
    paddingHorizontal: wp(2.6),
    paddingVertical: hp(0.65),
    marginRight: wp(1.2),
    marginBottom: hp(0.7),
    backgroundColor: Colors.surfaceMuted,
  },
  filterChipActive: {
    backgroundColor: Colors.secondary3,
    borderColor: Colors.secondary3,
  },
  filterChipText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: wp(2.8),
  },
  filterChipTextActive: {
    color: Colors.neutral1,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: hp(1.2),
  },
  categoryButton: {
    borderRadius: hp(1.5),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.65),
    marginRight: wp(1),
    marginBottom: hp(0.7),
    borderWidth: 1,
    borderColor: 'rgba(16, 17, 20, 0.08)',
  },
  categoryButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  categoryButtonText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: wp(2.75),
  },
  categoryButtonTextActive: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  emptyReviewState: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(2),
    backgroundColor: Colors.surfaceMuted,
    paddingVertical: hp(2.2),
    paddingHorizontal: wp(4),
    marginBottom: hp(1.2),
  },
  emptyReviewText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: wp(3.1),
    marginTop: hp(0.8),
    textAlign: 'center',
  },
  commentThread: {
    borderRadius: hp(2),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(3),
    marginBottom: hp(1.1),
    borderWidth: 1,
    borderColor: 'rgba(16, 17, 20, 0.06)',
  },
  commentThreadResolved: {
    opacity: 0.72,
  },
  commentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  commentAuthorBlock: {
    flex: 1,
    paddingRight: wp(2),
  },
  commentAuthor: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(3.25),
  },
  commentMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: wp(2.65),
    marginTop: hp(0.2),
  },
  commentStatusRow: {
    alignItems: 'flex-end',
  },
  categoryBadge: {
    borderRadius: hp(1.2),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.35),
    marginBottom: hp(0.35),
  },
  categoryBadgeResolved: {
    backgroundColor: 'rgba(16, 17, 20, 0.08)',
  },
  categoryBadgeText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.45),
  },
  categoryBadgeTextResolved: {
    color: Colors.inkMuted,
  },
  commentText: {
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: wp(3.2),
    lineHeight: hp(2.35),
    marginTop: hp(0.9),
  },
  pendingBadge: {
    color: Colors.warning,
    fontFamily: Fonts.medium,
    fontSize: wp(2.55),
  },
  syncedBadge: {
    color: Colors.success,
    fontFamily: Fonts.medium,
    fontSize: wp(2.55),
  },
  mentionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(0.75),
  },
  mentionRowCompact: {
    marginTop: hp(0.5),
  },
  mentionChip: {
    backgroundColor: 'rgba(247, 184, 75, 0.18)',
    borderRadius: hp(1.2),
    paddingHorizontal: wp(1.8),
    paddingVertical: hp(0.3),
    marginRight: wp(0.8),
    marginBottom: hp(0.5),
  },
  mentionChipText: {
    color: Colors.accentDeep,
    fontFamily: Fonts.medium,
    fontSize: wp(2.55),
  },
  commentActions: {
    flexDirection: 'row',
    marginTop: hp(1),
  },
  commentActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.4),
    backgroundColor: Colors.surface,
    paddingHorizontal: wp(2.2),
    paddingVertical: hp(0.6),
    marginRight: wp(1.2),
  },
  resolveButton: {
    backgroundColor: Colors.success,
  },
  reopenButton: {
    backgroundColor: Colors.secondary2,
  },
  commentActionText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: wp(2.7),
    marginLeft: wp(0.7),
  },
  resolveButtonText: {
    color: Colors.neutral1,
  },
  replyList: {
    marginTop: hp(1),
    borderLeftWidth: 2,
    borderLeftColor: Colors.accent,
    paddingLeft: wp(2.5),
  },
  replyItem: {
    backgroundColor: Colors.surface,
    borderRadius: hp(1.5),
    padding: wp(2.4),
    marginBottom: hp(0.8),
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  replyAuthor: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(3),
  },
  replyMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: wp(2.45),
    marginTop: hp(0.15),
  },
  replyText: {
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: wp(3),
    lineHeight: hp(2.15),
    marginTop: hp(0.55),
  },
  replyComposer: {
    backgroundColor: Colors.surface,
    borderRadius: hp(1.7),
    padding: wp(2.4),
    marginTop: hp(1),
  },
  replyInput: {
    minHeight: hp(6),
    backgroundColor: Colors.surfaceMuted,
    borderRadius: hp(1.4),
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.8),
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: wp(3),
    textAlignVertical: 'top',
  },
  replySendButton: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.secondary3,
    borderRadius: hp(1.3),
    marginTop: hp(0.8),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
  },
  replySendButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.8),
  },
  commentInput: {
    minHeight: hp(8),
    backgroundColor: Colors.surfaceMuted,
    borderRadius: hp(1.6),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: wp(3.2),
    textAlignVertical: 'top',
    marginTop: hp(0.6),
  },
  addCommentButton: {
    backgroundColor: Colors.secondary3,
    borderRadius: hp(1.6),
    marginTop: hp(1),
    alignItems: 'center',
    paddingVertical: hp(1.2),
  },
  addCommentButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(3.4),
  },
});

export default CourseDetail;
