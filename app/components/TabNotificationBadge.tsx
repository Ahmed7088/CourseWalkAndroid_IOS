import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';

import { Colors } from '../theme';
import { Fonts } from '../utils';

type Props = {
  count?: number;
};

const TabNotificationBadge = ({ count = 0 }: Props) => {
  if (count <= 0) return null;

  return (
    <View style={styles.badge} testID="tab-notification-badge">
      <Text style={styles.text}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -hp(0.6),
    right: -wp(2.1),
    minWidth: hp(2.2),
    height: hp(2.2),
    borderRadius: hp(1.1),
    paddingHorizontal: wp(1),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderWidth: 1.5,
    borderColor: Colors.secondary3,
  },
  text: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.05),
  },
});

export default TabNotificationBadge;
