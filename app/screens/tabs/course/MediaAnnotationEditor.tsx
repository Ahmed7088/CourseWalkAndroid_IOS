import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ImageBackground,
  LayoutChangeEvent,
  PanResponder,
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
import Video from 'react-native-video';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  CustomBottomComponent,
  Header,
  Loader,
  MediaAnnotationOverlay,
} from '../../../components';
import type { CustomBottomSheetRef } from '../../../components/CustomBottomComponent';
import { Colors } from '../../../theme';
import {
  addNotificationEvent,
  createMediaAnnotationNotificationEvent,
  Fonts,
  createMediaAnnotationTarget,
  formatMediaAnnotationTimestamp,
  getMediaAnnotationLayer,
  loadMediaAnnotationStore,
  resolveMediaAnnotationMediaUri,
  saveMediaAnnotationLayer,
  saveMediaAnnotationStore,
  type MediaAnnotationLayer,
  type MediaAnnotationMark,
  type MediaAnnotationTool,
} from '../../../utils';

const ANNOTATION_COLORS = ['#F7B84B', '#61A5C2', '#7CC58A', '#E17760', '#FFFFFF'];

type CanvasSize = {
  width: number;
  height: number;
};

type ActiveGesture =
  | {
      mode: 'draw';
      tool: 'arrow' | 'circle';
      startX: number;
      startY: number;
      markId: string;
    }
  | {
      mode: 'move';
      markId: string;
      startX: number;
      startY: number;
      original: MediaAnnotationMark;
    };

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, value));

const toPoint = (locationX: number, locationY: number, size: CanvasSize) => ({
  x: size.width ? clamp((locationX / size.width) * 100) : 0,
  y: size.height ? clamp((locationY / size.height) * 100) : 0,
});

