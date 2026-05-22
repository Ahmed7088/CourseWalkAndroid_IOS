import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import { Fonts } from '../utils';

export type CourseDetailStatChip = {
  label: string;
  value: string | number;
  icon: string;
};

type Props = {
  chips: CourseDetailStatChip[];
};

const CourseDetailStatChips = ({ chips }: Props) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
  >
    {chips.map(chip => (
      <View key={`${chip.label}-${chip.value}`} style={styles.chip}>
        <View style={styles.iconShell}>
          <Icon name={chip.icon} size={hp(1.7)} color={Colors.ink} />
        </View>
        <View style={styles.textBlock}>
          <Text numberOfLines={1} style={styles.value}>{chip.value}</Text>
          <Text numberOfLines={1} style={styles.label}>{chip.label}</Text>
        </View>
      </View>
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  row: {
    paddingVertical: hp(1),
    paddingRight: wp(4),
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: hp(1.8),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.9),
    marginRight: wp(2),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.07)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  iconShell: {
    width: hp(3.1),
    height: hp(3.1),
    borderRadius: hp(1.55),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary2,
    marginRight: wp(2),
  },
  textBlock: {
    maxWidth: wp(34),
  },
  value: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
  },
  label: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.2),
    marginTop: hp(0.15),
  },
});

export default CourseDetailStatChips;
