import { useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';

import { barnProfileHero } from '../../../../assets';
import Header from '../../../components/Header';
import { RootState } from '../../../redux/store';
import { Colors } from '../../../theme';
import {
  Fonts,
  Screens,
  cleanProfileText,
  countTrainingDiaryAttempts,
  getCoachCommentTotals,
  getProfileCompletion,
  getProfileDisplayName,
  getProfileInitials,
  getUser,
  loadTrainingDiaryStore,
  splitProfileLines,
  type ProfilePresentationUser,
  type TrainingDiaryStore,
} from '../../../utils';

type RootStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
};

type User = ProfilePresentationUser;
type ProfileNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;
type Props = {
  navigation: ProfileNavigationProp;
};

type ProfileSection = 'overview' | 'training' | 'achievements' | 'account';

const SECTION_TABS: Array<{ key: ProfileSection; label: string; icon: string }> = [
  { key: 'overview', label: 'Overview', icon: 'sparkles-outline' },
  { key: 'training', label: 'Training', icon: 'analytics-outline' },
  { key: 'achievements', label: 'Wins', icon: 'ribbon-outline' },
  { key: 'account', label: 'Account', icon: 'shield-checkmark-outline' },
];

const getTopVenue = (courses: any[] = []) => {
  const grouped = courses.reduce<Record<string, { label: string; count: number }>>((acc, course) => {
    const venue = cleanProfileText(course?.venue);
    if (!venue) return acc;

    const key = venue.toLowerCase();
    acc[key] = acc[key] || { label: venue, count: 0 };
    acc[key].count += 1;
    return acc;
  }, {});

  return Object.values(grouped).sort((a, b) => b.count - a.count)[0];
};