const createMarkId = () =>
  `mark_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const createDraftMark = (
  tool: MediaAnnotationTool,
  x: number,
  y: number,
  color: string,
  label?: string,
  text?: string,
): MediaAnnotationMark => {
  const now = new Date().toISOString();
  const base: MediaAnnotationMark = {
    id: createMarkId(),
    tool,
    x,
    y,
    color,
    label,
    text,
    createdAt: now,
    updatedAt: now,
  };

  if (tool === 'arrow') {
    return { ...base, endX: clamp(x + 14), endY: y };
  }

  if (tool === 'circle') {
    return { ...base, width: 18, height: 18 };
  }

  return base;
};

const getMarkCenter = (mark: MediaAnnotationMark) => ({
  x: mark.tool === 'note' ? mark.x + 4 : mark.x,
  y: mark.tool === 'note' ? mark.y + 3 : mark.y,
});

const findMarkAtPoint = (marks: MediaAnnotationMark[], x: number, y: number) =>
  [...marks].reverse().find(mark => {
    const center = getMarkCenter(mark);
    const radius = mark.tool === 'circle'
      ? Math.max((mark.width || 18) / 2, (mark.height || 18) / 2, 6)
      : mark.tool === 'note'
        ? 10
        : 6;

    return Math.abs(center.x - x) <= radius && Math.abs(center.y - y) <= radius;
  });

const moveMark = (mark: MediaAnnotationMark, dx: number, dy: number): MediaAnnotationMark => ({
  ...mark,
  x: clamp(mark.x + dx),
  y: clamp(mark.y + dy),
  endX: mark.endX === undefined ? undefined : clamp(mark.endX + dx),
  endY: mark.endY === undefined ? undefined : clamp(mark.endY + dy),
  updatedAt: new Date().toISOString(),
});

function MediaAnnotationEditor({ navigation, route }: any): React.JSX.Element {
  const {
    course,
    mediaUri = course?.courseImage || '',
    mediaType = 'image',
    videoTimestampSeconds = 0,
  } = route.params || {};
  const resolvedUri = resolveMediaAnnotationMediaUri(mediaUri);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [store, setStore] = useState({});
  const [existingLayer, setExistingLayer] = useState<MediaAnnotationLayer | undefined>();
  const [marks, setMarks] = useState<MediaAnnotationMark[]>([]);
  const [selectedTool, setSelectedTool] = useState<MediaAnnotationTool>('arrow');
  const [selectedColor, setSelectedColor] = useState(ANNOTATION_COLORS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 0, height: 0 });
  const [timestampDraft, setTimestampDraft] = useState(String(videoTimestampSeconds || 0));
  const [pendingNotePoint, setPendingNotePoint] = useState<{ x: number; y: number } | null>(null);
  const [noteText, setNoteText] = useState('');
  const activeGestureRef = useRef<ActiveGesture | null>(null);
  const noteSheetRef = useRef<CustomBottomSheetRef | null>(null);
  const videoRef = useRef<any>(null);
  const isVideo = mediaType === 'video';
  const parsedTimestamp = useMemo(() => {
    const next = Number(timestampDraft);
    return Number.isFinite(next) && next >= 0 ? Number(next.toFixed(1)) : 0;
  }, [timestampDraft]);

  const target = useMemo(
    () =>
      createMediaAnnotationTarget({
        course,
        mediaUri: resolvedUri,
        mediaType: isVideo ? 'video' : 'image',
        videoTimestampSeconds: parsedTimestamp,
      }),
    [course, isVideo, parsedTimestamp, resolvedUri],
  );

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      setLoading(true);
      const nextStore = await loadMediaAnnotationStore();
      if (!isActive) return;
      const layer = getMediaAnnotationLayer(course, target, nextStore);
      setStore(nextStore);
      setExistingLayer(layer);
      setMarks(layer?.marks || []);
      setSelectedId(null);
      setLoading(false);
    };

    load();

    return () => {
      isActive = false;
    };
  }, [course, target]);

  useEffect(() => {
    if (isVideo && videoRef.current?.seek) {
      videoRef.current.seek(parsedTimestamp);
    }
  }, [isVideo, parsedTimestamp]);

  const onCanvasLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setCanvasSize({ width, height });
  };

  const nextNumberLabel = () =>
    String(marks.filter(mark => mark.tool === 'number').length + 1);

  const updateMark = (markId: string, updater: (mark: MediaAnnotationMark) => MediaAnnotationMark) => {
    setMarks(current => current.map(mark => (mark.id === markId ? updater(mark) : mark)));
  };

  const addTapMark = (tool: 'number' | 'note', x: number, y: number) => {
    if (tool === 'note') {
      setPendingNotePoint({ x, y });
      setNoteText('');
      noteSheetRef.current?.open();
      return;
    }

    const next = createDraftMark(tool, x, y, selectedColor, nextNumberLabel());
    setMarks(current => [...current, next]);
    setSelectedId(next.id);
  };

  const canvasPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: event => {
          const point = toPoint(
            event.nativeEvent.locationX,
            event.nativeEvent.locationY,
            canvasSize,
          );
          const hitMark = findMarkAtPoint(marks, point.x, point.y);

          if (hitMark) {
            setSelectedId(hitMark.id);
            activeGestureRef.current = {
              mode: 'move',
              markId: hitMark.id,
              startX: point.x,
              startY: point.y,
              original: hitMark,
            };
            return;
          }

          if (selectedTool === 'number' || selectedTool === 'note') {
            setSelectedId(null);
            activeGestureRef.current = null;
            addTapMark(selectedTool, point.x, point.y);
            return;
          }

          const next = createDraftMark(selectedTool, point.x, point.y, selectedColor);
          setMarks(current => [...current, next]);
          setSelectedId(next.id);
          activeGestureRef.current = {
            mode: 'draw',
            tool: selectedTool,
            startX: point.x,
            startY: point.y,
            markId: next.id,
          };
        },
        onPanResponderMove: event => {
          const active = activeGestureRef.current;
          if (!active) return;

          const point = toPoint(
            event.nativeEvent.locationX,
            event.nativeEvent.locationY,
            canvasSize,
          );

          if (active.mode === 'move') {
            const dx = point.x - active.startX;
            const dy = point.y - active.startY;
            updateMark(active.markId, () => moveMark(active.original, dx, dy));
            return;
          }

          updateMark(active.markId, mark => {
            if (active.tool === 'arrow') {
              return {
                ...mark,
                endX: point.x,
                endY: point.y,
                updatedAt: new Date().toISOString(),
              };
            }

            const width = Math.max(Math.abs(point.x - active.startX), 4);
            const height = Math.max(Math.abs(point.y - active.startY), 4);
            return {
              ...mark,
              x: clamp(active.startX + (point.x - active.startX) / 2),
              y: clamp(active.startY + (point.y - active.startY) / 2),
              width,
              height,
              updatedAt: new Date().toISOString(),
            };
          });
        },
        onPanResponderRelease: () => {
          activeGestureRef.current = null;
        },
        onPanResponderTerminate: () => {
          activeGestureRef.current = null;
        },
      }),
    [canvasSize, marks, selectedColor, selectedTool],
  );

  const selectedMark = marks.find(mark => mark.id === selectedId);

  const handleSaveNote = () => {
    const text = noteText.trim();
    if (!text) {
      Alert.alert('Add a note before saving.');
      return;
    }

    if (selectedMark?.tool === 'note' && !pendingNotePoint) {
      updateMark(selectedMark.id, mark => ({
        ...mark,
        text,
        color: selectedColor,
        updatedAt: new Date().toISOString(),
      }));
      noteSheetRef.current?.close();
      return;
    }

    if (!pendingNotePoint) return;
    const next = createDraftMark(
      'note',
      pendingNotePoint.x,
      pendingNotePoint.y,
      selectedColor,
      undefined,
      text,
    );
    setMarks(current => [...current, next]);
    setSelectedId(next.id);
    setPendingNotePoint(null);
    noteSheetRef.current?.close();
  };

  const openSelectedNote = () => {
    if (selectedMark?.tool !== 'note') return;
    setPendingNotePoint(null);
    setNoteText(selectedMark.text || '');
    noteSheetRef.current?.open();
  };

  const undoLast = () => {
    setMarks(current => current.slice(0, -1));
    setSelectedId(null);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setMarks(current => current.filter(mark => mark.id !== selectedId));
    setSelectedId(null);
  };

  const clearAll = () => {
    Alert.alert('Clear annotations?', 'This removes all marks for this media layer.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          setMarks([]);
          setSelectedId(null);
        },
      },
    ]);
  };

  const saveLayer = async () => {
    if (!course || !resolvedUri) {
      Alert.alert('Course media is required before saving annotations.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const layer: MediaAnnotationLayer = {
        id: existingLayer?.id || `layer_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        target,
        marks,
        createdAt: existingLayer?.createdAt || now,
        updatedAt: now,
      };
      const nextStore = saveMediaAnnotationLayer(course, layer, store);
      await saveMediaAnnotationStore(nextStore);
      setStore(nextStore);
      setExistingLayer(layer);
      if (marks.length > 0) {
        await addNotificationEvent(
          createMediaAnnotationNotificationEvent({
            courseId: course?._id,
            courseName: course?.name,
            annotationCount: marks.length,
            mediaType: isVideo ? 'video' : 'image',
            videoTimestampSeconds: isVideo ? parsedTimestamp : undefined,
            createdAt: now,
          }),
        );
      }
      navigation.goBack();
    } catch {
      Alert.alert('Failed to save annotations. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderToolButton = (tool: MediaAnnotationTool, icon: string, label: string) => {
    const selected = selectedTool === tool;
    return (
      <TouchableOpacity
        key={tool}
        testID={`annotation-tool-${tool}`}
        activeOpacity={0.86}
        style={[styles.toolButton, selected && styles.toolButtonSelected]}
        onPress={() => setSelectedTool(tool)}
      >
        <Icon name={icon} size={hp(1.9)} color={selected ? Colors.ink : Colors.neutral1} />
        <Text style={[styles.toolButtonText, selected && styles.toolButtonTextSelected]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <Header Title="Media Annotation" navigation={navigation} />
      <Loader loading={loading || saving} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.heroKicker}>Draw on media</Text>
          <Text style={styles.heroTitle}>
            {isVideo
              ? `Video still at ${formatMediaAnnotationTimestamp(parsedTimestamp)}`
              : 'Course image annotations'}
          </Text>
          <Text style={styles.heroCopy}>
            Add arrows, circles, numbers, and quick notes without changing the original file.
          </Text>
          {isVideo && (
            <View style={styles.timestampEditor}>
              <Text style={styles.timestampLabel}>Timestamp seconds</Text>
              <TextInput
                testID="annotation-video-timestamp"
                value={timestampDraft}
                onChangeText={setTimestampDraft}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={Colors.neutral3}
                style={styles.timestampInput}
              />
            </View>
          )}
        </View>

        <View
          testID="media-annotation-canvas"
          onLayout={onCanvasLayout}
          {...canvasPanResponder.panHandlers}
          style={styles.canvas}
        >
          {isVideo ? (
            <Video
              ref={videoRef}
              source={{ uri: resolvedUri }}
              style={styles.media}
              paused
              controls
              resizeMode="cover"
              onLoad={() => videoRef.current?.seek?.(parsedTimestamp)}
            />
          ) : (
            <ImageBackground
              source={{ uri: resolvedUri }}
              resizeMode="cover"
              style={styles.media}
              imageStyle={styles.mediaImage}
            />
          )}
          <View style={styles.canvasScrim} />
          <MediaAnnotationOverlay marks={marks} selectedId={selectedId} />
        </View>

        <View style={styles.toolbar}>
          <Text style={styles.sectionTitle}>Tools</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.toolRow}
          >
            {renderToolButton('arrow', 'arrow-up-outline', 'Arrow')}
            {renderToolButton('circle', 'ellipse-outline', 'Circle')}
            {renderToolButton('number', 'radio-button-on-outline', 'Number')}
            {renderToolButton('note', 'document-text-outline', 'Note')}
          </ScrollView>

          <Text style={styles.fieldLabel}>Color</Text>
          <View style={styles.colorRow}>
            {ANNOTATION_COLORS.map(color => (
              <TouchableOpacity
                key={color}
                testID={`annotation-color-${color}`}
                activeOpacity={0.86}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: color },
                  selectedColor === color && styles.colorSwatchSelected,
                ]}
                onPress={() => setSelectedColor(color)}
              />
            ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.secondaryButton}
              onPress={undoLast}
              disabled={!marks.length}
            >
              <Icon name="arrow-undo-outline" size={hp(1.9)} color={Colors.ink} />
              <Text style={styles.secondaryButtonText}>Undo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.86}
              style={styles.secondaryButton}
              onPress={deleteSelected}
              disabled={!selectedId}
            >
              <Icon name="trash-outline" size={hp(1.9)} color={Colors.ink} />
              <Text style={styles.secondaryButtonText}>Delete</Text>
            </TouchableOpacity>
            {selectedMark?.tool === 'note' && (
              <TouchableOpacity
                activeOpacity={0.86}
                style={styles.secondaryButton}
                onPress={openSelectedNote}
              >
                <Icon name="create-outline" size={hp(1.9)} color={Colors.ink} />
                <Text style={styles.secondaryButtonText}>Edit Note</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.footerActions}>
          <TouchableOpacity style={styles.clearButton} onPress={clearAll}>
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="annotation-save"
            style={styles.saveButton}
            onPress={saveLayer}
          >
            <Text style={styles.saveButtonText}>Save</Text>
            <Icon name="checkmark" size={hp(2.3)} color={Colors.ink} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <CustomBottomComponent
        ref={noteSheetRef}
        heightRatio={0.38}
        backgroundColor={Colors.secondary3}
        backdropColor={Colors.overlay}
        cornerRadiusDp={hp(2.8)}
        bottomOffsetDp={hp(9.4)}
      >
        <View style={styles.noteSheet}>
          <Text style={styles.noteSheetKicker}>Annotation Note</Text>
          <TextInput
            testID="annotation-note-input"
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Add a short note..."
            placeholderTextColor={Colors.neutral3}
            multiline
            style={styles.noteInput}
          />
          <TouchableOpacity
            testID="annotation-note-save"
            style={styles.noteSaveButton}
            onPress={handleSaveNote}
          >
            <Text style={styles.noteSaveButtonText}>Save Note</Text>
          </TouchableOpacity>
        </View>
      </CustomBottomComponent>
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
    paddingBottom: hp(2.2),
    paddingTop: hp(1),
  },
  heroKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3),
    marginTop: hp(0.5),
  },
  heroCopy: {
    color: Colors.neutral3,
    fontFamily: Fonts.regular,
    fontSize: hp(1.55),
    lineHeight: hp(2.2),
    marginTop: hp(0.6),
  },
  timestampEditor: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(1.4),
  },
  timestampLabel: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
    marginRight: wp(2),
  },
  timestampInput: {
    width: wp(22),
    borderRadius: hp(1.4),
    backgroundColor: Colors.surfaceDeep,
    color: Colors.neutral1,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.7),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  canvas: {
    width: wp(92),
    height: hp(48),
    alignSelf: 'center',
    marginTop: hp(1.8),
    borderRadius: hp(2.4),
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  media: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  mediaImage: {
    opacity: 0.98,
  },
  canvasScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  toolbar: {
    width: wp(92),
    alignSelf: 'center',
    marginTop: hp(1.6),
    borderRadius: hp(2.2),
    backgroundColor: Colors.surface,
    padding: wp(3.4),
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
  },
  toolRow: {
    paddingTop: hp(1),
    paddingRight: wp(4),
  },
  toolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.7),
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.85),
    marginRight: wp(2),
  },
  toolButtonSelected: {
    backgroundColor: Colors.accent,
  },
  toolButtonText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginLeft: wp(0.8),
  },
  toolButtonTextSelected: {
    color: Colors.ink,
  },
  fieldLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
    marginTop: hp(1.4),
    marginBottom: hp(0.8),
    textTransform: 'uppercase',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: hp(4.1),
    height: hp(4.1),
    borderRadius: hp(2.05),
    marginRight: wp(2.4),
    borderWidth: 2,
    borderColor: Colors.surfaceMuted,
  },
  colorSwatchSelected: {
    borderColor: Colors.secondary3,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.5),
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.75),
    marginRight: wp(1.4),
    marginBottom: hp(0.8),
  },
  secondaryButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginLeft: wp(0.7),
  },
  footerActions: {
    width: wp(92),
    alignSelf: 'center',
    flexDirection: 'row',
    marginTop: hp(2),
  },
  clearButton: {
    flex: 1,
    height: hp(5.8),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(2),
    backgroundColor: Colors.surface,
    marginRight: wp(2),
  },
  clearButtonText: {
    color: Colors.danger,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
  },
  saveButton: {
    flex: 1,
    height: hp(5.8),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: hp(2),
    backgroundColor: Colors.accent,
  },
  saveButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
    marginRight: wp(1),
  },
  noteSheet: {
    paddingHorizontal: wp(5),
    paddingTop: hp(1),
  },
  noteSheetKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.5),
    textTransform: 'uppercase',
    marginBottom: hp(1),
  },
  noteInput: {
    minHeight: hp(12),
    borderRadius: hp(1.7),
    backgroundColor: Colors.surfaceDeep,
    color: Colors.neutral1,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    fontFamily: Fonts.regular,
    textAlignVertical: 'top',
  },
  noteSaveButton: {
    marginTop: hp(1.2),
    height: hp(5.4),
    borderRadius: hp(1.8),
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteSaveButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
  },
});

export default MediaAnnotationEditor;
