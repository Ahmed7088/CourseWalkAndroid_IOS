// BottomTabs.tsx
import 'react-native-reanimated';
import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';

import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp
} from 'react-native-responsive-screen';
import { TabNotificationBadge } from '../components';
import { Notification } from '../screens';
import { RootState } from '../redux/store';
import CourseStack from './courseStack';
import ProfileStack from './profileStack';
import SettingStack from './settingStack';
import {
  Screens,
  buildNotifications,
  getNotificationUnreadCount,
  loadDeletedNotificationIds,
  loadNotificationEvents,
  loadPendingEmailConfirmation,
  loadReadNotificationIds,
  subscribeToNotificationStateChanges,
  type StoredNotificationEvent,
} from '../utils';
import { Colors } from '../theme';

type IconProps = { name: string; color: string; size: number };
const Tab = createBottomTabNavigator();

function CustomTabBarIcon({ name, color, size }: IconProps) {
  return <Icon name={name} size={size} color={color} />;
}

export default function BottomTabs() {
  const insets = useSafeAreaInsets();
  const courses = useSelector((state: RootState) => state.course.courses || []);
  const deadLetterCount = useSelector((state: RootState) => state.course.deadLetterCount || 0);
  const syncError = useSelector((state: RootState) => state.course.syncError);
  const accountError = useSelector((state: RootState) => state.user.error);
  const [notificationEvents, setNotificationEvents] = React.useState<StoredNotificationEvent[]>([]);
  const [readNotificationIds, setReadNotificationIds] = React.useState<string[]>([]);
  const [deletedNotificationIds, setDeletedNotificationIds] = React.useState<string[]>([]);
  const [pendingEmailConfirmation, setPendingEmailConfirmationState] = React.useState<{
    email: string;
    createdAt: string;
  } | null>(null);

  const refreshNotificationBadge = React.useCallback(async () => {
    const [events, readIds, deletedIds, pendingEmail] = await Promise.all([
      loadNotificationEvents(),
      loadReadNotificationIds(),
      loadDeletedNotificationIds(),
      loadPendingEmailConfirmation(),
    ]);

    setNotificationEvents(events);
    setReadNotificationIds(readIds);
    setDeletedNotificationIds(deletedIds);
    setPendingEmailConfirmationState(pendingEmail);
  }, []);

  React.useEffect(() => {
    refreshNotificationBadge();
  }, [refreshNotificationBadge]);

  React.useEffect(
    () =>
      subscribeToNotificationStateChanges(() => {
        refreshNotificationBadge();
      }),
    [refreshNotificationBadge],
  );

  const unreadNotificationCount = React.useMemo(
    () =>
      getNotificationUnreadCount(
        buildNotifications({
          courses,
          events: notificationEvents,
          readIds: readNotificationIds,
          deletedIds: deletedNotificationIds,
          pendingEmailConfirmation,
          deadLetterCount,
          syncError,
          accountError,
        }),
      ),
    [
      accountError,
      courses,
      deadLetterCount,
      deletedNotificationIds,
      notificationEvents,
      pendingEmailConfirmation,
      readNotificationIds,
      syncError,
    ],
  );

  // Comfortable base height so icons never clip; then add safe-area.
  const BASE_BAR_HEIGHT = Platform.OS === 'ios' ? hp(10) : hp(9); // Increased height for better touch targets
  const BAR_HEIGHT = BASE_BAR_HEIGHT + (Platform.OS === 'ios' ? insets.bottom : hp(0));

  return (
    <Tab.Navigator
      screenListeners={{
        state: () => {
          refreshNotificationBadge();
        },
      }}
      screenOptions={{
        // Gradient background - fixed implementation
        tabBarBackground: () => (
          <LinearGradient
            colors={[Colors.secondary3, Colors.gradient, Colors.secondary3]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ),

        // Tab bar styling
        tabBarStyle: {
          position: 'absolute',
          left: wp(2), // Add some side margin
          right: wp(2),
          // bottom: Platform.OS === 'ios' ? insets.bottom : hp(1),
          height: BAR_HEIGHT,
          paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, hp(1)) : hp(1.5),
          paddingTop: hp(1.5),
          backgroundColor: Colors.secondary3,
          borderTopWidth: 0,
          elevation: 12,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          borderBottomLeftRadius: Platform.OS === 'ios' ? 0 : 26,
          borderBottomRightRadius: Platform.OS === 'ios' ? 0 : 26,
          // Add subtle shadow for better visibility
          shadowColor: Colors.shadow,
          shadowOffset: { width: 0, height: -8 },
          shadowOpacity: 0.25,
          shadowRadius: 18,
        },

        tabBarHideOnKeyboard: true,
        tabBarShowLabel: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.neutral3,

        // Icon styling improvements
        tabBarIconStyle: {
          width: wp(10),
          height: hp(5),
          justifyContent: 'center',
          alignItems: 'center',
        },

        headerShown: false,
      }}
    >
      <Tab.Screen
        name={Screens.CourseStack}
        component={CourseStack}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <CustomTabBarIcon
              name={focused ? 'home' : 'home-outline'}
              color={color}
              size={hp(4)} // Slightly reduced size for better fit
            />
          ),
        }}
      />
      <Tab.Screen
        name={Screens.ProfileStack}
        component={ProfileStack}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <CustomTabBarIcon
              name={focused ? 'person' : 'person-outline'}
              color={color}
              size={hp(4)}
            />
          ),
        }}
      />
      <Tab.Screen
        name={Screens.Notification}
        component={Notification}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.iconWithBadge}>
              <CustomTabBarIcon
                name={focused ? 'notifications' : 'notifications-outline'}
                color={color}
                size={hp(4)}
              />
              <TabNotificationBadge count={unreadNotificationCount} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name={Screens.SettingStack}
        component={SettingStack}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <CustomTabBarIcon
              name={focused ? 'settings' : 'settings-outline'}
              color={color}
              size={hp(4)}
            />
          ),
        }}
      />

    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  iconWithBadge: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
