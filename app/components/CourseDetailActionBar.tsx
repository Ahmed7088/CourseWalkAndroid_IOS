import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import { Fonts } from '../utils';

type Action = {
  label: string;
  icon: string;
  testID: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
};

type Props = {
  onEdit: () => void;
  onComment: () => void;
  onExport: () => void;
  disabled?: boolean;
};

const CourseDetailActionBar = ({
  onEdit,
  onComment,
  onExport,
  disabled = false,
}: Props) => {
  const insets = useSafeAreaInsets();
  const actions: Action[] = [
    {
      label: 'Edit',
      icon: 'create-outline',
      testID: 'course-detail-edit-action',
      onPress: onEdit,
      disabled,
    },
    {
      label: 'Comment',
      icon: 'chatbubble-ellipses-outline',
      testID: 'course-detail-comment-action',
      onPress: onComment,
      disabled,
    },
    {
      label: 'Export',
      icon: 'download-outline',
      testID: 'course-detail-export-action',
      onPress: onExport,
      primary: true,
      disabled,
    },
  ];

  return (
    <View style={[styles.bar, { bottom: hp(10.2) + insets.bottom }]} pointerEvents="box-none">
      <View style={styles.inner}>
        {actions.map(action => (
          <TouchableOpacity
            key={action.label}
            testID={action.testID}
            activeOpacity={0.86}
            disabled={action.disabled}
            style={[
              styles.actionButton,
              action.primary && styles.primaryAction,
              action.disabled && styles.disabledAction,
            ]}
            onPress={action.onPress}
          >
            <Icon
              name={action.icon}
              size={hp(2.1)}
              color={action.primary ? Colors.ink : Colors.neutral1}
            />
            <Text style={[styles.actionText, action.primary && styles.primaryActionText]}>
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.2),
    paddingTop: hp(1),
    backgroundColor: 'rgba(9,9,10,0.92)',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceDeep,
    borderRadius: hp(2.5),
    padding: hp(0.8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  actionButton: {
    flex: 1,
    minHeight: hp(5.2),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(1.8),
    marginHorizontal: wp(0.6),
  },
  primaryAction: {
    backgroundColor: Colors.accent,
  },
  disabledAction: {
    opacity: 0.55,
  },
  actionText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.5),
    marginLeft: wp(1.1),
  },
  primaryActionText: {
    color: Colors.ink,
  },
});

export default CourseDetailActionBar;