function Profile({ navigation }: Props): React.JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const [selectedSection, setSelectedSection] = useState<ProfileSection>('overview');
  const [trainingDiaryStore, setTrainingDiaryStore] = useState<TrainingDiaryStore>({});
  const courses = useSelector((state: RootState) => state.course.courses || []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchProfile = async () => {
        try {
          const storedUser = (await getUser()) as User | null;
          const diary = await loadTrainingDiaryStore();

          if (!isActive) return;
          setUser(storedUser || {});
          setTrainingDiaryStore(diary);
        } catch (error) {
          console.error('Failed to fetch user:', error);
        }
      };

      fetchProfile();

      return () => {
        isActive = false;
      };
    }, []),
  );

  const displayName = useMemo(() => getProfileDisplayName(user), [user]);
  const completion = useMemo(() => getProfileCompletion(user), [user]);
  const initials = useMemo(() => getProfileInitials(user), [user]);
  const skills = useMemo(() => splitProfileLines(user?.skill), [user?.skill]);
  const goals = useMemo(() => splitProfileLines(user?.goal), [user?.goal]);
  const achievements = useMemo(() => splitProfileLines(user?.achievement), [user?.achievement]);
  const about = cleanProfileText(user?.about);
  const email = cleanProfileText(user?.email);
  const phone = cleanProfileText(user?.phone);

  const courseStats = useMemo(() => {
    const mappedCourses = courses.filter(course => (course?.obstacles || []).length > 0).length;
    const totalObstacles = courses.reduce(
      (sum, course) => sum + ((course?.obstacles || []).length || 0),
      0,
    );
    const openComments = courses.reduce((sum, course) => {
      const totals = getCoachCommentTotals(course?.reviewComments || []);
      return sum + totals.open;
    }, 0);
    const topVenue = getTopVenue(courses);

    return {
      totalCourses: courses.length,
      mappedCourses,
      totalObstacles,
      openComments,
      topVenue,
      attempts: countTrainingDiaryAttempts(trainingDiaryStore),
    };
  }, [courses, trainingDiaryStore]);

  const navigateToEdit = () => {
    (navigation as any).navigate(Screens.EditProfile);
  };

  const renderAvatar = (size: 'hero' | 'small' = 'hero') => {
    const avatarStyle = size === 'hero' ? styles.heroAvatar : styles.smallAvatar;
    const textStyle = size === 'hero' ? styles.heroInitials : styles.smallInitials;

    if (user?.image) {
      return (
        <Image
          source={{ uri: user.image }}
          style={avatarStyle}
          resizeMode="cover"
        />
      );
    }

    return (
      <View style={[avatarStyle, styles.initialsAvatar]}>
        <Text style={textStyle}>{initials}</Text>
      </View>
    );
  };

  const renderMetric = (label: string, value: string | number, icon: string, dark = false) => (
    <View style={[styles.metricCard, dark && styles.metricCardDark]}>
      <View style={[styles.metricIcon, dark && styles.metricIconDark]}>
        <Icon name={icon} size={hp(2)} color={dark ? Colors.ink : Colors.neutral1} />
      </View>
      <Text numberOfLines={1} style={[styles.metricValue, dark && styles.metricValueDark]}>
        {value}
      </Text>
      <Text numberOfLines={1} style={[styles.metricLabel, dark && styles.metricLabelDark]}>
        {label}
      </Text>
    </View>
  );

  const renderChip = (label: string, index: number, accent = false) => (
    <View key={`${label}-${index}`} style={[styles.chip, accent && styles.chipAccent]}>
      <Text style={[styles.chipText, accent && styles.chipTextAccent]}>{label}</Text>
    </View>
  );

  const renderEmptyLine = (label: string) => (
    <View style={styles.emptyLine}>
      <Icon name="add-circle-outline" size={hp(2.1)} color={Colors.accentDeep} />
      <Text style={styles.emptyLineText}>{label}</Text>
    </View>
  );

  const renderSectionTabs = () => (
    <View style={styles.tabs}>
      {SECTION_TABS.map(tab => {
        const active = selectedSection === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.84}
            style={[styles.tabButton, active && styles.tabButtonActive]}
            onPress={() => setSelectedSection(tab.key)}
          >
            <Icon
              name={tab.icon}
              size={hp(1.8)}
              color={active ? Colors.ink : Colors.neutral3}
            />
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderOverview = () => (
    <View style={styles.sectionPanel}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Rider Overview</Text>
        <TouchableOpacity activeOpacity={0.84} style={styles.smallEditButton} onPress={navigateToEdit}>
          <Icon name="create-outline" size={hp(1.7)} color={Colors.ink} />
          <Text style={styles.smallEditText}>Edit</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.bioText}>{about || 'Add a short rider bio to make this profile feel complete.'}</Text>

      <Text style={styles.groupTitle}>Skills</Text>
      <View style={styles.chipRow}>
        {skills.length ? skills.map((skill, index) => renderChip(skill, index, true)) : renderEmptyLine('Add riding strengths')}
      </View>

      <Text style={styles.groupTitle}>Current Goals</Text>
      <View style={styles.chipRow}>
        {goals.length ? goals.map((goal, index) => renderChip(goal, index)) : renderEmptyLine('Add training goals')}
      </View>
    </View>
  );

  const renderTraining = () => (
    <View style={styles.sectionPanel}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Training Snapshot</Text>
        <Text style={styles.sectionMeta}>Local + synced data</Text>
      </View>
      <View style={styles.metricsGrid}>
        {renderMetric('Courses', courseStats.totalCourses, 'folder-open-outline')}
        {renderMetric('Mapped', courseStats.mappedCourses, 'map-outline')}
        {renderMetric('Obstacles', courseStats.totalObstacles, 'trail-sign-outline')}
        {renderMetric('Attempts', courseStats.attempts, 'timer-outline')}
      </View>
      <View style={styles.featureRow}>
        <View style={styles.featureIcon}>
          <Icon name="location-outline" size={hp(2.2)} color={Colors.ink} />
        </View>
        <View style={styles.featureTextBlock}>
          <Text style={styles.featureLabel}>Favorite venue</Text>
          <Text numberOfLines={1} style={styles.featureValue}>
            {courseStats.topVenue
              ? `${courseStats.topVenue.label} (${courseStats.topVenue.count})`
              : 'No venue pattern yet'}
          </Text>
        </View>
      </View>
      <View style={styles.featureRow}>
        <View style={styles.featureIcon}>
          <Icon name="chatbubble-ellipses-outline" size={hp(2.2)} color={Colors.ink} />
        </View>
        <View style={styles.featureTextBlock}>
          <Text style={styles.featureLabel}>Open coach feedback</Text>
          <Text style={styles.featureValue}>{courseStats.openComments} unresolved comment{courseStats.openComments === 1 ? '' : 's'}</Text>
        </View>
      </View>
    </View>
  );

  const renderAchievements = () => (
    <View style={styles.sectionPanel}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Achievements</Text>
        <Text style={styles.sectionMeta}>{achievements.length || 'None yet'}</Text>
      </View>
      {achievements.length ? (
        achievements.map((achievement, index) => (
          <View key={`${achievement}-${index}`} style={styles.achievementItem}>
            <View style={styles.achievementBadge}>
              <Text style={styles.achievementNumber}>{index + 1}</Text>
            </View>
            <Text style={styles.achievementText}>{achievement}</Text>
          </View>
        ))
      ) : (
        renderEmptyLine('Add competition or training milestones')
      )}
    </View>
  );

  const renderAccount = () => (
    <View style={styles.sectionPanel}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Account Details</Text>
        <Text style={styles.sectionMeta}>{completion.percent}% complete</Text>
      </View>
      <View style={styles.contactRow}>
        <Icon name="mail-outline" size={hp(2)} color={Colors.accentDeep} />
        <Text numberOfLines={1} style={styles.contactText}>{email || 'Email not set'}</Text>
      </View>
      <View style={styles.contactRow}>
        <Icon name="call-outline" size={hp(2)} color={Colors.accentDeep} />
        <Text numberOfLines={1} style={styles.contactText}>{phone || 'Phone not set'}</Text>
      </View>
      <View style={styles.checklist}>
        {completion.items.map(item => (
          <View key={item.key} style={styles.checkItem}>
            <Icon
              name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
              size={hp(1.9)}
              color={item.completed ? Colors.success : Colors.neutral3}
            />
            <Text style={styles.checkText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderSelectedSection = () => {
    if (selectedSection === 'training') return renderTraining();
    if (selectedSection === 'achievements') return renderAchievements();
    if (selectedSection === 'account') return renderAccount();
    return renderOverview();
  };

  return (
    <View style={styles.container}>
      <Header
        backIcon={false}
        Title="Profile"
        navigation={navigation}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={barnProfileHero}
          resizeMode="cover"
          imageStyle={styles.heroImage}
          style={styles.hero}
        >
          <View style={styles.heroShade} />
          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              {renderAvatar('hero')}
              <TouchableOpacity activeOpacity={0.86} style={styles.heroEditButton} onPress={navigateToEdit}>
                <Icon name="create-outline" size={hp(1.8)} color={Colors.ink} />
                <Text style={styles.heroEditText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
            <Text numberOfLines={2} style={styles.name}>{displayName}</Text>
            <View style={styles.rolePill}>
              <Icon name="medal-outline" size={hp(1.6)} color={Colors.ink} />
              <Text style={styles.roleText}>Rider Profile</Text>
            </View>
            <Text numberOfLines={3} style={styles.heroBio}>
              {about || 'Build a stronger profile with your riding goals, achievements, and training strengths.'}
            </Text>

            <View style={styles.completionPanel}>
              <View style={styles.completionTop}>
                <Text style={styles.completionTitle}>Profile Completion</Text>
                <Text style={styles.completionPercent}>{completion.percent}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${completion.percent}%` }]} />
              </View>
              <Text numberOfLines={2} style={styles.completionHint}>
                {completion.remainingLabels.length
                  ? `Next: ${completion.remainingLabels.slice(0, 3).join(', ')}`
                  : 'Ready for course sheets, collaboration, and training records.'}
              </Text>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.statsStrip}>
          {renderMetric('Courses', courseStats.totalCourses, 'folder-outline', true)}
          {renderMetric('Attempts', courseStats.attempts, 'timer-outline', true)}
          {renderMetric('Open', courseStats.openComments, 'chatbubble-outline', true)}
        </View>

        {renderSectionTabs()}
        {renderSelectedSection()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  scrollContent: {
    paddingBottom: hp(15),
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
    backgroundColor: 'rgba(7,7,8,0.62)',
  },
  heroContent: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(2.6),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroAvatar: {
    width: hp(11.5),
    height: hp(11.5),
    borderRadius: hp(5.75),
    borderWidth: 3,
    borderColor: Colors.accent,
    backgroundColor: Colors.surfaceDeep,
  },
  smallAvatar: {
    width: hp(5),
    height: hp(5),
    borderRadius: hp(2.5),
  },
  initialsAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInitials: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3),
  },
  smallInitials: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.8),
  },
  heroEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(2),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.9),
    marginLeft: wp(3),
  },
  heroEditText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginLeft: wp(1),
  },
  name: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3.1),
    marginTop: hp(1.4),
  },
  rolePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.55),
    marginTop: hp(0.9),
  },
  roleText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(0.8),
  },
  heroBio: {
    color: Colors.neutral3,
    fontFamily: Fonts.regular,
    fontSize: hp(1.55),
    lineHeight: hp(2.25),
    marginTop: hp(1.1),
  },
  completionPanel: {
    borderRadius: hp(2),
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: wp(3),
    marginTop: hp(2),
  },
  completionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  completionTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
  },
  completionPercent: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
  },
  progressTrack: {
    height: hp(0.9),
    borderRadius: hp(0.45),
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: hp(1),
  },
  progressFill: {
    height: '100%',
    borderRadius: hp(0.45),
    backgroundColor: Colors.accent,
  },
  completionHint: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
    marginTop: hp(0.8),
  },
  statsStrip: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    marginTop: hp(1.6),
  },
  metricCard: {
    flex: 1,
    borderRadius: hp(1.8),
    backgroundColor: Colors.surface,
    padding: wp(3),
    marginRight: wp(2),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  metricCardDark: {
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  metricIcon: {
    width: hp(3.4),
    height: hp(3.4),
    borderRadius: hp(1.7),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary3,
  },
  metricIconDark: {
    backgroundColor: Colors.accent,
  },
  metricValue: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.15),
    marginTop: hp(0.8),
  },
  metricValueDark: {
    color: Colors.neutral1,
  },
  metricLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.18),
    marginTop: hp(0.15),
  },
  metricLabelDark: {
    color: Colors.neutral3,
  },
  tabs: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    borderRadius: hp(2),
    backgroundColor: Colors.secondary3,
    padding: hp(0.55),
    marginTop: hp(1.8),
  },
  tabButton: {
    flex: 1,
    minHeight: hp(4.5),
    borderRadius: hp(1.5),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  tabButtonActive: {
    backgroundColor: Colors.accent,
  },
  tabText: {
    color: Colors.neutral3,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.17),
    marginLeft: wp(0.6),
  },
  tabTextActive: {
    color: Colors.ink,
  },
  sectionPanel: {
    width: wp(90),
    alignSelf: 'center',
    borderRadius: hp(2.3),
    backgroundColor: Colors.surface,
    padding: wp(4),
    marginTop: hp(1.5),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1.2),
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
    fontSize: hp(1.3),
  },
  smallEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(2.2),
    paddingVertical: hp(0.55),
  },
  smallEditText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(0.7),
  },
  bioText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.55),
    lineHeight: hp(2.35),
  },
  groupTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
    marginTop: hp(1.5),
    marginBottom: hp(0.7),
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    borderRadius: hp(1.5),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.65),
    marginRight: wp(1.1),
    marginBottom: hp(0.8),
  },
  chipAccent: {
    backgroundColor: Colors.secondary2,
  },
  chipText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
  },
  chipTextAccent: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  emptyLine: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.7),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.6),
    paddingVertical: hp(0.9),
  },
  emptyLineText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginLeft: wp(1),
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginRight: -wp(2),
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.8),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(3),
    marginTop: hp(1),
  },
  featureIcon: {
    width: hp(4.2),
    height: hp(4.2),
    borderRadius: hp(2.1),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  featureTextBlock: {
    flex: 1,
    marginLeft: wp(3),
  },
  featureLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
  },
  featureValue: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
    marginTop: hp(0.25),
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(16,17,20,0.07)',
  },
  achievementBadge: {
    width: hp(3.4),
    height: hp(3.4),
    borderRadius: hp(1.7),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginRight: wp(2.5),
  },
  achievementNumber: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
  },
  achievementText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.5),
    lineHeight: hp(2.25),
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    marginBottom: hp(0.9),
  },
  contactText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    marginLeft: wp(2),
  },
  checklist: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(0.8),
  },
  checkItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.8),
  },
  checkText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.3),
    marginLeft: wp(1),
  },
});

export default Profile;
