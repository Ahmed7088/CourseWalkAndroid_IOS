import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import CourseMapPreview from '../../../components/CourseMapPreview';
import Header from '../../../components/Header';
import { Colors } from '../../../theme';
import {
  buildCourseMapObstacle,
  CourseMapLine,
  CourseMapObstacle,
  normalizeCourseMapObstacles,
  renumberCourseMapObstacles,
} from '../../../utils/courseMap';
import { fenceTypes, Fonts, lines, Screens } from '../../../utils';

const COURSE_COLORS = ['#F7B84B', '#61A5C2', '#7CC58A', '#E17760', '#A78BFA'];

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const strideOptions = ['N/A', '1', '2', '3', '4', '5', '6'];

function CourseMapBuilder({ navigation, route }: any): React.JSX.Element {
  const {
    obstacles = [],
    backgroundImage,
    course,
    courseDraft,
    returnScreen = Screens.AddCourse,
  } = route.params || {};

  const [draft, setDraft] = useState<CourseMapObstacle[]>(() =>
    normalizeCourseMapObstacles(obstacles),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDraggingObstacle, setIsDraggingObstacle] = useState(false);

  useEffect(() => {
    if (!selectedId && draft[0]?.id) {
      setSelectedId(draft[0].id);
    }
  }, [draft, selectedId]);

  const selectedObstacle = useMemo(
    () => draft.find(obstacle => obstacle.id === selectedId) || draft[0],
    [draft, selectedId],
  );

  const updateSelected = (patch: Partial<CourseMapObstacle>) => {
    if (!selectedObstacle?.id) return;
    setDraft(current =>
      current.map(obstacle =>
        obstacle.id === selectedObstacle.id ? { ...obstacle, ...patch } : obstacle,
      ),
    );
  };

  const handleMoveObstacle = (id: string, x: number, y: number) => {
    setDraft(current =>
      current.map(obstacle =>
        obstacle.id === id
          ? { ...obstacle, x: clamp(x, 5, 95), y: clamp(y, 8, 92) }
          : obstacle,
      ),
    );
  };

  const addObstacle = (fenceType: string) => {
    setDraft(current => {
      const next = renumberCourseMapObstacles([
        ...current,
        buildCourseMapObstacle(fenceType, current.length, current.length + 1),
      ]);
      setSelectedId(next[next.length - 1]?.id || null);
      return next;
    });
  };

  const duplicateSelected = () => {
    if (!selectedObstacle) return;
    setDraft(current => {
      const duplicate = {
        ...selectedObstacle,
        id: undefined,
        x: clamp((selectedObstacle.x || 50) + 7, 5, 95),
        y: clamp((selectedObstacle.y || 50) + 7, 8, 92),
      };
      const next = normalizeCourseMapObstacles([...current, duplicate]);
      setSelectedId(next[next.length - 1]?.id || null);
      return renumberCourseMapObstacles(next);
    });
  };

  const deleteSelected = () => {
    if (!selectedObstacle) return;
    setDraft(current => {
      const next = renumberCourseMapObstacles(
        current.filter(obstacle => obstacle.id !== selectedObstacle.id),
      );
      setSelectedId(next[0]?.id || null);
      return next;
    });
  };

  const autoArrange = () => {
    const arranged = normalizeCourseMapObstacles(
      draft.map(obstacle => ({
        ...obstacle,
        x: undefined,
        y: undefined,
      })),
    );
    setDraft(renumberCourseMapObstacles(arranged));
    setSelectedId(arranged[0]?.id || null);
  };

  const saveMap = () => {
    const finalObstacles = renumberCourseMapObstacles(normalizeCourseMapObstacles(draft));
    if (!finalObstacles.length) {
      Alert.alert('Course Map', 'Add at least one obstacle before saving the map.');
      return;
    }

    navigation.navigate({
      name: returnScreen,
      params: {
        mapObstacles: finalObstacles,
        mapUpdatedAt: Date.now(),
        course,
        courseDraft,
      },
      merge: true,
    });
  };

  const renderPill = (
    label: string,
    selected: boolean,
    onPress: () => void,
    key?: string,
  ) => (
    <TouchableOpacity
      key={key || label}
      style={[styles.pill, selected && styles.pillSelected]}
      onPress={onPress}
    >
      <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.screen}>
      <Header Title="Course Map Builder" navigation={navigation} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        scrollEnabled={!isDraggingObstacle}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.heroKicker}>Interactive course layout</Text>
          <Text style={styles.heroTitle}>Drag, connect, and tune each fence.</Text>
          <Text style={styles.heroCopy}>
            Build the visual ride path while preserving the existing course details.
          </Text>
        </View>

        <CourseMapPreview
          title="Builder Canvas"
          obstacles={draft}
          backgroundImage={backgroundImage}
          editable
          selectedId={selectedObstacle?.id || null}
          onSelectObstacle={setSelectedId}
          onMoveObstacle={handleMoveObstacle}
          onDragStateChange={setIsDraggingObstacle}
        />

        <View style={styles.toolbar}>
          <Text style={styles.sectionTitle}>Add Fence</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {fenceTypes.map(item =>
              renderPill(item.value, false, () => addObstacle(item.value), item.key),
            )}
          </ScrollView>
        </View>

        {selectedObstacle ? (
          <View style={styles.inspector}>
            <View style={styles.inspectorHeader}>
              <View>
                <Text style={styles.sectionTitle}>Selected Fence</Text>
                <Text style={styles.inspectorMeta}>
                  Obstacle {selectedObstacle.number} • {selectedObstacle.fenceType}
                </Text>
              </View>
              <View style={styles.iconRow}>
                <TouchableOpacity
                  style={styles.iconButton}
                  onPress={() =>
                    updateSelected({ rotation: (selectedObstacle.rotation || 0) + 15 })
                  }
                >
                  <Icon name="reload-outline" size={hp(2.2)} color={Colors.ink} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={duplicateSelected}>
                  <Icon name="copy-outline" size={hp(2.2)} color={Colors.ink} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconButton, styles.deleteButton]}
                  onPress={deleteSelected}
                >
                  <Icon name="trash-outline" size={hp(2.2)} color={Colors.neutral1} />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Fence Type</Text>
            <View style={styles.wrapRow}>
              {fenceTypes.map(item =>
                renderPill(
                  item.value,
                  selectedObstacle.fenceType === item.value,
                  () => updateSelected({ fenceType: item.value }),
                  `type-${item.key}`,
                ),
              )}
            </View>

            <Text style={styles.fieldLabel}>Line</Text>
            <View style={styles.wrapRow}>
              {lines.map(item =>
                renderPill(
                  item.value,
                  selectedObstacle.line === item.value,
                  () => updateSelected({ line: item.value as CourseMapLine }),
                  `line-${item.key}`,
                ),
              )}
            </View>

            <Text style={styles.fieldLabel}>Strides</Text>
            <View style={styles.wrapRow}>
              {strideOptions.map(value =>
                renderPill(
                  value,
                  selectedObstacle.strides === value,
                  () => updateSelected({ strides: value }),
                  `stride-${value}`,
                ),
              )}
            </View>

            <Text style={styles.fieldLabel}>Accent</Text>
            <View style={styles.colorRow}>
              {COURSE_COLORS.map(color => (
                <TouchableOpacity
                  key={color}
                  onPress={() => updateSelected({ color })}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: color },
                    selectedObstacle.color === color && styles.colorSwatchSelected,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.fieldLabel}>Rider Notes</Text>
            <TextInput
              value={selectedObstacle.riderNotes}
              onChangeText={text => updateSelected({ riderNotes: text })}
              placeholder="Add approach, turn, or balance notes..."
              placeholderTextColor={Colors.neutral3}
              multiline
              style={styles.notesInput}
            />
          </View>
        ) : (
          <View style={styles.emptyPanel}>
            <Text style={styles.emptyTitle}>Start with a fence.</Text>
            <Text style={styles.emptyCopy}>
              Choose one from the toolbar and drag it into position.
            </Text>
          </View>
        )}

        <View style={styles.footerActions}>
          <TouchableOpacity style={styles.secondaryButton} onPress={autoArrange}>
            <Icon name="grid-outline" size={hp(2.2)} color={Colors.ink} />
            <Text style={styles.secondaryButtonText}>Auto Arrange</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={saveMap}>
            <Text style={styles.saveButtonText}>Save Map</Text>
            <Icon name="checkmark" size={hp(2.4)} color={Colors.ink} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  content: {
    paddingBottom: hp(12),
  },
  hero: {
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(6),
    paddingBottom: hp(3),
    paddingTop: hp(1),
  },
  heroKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontSize: hp(1.45),
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontSize: hp(3.2),
    fontWeight: 'bold',
    marginTop: hp(0.7),
  },
  heroCopy: {
    color: Colors.neutral3,
    fontFamily: Fonts.regular,
    fontSize: hp(1.65),
    marginTop: hp(0.6),
    lineHeight: hp(2.3),
  },
  toolbar: {
    width: wp(88),
    alignSelf: 'center',
    marginTop: hp(1.5),
    backgroundColor: Colors.surface,
    borderRadius: hp(2.2),
    padding: wp(3),
  },
  chipRow: {
    paddingTop: hp(1),
    paddingRight: wp(4),
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
  },
  pill: {
    borderRadius: hp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.9),
    backgroundColor: Colors.surfaceMuted,
    marginRight: wp(2),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.08)',
  },
  pillSelected: {
    backgroundColor: Colors.secondary3,
    borderColor: Colors.secondary3,
  },
  pillText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.55),
  },
  pillTextSelected: {
    color: Colors.neutral1,
  },
  inspector: {
    width: wp(88),
    alignSelf: 'center',
    marginTop: hp(1.5),
    backgroundColor: Colors.surface,
    borderRadius: hp(2.4),
    padding: wp(3.5),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  inspectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inspectorMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    marginTop: hp(0.3),
  },
  iconRow: {
    flexDirection: 'row',
  },
  iconButton: {
    width: hp(4.2),
    height: hp(4.2),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(2.1),
    backgroundColor: Colors.accent,
    marginLeft: wp(1.5),
  },
  deleteButton: {
    backgroundColor: Colors.danger,
  },
  fieldLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginTop: hp(1.6),
    marginBottom: hp(0.8),
    textTransform: 'uppercase',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: hp(4.3),
    height: hp(4.3),
    borderRadius: hp(2.15),
    marginRight: wp(3),
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  colorSwatchSelected: {
    borderColor: Colors.secondary3,
  },
  notesInput: {
    minHeight: hp(9),
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: hp(1.7),
    textAlignVertical: 'top',
  },
  emptyPanel: {
    width: wp(88),
    alignSelf: 'center',
    marginTop: hp(1.5),
    borderRadius: hp(2),
    padding: wp(5),
    backgroundColor: Colors.surface,
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.1),
  },
  emptyCopy: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.6),
    marginTop: hp(0.5),
  },
  footerActions: {
    width: wp(88),
    alignSelf: 'center',
    flexDirection: 'row',
    marginTop: hp(2),
  },
  secondaryButton: {
    flex: 1,
    height: hp(6),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    marginRight: wp(2),
  },
  secondaryButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
    marginLeft: wp(1.4),
  },
  saveButton: {
    flex: 1,
    height: hp(6),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: Colors.accent,
    marginLeft: wp(2),
  },
  saveButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.8),
    marginRight: wp(1.2),
  },
});

export default CourseMapBuilder;
