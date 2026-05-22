import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import { Fonts } from '../utils';

type Props = {
  hasFilters?: boolean;
  illustrationSource?: ImageSourcePropType;
  onClearFilters: () => void;
  onCreate: () => void;
  onImportPhoto: () => void;
  onTrySample: () => void;
};

const CourseEmptyState = ({
  hasFilters = false,
  illustrationSource,
  onClearFilters,
  onCreate,
  onImportPhoto,
  onTrySample,
}: Props) => {
  if (hasFilters) {
    return (
      <View style={styles.container}>
        {illustrationSource ? <Image source={illustrationSource} style={styles.image} resizeMode="cover" /> : null}
        <Text style={styles.title}>No matching courses.</Text>
        <Text style={styles.copy}>Clear the filters or switch segments to bring your course library back into view.</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={onClearFilters}>
          <Icon name="refresh-outline" size={hp(1.9)} color={Colors.ink} />
          <Text style={styles.primaryButtonText}>Clear filters</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {illustrationSource ? <Image source={illustrationSource} style={styles.image} resizeMode="cover" /> : null}
      <Text style={styles.title}>Create your first course.</Text>
      <Text style={styles.copy}>
        Start from a blank plan, import from a photo, or load a sample course to explore the dashboard.
      </Text>
      <TouchableOpacity style={styles.primaryButton} onPress={onCreate}>
        <Icon name="add-circle" size={hp(2)} color={Colors.ink} />
        <Text style={styles.primaryButtonText}>Create your first course</Text>
      </TouchableOpacity>
      <View style={styles.secondaryRow}>
        <TouchableOpacity style={styles.secondaryButton} onPress={onImportPhoto}>
          <Icon name="image-outline" size={hp(1.8)} color={Colors.neutral1} />
          <Text style={styles.secondaryButtonText}>Import from photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={onTrySample}>
          <Icon name="sparkles-outline" size={hp(1.8)} color={Colors.neutral1} />
          <Text style={styles.secondaryButtonText}>Try sample course</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginHorizontal: wp(5),
    marginTop: hp(2),
    marginBottom: hp(5),
    paddingHorizontal: wp(5),
    paddingVertical: hp(3),
    borderRadius: hp(2.4),
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.08)',
  },
  image: {
    width: '100%',
    height: hp(15),
    borderRadius: hp(1.8),
    marginBottom: hp(1.4),
  },
  title: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.35),
    textAlign: 'center',
  },
  copy: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.52),
    textAlign: 'center',
    lineHeight: hp(2.25),
    marginTop: hp(0.8),
    marginBottom: hp(1.8),
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderRadius: hp(1.8),
    paddingHorizontal: wp(4.2),
    paddingVertical: hp(1.1),
    minWidth: wp(58),
  },
  primaryButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
    marginLeft: wp(1),
  },
  secondaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: hp(1.1),
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.7),
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(3.1),
    paddingVertical: hp(0.95),
    marginHorizontal: wp(0.7),
    marginTop: hp(0.8),
  },
  secondaryButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(0.8),
  },
});

export default CourseEmptyState;
