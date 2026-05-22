import React, { useEffect, useMemo, useState } from 'react';
import {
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
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import {
  COURSE_DIFFICULTY_LEVELS,
  Fonts,
  normalizeCourseOrganizationMetadata,
  normalizeTags,
  toggleFilterValue,
  type CourseDifficulty,
  type CourseOrganizationMetadata,
} from '../utils';
import CustomBottomComponent, { type CustomBottomSheetRef } from './CustomBottomComponent';

type Props = {
  bottomSheetRef: React.RefObject<CustomBottomSheetRef | null>;
  courseName?: string;
  metadata: CourseOrganizationMetadata;
  recentTags?: string[];
  onSave: (metadata: CourseOrganizationMetadata) => void | Promise<void>;
};

const CourseOrganizationSheet = ({
  bottomSheetRef,
  courseName,
  metadata,
  recentTags = [],
  onSave,
}: Props) => {
  const normalizedMetadata = useMemo(
    () => normalizeCourseOrganizationMetadata(metadata),
    [metadata],
  );
  const [favorite, setFavorite] = useState(normalizedMetadata.favorite);
  const [difficulty, setDifficulty] = useState<CourseDifficulty | undefined>(
    normalizedMetadata.difficulty,
  );
  const [tags, setTags] = useState<string[]>(normalizedMetadata.tags);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    setFavorite(normalizedMetadata.favorite);
    setDifficulty(normalizedMetadata.difficulty);
    setTags(normalizedMetadata.tags);
    setTagInput('');
  }, [normalizedMetadata]);

  const suggestedTags = useMemo(
    () => normalizeTags([...recentTags, ...tags]).slice(0, 12),
    [recentTags, tags],
  );

  const addTag = () => {
    const next = normalizeTags([...tags, tagInput]);
    setTags(next);
    setTagInput('');
  };

  const toggleTag = (tag: string) => {
    setTags(current => toggleFilterValue(current, tag));
  };

  const handleSave = async () => {
    await onSave({
      favorite,
      difficulty,
      tags: normalizeTags(tags),
      updatedAt: new Date().toISOString(),
    });
    bottomSheetRef.current?.close();
  };

  return (
    <CustomBottomComponent
      ref={bottomSheetRef}
      heightRatio={0.72}
      backgroundColor={Colors.secondary3}
      backdropColor={Colors.overlay}
      cornerRadiusDp={hp(2.8)}
      bottomOffsetDp={hp(9.4)}
    >
      <ScrollView
        testID="course-organization-sheet"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Icon name="pricetags" size={hp(2.5)} color={Colors.ink} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>Organize Course</Text>
            <Text numberOfLines={1} style={styles.title}>
              {courseName || 'Course'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          testID="organization-favorite-toggle"
          activeOpacity={0.86}
          style={[styles.favoriteButton, favorite && styles.favoriteButtonActive]}
          onPress={() => setFavorite(current => !current)}
        >
          <Icon
            name={favorite ? 'star' : 'star-outline'}
            size={hp(2.3)}
            color={favorite ? Colors.ink : Colors.neutral1}
          />
          <Text style={[styles.favoriteText, favorite && styles.favoriteTextActive]}>
            {favorite ? 'Favorite course' : 'Mark as favorite'}
          </Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Difficulty</Text>
            {difficulty ? (
              <TouchableOpacity onPress={() => setDifficulty(undefined)}>
                <Text style={styles.clearText}>Clear</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.chipRow}>
            {COURSE_DIFFICULTY_LEVELS.map(level => {
              const selected = difficulty === level;
              return (
                <TouchableOpacity
                  key={level}
                  testID={`organization-difficulty-${level}`}
                  activeOpacity={0.86}
                  style={[styles.choiceChip, selected && styles.choiceChipActive]}
                  onPress={() => setDifficulty(current => (current === level ? undefined : level))}
                >
                  <Text style={[styles.choiceText, selected && styles.choiceTextActive]}>
                    Level {level}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tags</Text>
          <View style={styles.tagInputRow}>
            <TextInput
              testID="organization-tag-input"
              value={tagInput}
              onChangeText={setTagInput}
              onSubmitEditing={addTag}
              placeholder="Add tag"
              placeholderTextColor={Colors.neutral3}
              returnKeyType="done"
              style={styles.tagInput}
            />
            <TouchableOpacity style={styles.addTagButton} onPress={addTag}>
              <Icon name="add" size={hp(2.2)} color={Colors.ink} />
            </TouchableOpacity>
          </View>

          {tags.length > 0 ? (
            <View style={styles.chipRow}>
              {tags.map(tag => (
                <TouchableOpacity
                  key={tag}
                  testID={`organization-tag-${tag.toLowerCase()}`}
                  activeOpacity={0.86}
                  style={styles.tagChip}
                  onPress={() => toggleTag(tag)}
                >
                  <Text style={styles.tagText}>#{tag}</Text>
                  <Icon name="close" size={hp(1.5)} color={Colors.ink} />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No tags yet.</Text>
          )}

          {suggestedTags.length > 0 ? (
            <>
              <Text style={styles.suggestionTitle}>Recent tags</Text>
              <View style={styles.chipRow}>
                {suggestedTags.map(tag => {
                  const selected = tags.some(item => item.toLowerCase() === tag.toLowerCase());
                  return (
                    <TouchableOpacity
                      key={tag}
                      activeOpacity={0.86}
                      style={[styles.suggestionChip, selected && styles.suggestionChipActive]}
                      onPress={() => toggleTag(tag)}
                    >
                      <Text style={[styles.suggestionText, selected && styles.suggestionTextActive]}>
                        #{tag}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}
        </View>

        <TouchableOpacity
          testID="organization-save"
          activeOpacity={0.9}
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Save Organization</Text>
        </TouchableOpacity>
      </ScrollView>
    </CustomBottomComponent>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: wp(5),
    paddingBottom: hp(4),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.8),
    marginBottom: hp(2),
  },
  headerIcon: {
    width: hp(5),
    height: hp(5),
    borderRadius: hp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  headerText: {
    flex: 1,
    marginLeft: wp(3),
  },
  eyebrow: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.4),
    marginTop: hp(0.25),
  },
  favoriteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(2),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(3.4),
    paddingVertical: hp(1.3),
    marginBottom: hp(1.8),
  },
  favoriteButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  favoriteText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
    marginLeft: wp(2),
  },
  favoriteTextActive: {
    color: Colors.ink,
  },
  section: {
    marginBottom: hp(2),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.9),
    marginBottom: hp(1),
  },
  clearText: {
    color: Colors.accent,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    marginBottom: hp(1),
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  choiceChip: {
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    marginRight: wp(1.5),
    marginBottom: hp(1),
  },
  choiceChipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  choiceText: {
    color: Colors.neutral1,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
  },
  choiceTextActive: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  tagInput: {
    flex: 1,
    minHeight: hp(5.3),
    borderRadius: hp(1.7),
    backgroundColor: Colors.surfaceDeep,
    color: Colors.neutral1,
    paddingHorizontal: wp(3),
    fontFamily: Fonts.regular,
    fontSize: hp(1.55),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  addTagButton: {
    width: hp(5.2),
    height: hp(5.2),
    borderRadius: hp(1.7),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginLeft: wp(2),
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2.6),
    paddingVertical: hp(0.7),
    marginRight: wp(1.3),
    marginBottom: hp(1),
  },
  tagText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
    marginRight: wp(1),
  },
  emptyText: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    marginBottom: hp(1),
  },
  suggestionTitle: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginTop: hp(0.8),
    marginBottom: hp(0.8),
  },
  suggestionChip: {
    borderRadius: hp(1.5),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.65),
    marginRight: wp(1.2),
    marginBottom: hp(0.8),
  },
  suggestionChipActive: {
    backgroundColor: Colors.secondary2,
    borderColor: Colors.secondary2,
  },
  suggestionText: {
    color: Colors.neutral1,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
  },
  suggestionTextActive: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  saveButton: {
    height: hp(5.8),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginTop: hp(0.4),
  },
  saveButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
  },
});

export default CourseOrganizationSheet;
