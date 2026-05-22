import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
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
  CourseMapObstacle,
  normalizeCourseMapObstacles,
  resolveCourseMapBackgroundUri,
} from '../utils/courseMap';
import { Fonts } from '../utils';

type CourseMapPreviewProps = {
  obstacles?: CourseMapObstacle[];
  backgroundImage?: string;
  compact?: boolean;
  editable?: boolean;
  selectedId?: string | null;
  title?: string;
  onPress?: () => void;
  onSelectObstacle?: (id: string) => void;
  onMoveObstacle?: (id: string, x: number, y: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
};

type MapSize = {
  width: number;
  height: number;
};

type ActiveDrag = {
  id: string;
  x: number;
  y: number;
  mapScreenX: number;
  mapScreenY: number;
  grabOffsetX: number;
  grabOffsetY: number;
};

const GRID_LINES = [20, 40, 60, 80];

const getPoint = (obstacle: CourseMapObstacle, size: MapSize) => ({
  x: ((obstacle.x || 0) / 100) * size.width,
  y: ((obstacle.y || 0) / 100) * size.height,
});

const Connector = ({
  from,
  to,
  size,
}: {
  from: CourseMapObstacle;
  to: CourseMapObstacle;
  size: MapSize;
}) => {
  const start = getPoint(from, size);
  const end = getPoint(to, size);
  const midX = start.x + (end.x - start.x) / 2;
  const firstWidth = Math.abs(midX - start.x);
  const secondWidth = Math.abs(end.x - midX);
  const verticalHeight = Math.abs(end.y - start.y);

  if (firstWidth < 1 && secondWidth < 1 && verticalHeight < 1) {
    return null;
  }

  return (
    <>
      {firstWidth > 1 && (
        <View
          pointerEvents="none"
          style={[
            styles.connector,
            {
              left: Math.min(start.x, midX),
              top: start.y - 1.5,
              width: firstWidth,
            },
          ]}
        />
      )}
      {verticalHeight > 1 && (
        <View
          pointerEvents="none"
          style={[
            styles.connectorVertical,
            {
              left: midX - 1.5,
              top: Math.min(start.y, end.y),
              height: verticalHeight,
            },
          ]}
        />
      )}
      {secondWidth > 1 && (
        <View
          pointerEvents="none"
          style={[
            styles.connector,
            {
              left: Math.min(midX, end.x),
              top: end.y - 1.5,
              width: secondWidth,
            },
          ]}
        />
      )}
    </>
  );
};

const MapObstacleNode = ({
  obstacle,
  size,
  compact,
  editable,
  selected,
  onSelect,
}: {
  obstacle: CourseMapObstacle;
  size: MapSize;
  compact?: boolean;
  editable?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
}) => {
  const id = obstacle.id || '';
  const nodeSize = compact ? wp(9) : wp(12);
  const left = ((obstacle.x || 0) / 100) * size.width;
  const top = ((obstacle.y || 0) / 100) * size.height;

  return (
    <View
      pointerEvents={editable ? 'none' : 'auto'}
      style={[
        styles.obstacleNode,
        selected && styles.obstacleNodeSelected,
        {
          width: nodeSize,
          height: nodeSize,
          left,
          top,
          marginLeft: -nodeSize / 2,
          marginTop: -nodeSize / 2,
          transform: [
            { rotate: `${obstacle.rotation || 0}deg` },
            { scale: obstacle.scale || 1 },
          ],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onSelect?.(id)}
        style={styles.obstacleTouchable}
      >
        <View style={[styles.obstaclePlate, { borderColor: obstacle.color }]}>
          <View style={[styles.rail, { backgroundColor: obstacle.color }]} />
          <Text style={styles.obstacleNumber}>{obstacle.number}</Text>
          <View style={[styles.rail, { backgroundColor: obstacle.color }]} />
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default function CourseMapPreview({
  obstacles = [],
  backgroundImage,
  compact,
  editable,
  selectedId,
  title = 'Course Map',
  onPress,
  onSelectObstacle,
  onMoveObstacle,
  onDragStateChange,
}: CourseMapPreviewProps): React.JSX.Element | null {
  const [size, setSize] = useState<MapSize>({ width: 0, height: 0 });
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const mappedObstacles = useMemo(
    () => normalizeCourseMapObstacles(obstacles),
    [obstacles],
  );
  const imageUri = resolveCourseMapBackgroundUri(backgroundImage);
  const nodeSize = compact ? wp(9) : wp(12);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const getObstacleAtPoint = useCallback((locationX: number, locationY: number) => {
    if (!size.width || !size.height) return undefined;

    const hitRadius = Math.max(nodeSize / 2 + wp(3), hp(3.5));
    return [...mappedObstacles].reverse().find(obstacle => {
      const point = getPoint(obstacle, size);
      return (
        Math.abs(locationX - point.x) <= hitRadius &&
        Math.abs(locationY - point.y) <= hitRadius
      );
    });
  }, [mappedObstacles, nodeSize, size]);

  const finishDrag = useCallback(() => {
    if (activeDragRef.current) {
      activeDragRef.current = null;
      onDragStateChange?.(false);
    }
  }, [onDragStateChange]);

  const canvasPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => Boolean(editable && onMoveObstacle),
        onStartShouldSetPanResponderCapture: () => Boolean(editable && onMoveObstacle),
        onMoveShouldSetPanResponder: (event, gesture) =>
          Boolean(
            editable &&
            onMoveObstacle &&
            (Math.abs(gesture.dx) > 1 || Math.abs(gesture.dy) > 1),
          ),
        onMoveShouldSetPanResponderCapture: (event, gesture) =>
          Boolean(
            editable &&
            onMoveObstacle &&
            (Math.abs(gesture.dx) > 1 || Math.abs(gesture.dy) > 1),
          ),
        onPanResponderGrant: event => {
          const obstacle = getObstacleAtPoint(
            event.nativeEvent.locationX,
            event.nativeEvent.locationY,
          );
          if (!obstacle?.id) return;

          const point = getPoint(obstacle, size);
          activeDragRef.current = {
            id: obstacle.id,
            x: obstacle.x || 0,
            y: obstacle.y || 0,
            mapScreenX: event.nativeEvent.pageX - event.nativeEvent.locationX,
            mapScreenY: event.nativeEvent.pageY - event.nativeEvent.locationY,
            grabOffsetX: event.nativeEvent.locationX - point.x,
            grabOffsetY: event.nativeEvent.locationY - point.y,
          };
          onSelectObstacle?.(obstacle.id);
          onDragStateChange?.(true);
        },
        onPanResponderMove: (_, gesture) => {
          const activeDrag = activeDragRef.current;
          if (!activeDrag || !size.width || !size.height) return;

          const hasMovePosition =
            Number.isFinite(gesture.moveX) && Number.isFinite(gesture.moveY);
          const nextX = hasMovePosition
            ? ((gesture.moveX - activeDrag.mapScreenX - activeDrag.grabOffsetX) /
                size.width) *
              100
            : activeDrag.x + (gesture.dx / size.width) * 100;
          const nextY = hasMovePosition
            ? ((gesture.moveY - activeDrag.mapScreenY - activeDrag.grabOffsetY) /
                size.height) *
              100
            : activeDrag.y + (gesture.dy / size.height) * 100;
          onMoveObstacle?.(activeDrag.id, nextX, nextY);
        },
        onPanResponderRelease: finishDrag,
        onPanResponderTerminate: finishDrag,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => Boolean(editable),
      }),
    [
      editable,
      finishDrag,
      getObstacleAtPoint,
      onDragStateChange,
      onMoveObstacle,
      onSelectObstacle,
      size.height,
      size.width,
    ],
  );

  if (!mappedObstacles.length && !editable) {
    return null;
  }

  const mapContent = (
    <>
      <View style={styles.grid}>
        {GRID_LINES.map(line => (
          <React.Fragment key={`grid-${line}`}>
            <View style={[styles.gridLineVertical, { left: `${line}%` }]} />
            <View style={[styles.gridLineHorizontal, { top: `${line}%` }]} />
          </React.Fragment>
        ))}
      </View>
      {size.width > 0 &&
        mappedObstacles.map((obstacle, index) => {
          const next = mappedObstacles[index + 1];
          if (!next || obstacle.connectedToNext === false) return null;
          return (
            <Connector
              key={`connector-${obstacle.id}-${next.id}`}
              from={obstacle}
              to={next}
              size={size}
            />
          );
        })}
      {mappedObstacles.map(obstacle => (
        <MapObstacleNode
          key={obstacle.id}
          obstacle={obstacle}
          size={size}
          compact={compact}
          editable={editable}
          selected={selectedId === obstacle.id}
          onSelect={onSelectObstacle}
        />
      ))}
    </>
  );

  return (
    <View style={[styles.wrapper, compact && styles.wrapperCompact]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>
            {mappedObstacles.length} mapped obstacle{mappedObstacles.length === 1 ? '' : 's'}
          </Text>
        </View>
        {onPress && (
          <TouchableOpacity style={styles.openButton} onPress={onPress}>
            <Icon name="create-outline" size={hp(2.3)} color={Colors.ink} />
          </TouchableOpacity>
        )}
      </View>
      <View
        testID="course-map-canvas"
        onLayout={onLayout}
        pointerEvents={editable ? 'box-only' : 'auto'}
        {...(editable ? canvasPanResponder.panHandlers : {})}
        style={[styles.map, compact && styles.mapCompact]}
      >
        {imageUri ? (
          <ImageBackground
            source={{ uri: imageUri }}
            resizeMode="cover"
            imageStyle={styles.backgroundImage}
            style={styles.backgroundImageContainer}
          >
            <View style={styles.imageScrim}>{mapContent}</View>
          </ImageBackground>
        ) : (
          <View style={styles.mapSurface}>{mapContent}</View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: wp(88),
    alignSelf: 'center',
    marginTop: hp(2),
    borderRadius: hp(2.4),
    padding: wp(3),
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
  },
  wrapperCompact: {
    width: '100%',
    padding: wp(2.5),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1.2),
  },
  title: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontSize: hp(2),
    fontWeight: 'bold',
  },
  subtitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginTop: hp(0.2),
  },
  openButton: {
    width: hp(4.5),
    height: hp(4.5),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(2.25),
    backgroundColor: Colors.accent,
  },
  map: {
    height: hp(44),
    borderRadius: hp(2),
    overflow: 'hidden',
    backgroundColor: '#20211F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  mapCompact: {
    height: hp(30),
  },
  backgroundImageContainer: {
    flex: 1,
    backgroundColor: '#20211F',
  },
  mapSurface: {
    flex: 1,
    backgroundColor: '#20211F',
  },
  backgroundImage: {
    opacity: 0.72,
  },
  imageScrim: {
    flex: 1,
    backgroundColor: 'rgba(8,9,10,0.18)',
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  gridLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  connector: {
    position: 'absolute',
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    opacity: 0.7,
  },
  connectorVertical: {
    position: 'absolute',
    width: 3,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    opacity: 0.7,
  },
  obstacleNode: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  obstacleNodeSelected: {
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 8,
  },
  obstacleTouchable: {
    width: '100%',
    height: '100%',
  },
  obstaclePlate: {
    width: '100%',
    height: '100%',
    borderRadius: hp(1.3),
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: hp(0.4),
  },
  obstacleNumber: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontSize: hp(1.55),
    fontWeight: 'bold',
  },
  rail: {
    width: '72%',
    height: 3,
    borderRadius: 2,
  },
});
