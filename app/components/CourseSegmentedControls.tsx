import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';

import { Colors } from '../theme';
import { Fonts } from '../utils';

export type CourseSegment<T extends string> = {
  key: T;
  label: string;
  count?: number;
};

type Props<T extends string> = {
  segments: CourseSegment<T>[];
  selected: T;
  onChange: (key: T) => void;
};

const CourseSegmentedControls = <T extends string>({
  segments,
  selected,
  onChange,
}: Props<T>) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.row}
  >
    {segments.map(segment => {
      const isSelected = selected === segment.key;
      return (
        <TouchableOpacity
          key={segment.key}
          testID={`course-segment-${segment.key}`}
          activeOpacity={0.86}
          style={[styles.segment, isSelected && styles.segmentSelected]}
          onPress={() => onChange(segment.key)}
        >
          <Text style={[styles.segmentText, isSelected && styles.segmentTextSelected]}>
            {segment.label}
          </Text>
          {typeof segment.count === 'number' ? (
            <Text style={[styles.segmentCount, isSelected && styles.segmentCountSelected]}>
              {segment.count}
            </Text>
          ) : null}
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: wp(5),
    paddingTop: hp(1.2),
    paddingBottom: hp(0.7),
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(2),
    paddingHorizontal: wp(3.2),
    paddingVertical: hp(0.85),
    marginRight: wp(2),
    backgroundColor: Colors.secondary3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  segmentSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  segmentText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.42),
  },
  segmentTextSelected: {
    color: Colors.ink,
  },
  segmentCount: {
    color: Colors.neutral3,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(1.4),
  },
  segmentCountSelected: {
    color: Colors.ink,
  },
});

export default CourseSegmentedControls;
