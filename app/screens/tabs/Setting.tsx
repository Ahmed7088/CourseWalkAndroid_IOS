import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import axios from 'axios';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  check,
  checkNotifications,
  openSettings,
  PERMISSIONS,
  RESULTS,
} from 'react-native-permissions';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';

import { barnSettingsHero } from '../../../assets';
import { Button, Loader, Modal } from '../../components';
import Header from '../../components/Header';
import { logout } from '../../redux/features/userSlice';
import { RootState } from '../../redux/store';
import { Colors } from '../../theme';
import {
  BaseUrl,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PDF_EXPORT_SETTINGS,
  Fonts,
  Screens,
  cleanProfileText,
  getOfflineSyncDisplayState,
  getProfileDisplayName,
  getProfileInitials,
  getToken,
  getUser,
  loadNotificationSettingsPreferences,
  loadPdfExportSettingsPreferences,
  saveNotificationSettingsPreferences,
  savePdfExportSettingsPreferences,
  type NotificationSettingsPreferences,
  type PdfExportSettingsPreferences,
} from '../../utils';

type RootStackParamList = {
  Courses: undefined;
  ForgotPassword: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Courses'>;

type Props = {
  navigation: NavigationProp;
};

type User = {
  _id?: string;
  email?: string;
  firstname?: string;
  lastname?: string;
  image?: string;
  type?: string;
};

type PermissionTone = 'allowed' | 'limited' | 'attention' | 'neutral';

type PermissionHealth = {
  key: string;
  label: string;
  subtitle: string;
  icon: string;
  status: string;
  tone: PermissionTone;
};

const APP_VERSION = Platform.OS === 'android' ? '1.0.6' : '1.0.4';

const notificationRows: Array<{
  key: keyof NotificationSettingsPreferences;
  label: string;
  subtitle: string;
  icon: string;
}> = [
  {
    key: 'coachComments',
    label: 'Coach comments',
    subtitle: 'Thread replies, resolves, and mentions.',
    icon: 'chatbubble-ellipses-outline',
  },
  {
    key: 'syncFailures',
    label: 'Sync failures',
    subtitle: 'Offline queue and retry warnings.',
    icon: 'cloud-offline-outline',
  },
  {
    key: 'successfulUploads',
    label: 'Successful uploads',
    subtitle: 'When queued course changes finish syncing.',
    icon: 'cloud-done-outline',
  },
  {
    key: 'courseActivity',
    label: 'Course activity',
    subtitle: 'Course creates, edits, deletes, and shared activity.',
    icon: 'trail-sign-outline',
  },
  {
    key: 'diaryAndAnnotations',
    label: 'Diary & annotations',
    subtitle: 'Training attempts and media markup activity.',
    icon: 'create-outline',
  },
];

const pdfRows: Array<{
  key: keyof PdfExportSettingsPreferences;
  label: string;
  subtitle: string;
  icon: string;
}> = [
  {
    key: 'includeCourseMap',
    label: 'Course map',
    subtitle: 'Mapped obstacles and route layout.',
    icon: 'map-outline',
  },
  {
    key: 'includeMediaAnnotations',
    label: 'Media annotations',
    subtitle: 'Arrows, notes, circles, and timestamp summaries.',
    icon: 'brush-outline',
  },
  {
    key: 'includeCoachComments',
    label: 'Coach comments',
    subtitle: 'Open/resolved threads and replies.',
    icon: 'chatbox-ellipses-outline',
  },
  {
    key: 'includeTrainingDiary',
    label: 'Training diary',
    subtitle: 'Attempts, faults, refusals, notes, and next work.',
    icon: 'timer-outline',
  },
  {
    key: 'includeQrCode',
    label: 'QR link',
    subtitle: 'Course link QR on exported sheets.',
    icon: 'qr-code-outline',
  },
  {
    key: 'includeSignatureBlock',
    label: 'Signature block',
    subtitle: 'Prepared-by, coach, rider, and date lines.',
    icon: 'pencil-outline',
  },
];

const androidPermission = (name: string) => (PERMISSIONS.ANDROID as any)?.[name];

const getPermissionStatusMeta = (status?: string): { status: string; tone: PermissionTone } => {
  if (status === RESULTS.GRANTED) return { status: 'Allowed', tone: 'allowed' };
  if (status === RESULTS.LIMITED) return { status: 'Limited', tone: 'limited' };
  if (status === RESULTS.BLOCKED) return { status: 'Blocked', tone: 'attention' };
  if (status === RESULTS.DENIED) return { status: 'Ask on use', tone: 'neutral' };
  return { status: 'Not available', tone: 'neutral' };
};

const checkOptionalPermission = async (permission?: string) => {
  if (!permission) return RESULTS.GRANTED;
  return check(permission as any);
};

const buildPermissionHealth = async (): Promise<PermissionHealth[]> => {
  const cameraPermission =
    Platform.OS === 'android' ? PERMISSIONS.ANDROID.CAMERA : PERMISSIONS.IOS.CAMERA;
  const photoPermission =
    Platform.OS === 'android'
      ? Number(Platform.Version) >= 33
        ? androidPermission('READ_MEDIA_IMAGES')
        : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE
      : PERMISSIONS.IOS.PHOTO_LIBRARY;
  const notificationPermission =
    Platform.OS === 'android' && Number(Platform.Version) >= 33
      ? androidPermission('POST_NOTIFICATIONS')
      : undefined;

  const [cameraStatus, photoStatus, notificationStatus] = await Promise.all([
    checkOptionalPermission(cameraPermission),
    checkOptionalPermission(photoPermission),
    notificationPermission
      ? checkOptionalPermission(notificationPermission)
      : checkNotifications()
          .then(result => result.status)
          .catch(() => RESULTS.GRANTED),
  ]);

  const camera = getPermissionStatusMeta(cameraStatus);
  const photos = getPermissionStatusMeta(photoStatus);
  const notifications = getPermissionStatusMeta(notificationStatus);

  return [
    {
      key: 'camera',
      label: 'Camera',
      subtitle: 'Used for profile photos and course media.',
      icon: 'camera-outline',
      ...camera,
    },
    {
      key: 'photos',
      label: 'Photos',
      subtitle: 'Used for uploads and course image references.',
      icon: 'images-outline',
      ...photos,
    },
    {
      key: 'notifications',
      label: 'Notifications',
      subtitle: 'Used for useful in-app and system alerts.',
      icon: 'notifications-outline',
      ...notifications,
    },
  ];
};

export default function Settings({ navigation }: Props) {
  const dispatch = useDispatch();
  const courses = useSelector((state: RootState) => state.course.courses || []);
  const syncPendingCount = useSelector((state: RootState) => state.course.syncPendingCount || 0);
  const deadLetterCount = useSelector((state: RootState) => state.course.deadLetterCount || 0);
  const syncLastSuccessAt = useSelector((state: RootState) => state.course.syncLastSuccessAt);
  const syncError = useSelector((state: RootState) => state.course.syncError);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [permissionHealth, setPermissionHealth] = useState<PermissionHealth[]>([]);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationSettingsPreferences>(
    DEFAULT_NOTIFICATION_SETTINGS,
  );
  const [pdfPrefs, setPdfPrefs] = useState<PdfExportSettingsPreferences>(
    DEFAULT_PDF_EXPORT_SETTINGS,
  );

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

  const displayName = getProfileDisplayName(user || {});
  const initials = getProfileInitials(user || {});
  const email = cleanProfileText(user?.email);
  const enabledNotificationCount = Object.values(notificationPrefs).filter(Boolean).length;
  const enabledPdfCount = Object.values(pdfPrefs).filter(Boolean).length;

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchSettings = async () => {
        try {
          const [storedUser, notificationSettings, pdfSettings, permissions] = await Promise.all([
            getUser() as Promise<User | null>,
            loadNotificationSettingsPreferences(),
            loadPdfExportSettingsPreferences(),
            buildPermissionHealth(),
          ]);

          if (!isActive) return;
          setUser(storedUser || {});
          setNotificationPrefs(notificationSettings);
          setPdfPrefs(pdfSettings);
          setPermissionHealth(permissions);
        } catch (error) {
          console.error('Failed to fetch settings:', error);
        }
      };

      fetchSettings();

      return () => {
        isActive = false;
      };
    }, []),
  );

  const openSystemSettings = () => {
    openSettings().catch(() => Linking.openSettings());
  };

  const onDeleteButtonPressed = () => {
    setShowMessage(true);
    setMessage(
      '8:Are you sure you want to delete your account? This action cannot be undone.',
    );
  };

  const handleDeleteAccount = async () => {
    setIsLoading(true);
    try {
      const storedUser = (await getUser()) as User | null;
      const token = await getToken();
      if (!token || !storedUser?._id) throw new Error('Missing account session');

      const res = await axios.delete(`${BaseUrl}users/${storedUser._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 200) await handleLogout();
    } catch (error: any) {
      if (
        error?.message === 'Network request failed' ||
        error?.message === 'Network Error' ||
        error?.code === 'ERR_NETWORK'
      ) {
        setShowMessage(true);
        setMessage('2:Network error. Please check your internet connection.');
      }
      console.error('Account deletion failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoutGmail = async () => {
    try {
      await GoogleSignin.revokeAccess();
      await GoogleSignin.signOut();
    } catch (e) {
      console.warn('Google logout failed', e);
    }
  };

  const onPressPrivacy = () =>
    (navigation as any).navigate(Screens.PrivacyPolicy, {
      targetScreen: Screens.PrivacyPolicy,
    });

  const handleLogout = async () => {
    setIsLoading(true);

    let storedUser: User | null = null;
    try {
      const userData = await AsyncStorage.getItem('user');
      storedUser = userData ? JSON.parse(userData) : null;
    } catch (readError) {
      console.warn('Could not read user from AsyncStorage:', readError);
    }

    if (storedUser?.type === 'social') {
      try {
        await handleLogoutGmail();
      } catch (gmailError) {
        console.error('Error during Google logout:', gmailError);
      }
    }
    try {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('user');
    } catch (clearError) {
      console.warn('Could not clear AsyncStorage:', clearError);
    }
    try {
      dispatch(logout());
    } catch (restartError) {
      console.error('Logout dispatch failed:', restartError);
    }

    setIsLoading(false);
  };

  const toggleNotificationPreference = async (key: keyof NotificationSettingsPreferences) => {
    const next = { ...notificationPrefs, [key]: !notificationPrefs[key] };
    setNotificationPrefs(next);
    await saveNotificationSettingsPreferences(next);
  };

  const togglePdfPreference = async (key: keyof PdfExportSettingsPreferences) => {
    const next = { ...pdfPrefs, [key]: !pdfPrefs[key] };
    setPdfPrefs(next);
    await savePdfExportSettingsPreferences(next);
  };

  const renderAvatar = () => {
    if (user?.image) {
      return <Image source={{ uri: user.image }} style={styles.profileAvatar} resizeMode="cover" />;
    }

    return (
      <View style={[styles.profileAvatar, styles.initialsAvatar]}>
        <Text style={styles.initialsText}>{initials}</Text>
      </View>
    );
  };

  const renderStatusPill = (label: string, tone: PermissionTone | 'warning' | 'dark' = 'dark') => (
    <View
      style={[
        styles.statusPill,
        tone === 'allowed' && styles.statusAllowed,
        tone === 'limited' && styles.statusLimited,
        tone === 'attention' && styles.statusAttention,
        tone === 'warning' && styles.statusWarning,
      ]}
    >
      <Text
        style={[
          styles.statusPillText,
          (tone === 'allowed' || tone === 'limited' || tone === 'attention' || tone === 'warning') &&
            styles.statusPillTextDark,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  const renderCard = (
    title: string,
    subtitle: string,
    icon: string,
    children: React.ReactNode,
    trailing?: React.ReactNode,
  ) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.cardIcon}>
            <Icon name={icon} size={hp(2.2)} color={Colors.ink} />
          </View>
          <View style={styles.cardTitleBlock}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          </View>
        </View>
        {trailing}
      </View>
      {children}
    </View>
  );

  const renderSettingsRow = ({
    icon,
    label,
    subtitle,
    onPress,
    right,
    danger = false,
  }: {
    icon: string;
    label: string;
    subtitle?: string;
    onPress?: () => void;
    right?: React.ReactNode;
    danger?: boolean;
  }) => {
    const RowComponent = onPress ? TouchableOpacity : View;

    return (
      <RowComponent
        activeOpacity={0.86}
        style={styles.row}
        onPress={onPress as any}
      >
        <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
          <Icon name={icon} size={hp(2)} color={danger ? Colors.neutral1 : Colors.accentDeep} />
        </View>
        <View style={styles.rowTextBlock}>
          <Text style={[styles.rowTitle, danger && styles.rowTitleDanger]}>{label}</Text>
          {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
        </View>
        {right || (onPress ? <Icon name="chevron-forward" size={hp(2.2)} color={Colors.inkMuted} /> : null)}
      </RowComponent>
    );
  };

  const renderToggleRow = ({
    icon,
    label,
    subtitle,
    value,
    onToggle,
  }: {
    icon: string;
    label: string;
    subtitle: string;
    value: boolean;
    onToggle: () => void;
  }) =>
    renderSettingsRow({
      icon,
      label,
      subtitle,
      right: (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: 'rgba(16,17,20,0.16)', true: Colors.secondary2 }}
          thumbColor={value ? Colors.accent : Colors.neutral1}
          ios_backgroundColor="rgba(16,17,20,0.16)"
        />
      ),
    });

  const renderPermissionRow = (permission: PermissionHealth) =>
    renderSettingsRow({
      icon: permission.icon,
      label: permission.label,
      subtitle: permission.subtitle,
      onPress: permission.tone === 'attention' ? openSystemSettings : undefined,
      right: renderStatusPill(permission.status, permission.tone),
    });

  return (
    <View style={styles.container}>
      <Header
        backIcon={false}
        Title="Settings"
        navigation={navigation}
        onPressBack={() => navigation.navigate('Courses')}
      />
      <Modal
        visible={showMessage}
        setShowMessage={setShowMessage}
        message={message}
        onDelete={handleDeleteAccount}
        onLogout={handleLogout}
      />
      <Loader loading={isLoading} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={barnSettingsHero}
          resizeMode="cover"
          imageStyle={styles.heroImage}
          style={styles.hero}
        >
          <View style={styles.heroShade} />
          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              {renderAvatar()}
              <View style={styles.heroTextBlock}>
                <Text style={styles.heroKicker}>Course Walk Settings</Text>
                <Text numberOfLines={1} style={styles.heroTitle}>{displayName}</Text>
                <Text numberOfLines={1} style={styles.heroSubtitle}>{email || 'Account email not set'}</Text>
              </View>
            </View>
            <View style={styles.heroStatusRow}>
              {renderStatusPill(`v${APP_VERSION}`, 'warning')}
              {renderStatusPill(syncDisplayState.label, syncDisplayState.tone === 'failed' ? 'attention' : syncDisplayState.tone === 'pending' ? 'warning' : 'allowed')}
            </View>
          </View>
        </ImageBackground>

        {renderCard(
          'Account',
          'Identity, profile, and session',
          'person-circle-outline',
          <>
            {renderSettingsRow({
              icon: 'person-outline',
              label: 'Profile',
              subtitle: 'View your rider identity and completion status.',
              onPress: () => (navigation as any).navigate(Screens.ProfileStack),
            })}
            {renderSettingsRow({
              icon: 'mail-outline',
              label: 'Signed in as',
              subtitle: email || 'Email not available',
              right: renderStatusPill(user?.type === 'social' ? 'Social' : 'Email', 'dark'),
            })}
          </>,
        )}

        {renderCard(
          'Sync & Storage',
          'Offline queue and local app data',
          'sync-circle-outline',
          <>
            {renderSettingsRow({
              icon: syncDisplayState.icon,
              label: syncDisplayState.label,
              subtitle: syncDisplayState.statusMessage,
              right: renderStatusPill(
                deadLetterCount > 0 ? `${deadLetterCount} failed` : `${syncPendingCount} pending`,
                deadLetterCount > 0 ? 'attention' : syncPendingCount > 0 ? 'warning' : 'allowed',
              ),
            })}
            {renderSettingsRow({
              icon: 'folder-open-outline',
              label: 'Course storage',
              subtitle: `${courses.length} course${courses.length === 1 ? '' : 's'} available on this device.`,
              right: renderStatusPill('Local', 'dark'),
            })}
          </>,
        )}

        {renderCard(
          'Notifications',
          'Choose what deserves attention',
          'notifications-outline',
          <>
            {notificationRows.map(row => (
              <View key={row.key}>
                {renderToggleRow({
                  ...row,
                  value: notificationPrefs[row.key],
                  onToggle: () => toggleNotificationPreference(row.key),
                })}
              </View>
            ))}
          </>,
          renderStatusPill(`${enabledNotificationCount}/${notificationRows.length}`, 'warning'),
        )}

        {renderCard(
          'PDF Export Defaults',
          'What premium course sheets include',
          'document-text-outline',
          <>
            {pdfRows.map(row => (
              <View key={row.key}>
                {renderToggleRow({
                  ...row,
                  value: pdfPrefs[row.key],
                  onToggle: () => togglePdfPreference(row.key),
                })}
              </View>
            ))}
          </>,
          renderStatusPill(`${enabledPdfCount}/${pdfRows.length}`, 'warning'),
        )}

        {renderCard(
          'Permissions',
          'Camera, photos, and notification access',
          'shield-checkmark-outline',
          <>
            {permissionHealth.map(permission => (
              <View key={permission.key}>{renderPermissionRow(permission)}</View>
            ))}
            {renderSettingsRow({
              icon: 'settings-outline',
              label: 'Open system settings',
              subtitle: 'Manage app permissions directly from Android or iOS settings.',
              onPress: openSystemSettings,
            })}
          </>,
        )}

        {renderCard(
          'Privacy & Data',
          'Policy and local preference controls',
          'lock-closed-outline',
          <>
            {renderSettingsRow({
              icon: 'shield-checkmark-outline',
              label: 'Privacy Policy',
              subtitle: 'Review how Course Walk handles account and course data.',
              onPress: onPressPrivacy,
            })}
            {renderSettingsRow({
              icon: 'phone-portrait-outline',
              label: 'Local-only preferences',
              subtitle: 'Notification and PDF defaults stay on this device.',
              right: renderStatusPill('Private', 'allowed'),
            })}
          </>,
        )}

        {renderCard(
          'Support',
          'Help, diagnostics, and app info',
          'help-buoy-outline',
          <>
            {renderSettingsRow({
              icon: 'mail-unread-outline',
              label: 'Contact support',
              subtitle: 'Send a support email with your app version.',
              onPress: () =>
                Linking.openURL(
                  `mailto:support@coursewalk.inovat8.com?subject=Course%20Walk%20Support%20v${APP_VERSION}`,
                ).catch(() => undefined),
            })}
            {renderSettingsRow({
              icon: 'information-circle-outline',
              label: 'App version',
              subtitle: `${Platform.OS} build ${APP_VERSION}`,
              right: renderStatusPill(APP_VERSION, 'dark'),
            })}
          </>,
        )}

        <View style={styles.dangerCard}>
          <View style={styles.dangerHeader}>
            <View>
              <Text style={styles.dangerKicker}>Danger Zone</Text>
              <Text style={styles.dangerTitle}>Account actions</Text>
            </View>
            <Icon name="warning-outline" size={hp(3)} color={Colors.danger} />
          </View>
          {renderSettingsRow({
            icon: 'log-out-outline',
            label: 'Log out',
            subtitle: 'End this session on the current device.',
            onPress: () => {
              setShowMessage(true);
              setMessage('9:Are you sure you want to log out?');
            },
          })}
          {renderSettingsRow({
            icon: 'trash-outline',
            label: 'Delete Account & Related Data',
            subtitle: 'Permanently remove your account from Course Walk.',
            onPress: onDeleteButtonPressed,
            danger: true,
          })}
          <Button
            style={styles.logoutButton}
            textStyle={styles.logoutButtonText as any}
            Title="Log out"
            onPress={() => {
              setShowMessage(true);
              setMessage('9:Are you sure you want to log out?');
            }}
          />
        </View>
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
    backgroundColor: 'rgba(7,7,8,0.64)',
  },
  heroContent: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(2.4),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileAvatar: {
    width: hp(8.2),
    height: hp(8.2),
    borderRadius: hp(4.1),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  initialsAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.3),
  },
  heroTextBlock: {
    flex: 1,
    marginLeft: wp(3.5),
  },
  heroKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.5),
    marginTop: hp(0.25),
  },
  heroSubtitle: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginTop: hp(0.3),
  },
  heroStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.6),
  },
  card: {
    width: wp(90),
    alignSelf: 'center',
    borderRadius: hp(2.3),
    backgroundColor: Colors.surface,
    padding: wp(3.4),
    marginTop: hp(1.5),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(0.9),
  },
  cardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: wp(2),
  },
  cardIcon: {
    width: hp(4.4),
    height: hp(4.4),
    borderRadius: hp(2.2),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginRight: wp(2.5),
  },
  cardTitleBlock: {
    flex: 1,
  },
  cardTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.85),
  },
  cardSubtitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
    marginTop: hp(0.2),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.8),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.7),
    paddingVertical: hp(1),
    marginTop: hp(0.8),
  },
  rowIcon: {
    width: hp(3.8),
    height: hp(3.8),
    borderRadius: hp(1.9),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral1,
    marginRight: wp(2.3),
  },
  rowIconDanger: {
    backgroundColor: Colors.danger,
  },
  rowTextBlock: {
    flex: 1,
    paddingRight: wp(2),
  },
  rowTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.48),
  },
  rowTitleDanger: {
    color: Colors.danger,
  },
  rowSubtitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.22),
    marginTop: hp(0.22),
    lineHeight: hp(1.75),
  },
  statusPill: {
    alignSelf: 'center',
    borderRadius: hp(1.3),
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(2.2),
    paddingVertical: hp(0.45),
    marginRight: wp(1),
    marginBottom: hp(0.6),
  },
  statusAllowed: {
    backgroundColor: 'rgba(31,138,91,0.14)',
  },
  statusLimited: {
    backgroundColor: Colors.secondary2,
  },
  statusAttention: {
    backgroundColor: 'rgba(196,77,61,0.14)',
  },
  statusWarning: {
    backgroundColor: Colors.accent,
  },
  statusPillText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.15),
  },
  statusPillTextDark: {
    color: Colors.ink,
  },
  dangerCard: {
    width: wp(90),
    alignSelf: 'center',
    borderRadius: hp(2.3),
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(196,77,61,0.3)',
    padding: wp(3.4),
    marginTop: hp(1.5),
  },
  dangerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(0.5),
  },
  dangerKicker: {
    color: Colors.danger,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.2),
    textTransform: 'uppercase',
  },
  dangerTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.9),
    marginTop: hp(0.25),
  },
  logoutButton: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.secondary3,
    marginTop: hp(1.2),
    elevation: 0,
    shadowOpacity: 0,
  },
  logoutButtonText: {
    color: Colors.ink,
  },
});
