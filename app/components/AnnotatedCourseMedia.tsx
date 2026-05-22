import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Video from 'react-native-video';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import {
  Fonts,
  formatMediaAnnotationTimestamp,
  getMediaAnnotationCounts,
  resolveMediaAnnotationMediaUri,
  type MediaAnnotationLayer,
} from '../utils';
import MediaAnnotationOverlay from './MediaAnnotationOverlay';

type Props = {
  mediaUri?: string;
  mediaType: 'image' | 'video' | 'none';
  layers?: MediaAnnotationLayer[];
  editable?: boolean;
  onAnnotate?: (videoTimestampSeconds?: number) => void;
};

const IMAGE_SCREEN_PADDING = 20;

const getLayerForImage = (layers: MediaAnnotationLayer[] = [], mediaUri?: string) => {
  const normalizedUri = resolveMediaAnnotationMediaUri(mediaUri);
  return layers.find(
    layer =>
      layer.target.mediaType === 'image' &&
      resolveMediaAnnotationMediaUri(layer.target.mediaUri) === normalizedUri,
  );
};

const getVideoLayers = (layers: MediaAnnotationLayer[] = [], mediaUri?: string) => {
  const normalizedUri = resolveMediaAnnotationMediaUri(mediaUri);
  return layers
    .filter(
      layer =>
        layer.target.mediaType === 'video' &&
        resolveMediaAnnotationMediaUri(layer.target.mediaUri) === normalizedUri &&
        layer.marks.length > 0,
    )
    .sort((a, b) => (a.target.videoTimestampSeconds || 0) - (b.target.videoTimestampSeconds || 0));
};

export default function AnnotatedCourseMedia({
  mediaUri,
  mediaType,
  layers = [],
  editable,
  onAnnotate,
}: Props): React.JSX.Element {
  const [dimensions, setDimensions] = useState({ width: wp(90), height: hp(30) });
  const resolvedUri = resolveMediaAnnotationMediaUri(mediaUri);
  const imageLayer = useMemo(() => getLayerForImage(layers, mediaUri), [layers, mediaUri]);
  const videoLayers = useMemo(() => getVideoLayers(layers, mediaUri), [layers, mediaUri]);
  const counts = useMemo(() => getMediaAnnotationCounts(layers), [layers]);

  useEffect(() => {
    let isMounted = true;
    if (!resolvedUri || mediaType !== 'image') return undefined;

    Image.getSize(
      resolvedUri,
      (width, height) => {
        if (!isMounted) return;

        const screen = Dimensions.get('window');
        const aspectRatio = width / height;
        let nextWidth = screen.width - IMAGE_SCREEN_PADDING;
        let nextHeight = nextWidth / aspectRatio;

        if (nextHeight > screen.height * 0.58) {
          nextHeight = screen.height * 0.58;
          nextWidth = nextHeight * aspectRatio;
        }

        setDimensions({ width: nextWidth, height: nextHeight });
      },
      () => {
        if (isMounted) setDimensions({ width: wp(90), height: hp(30) });
      },
    );

    return () => {
      isMounted = false;
    };
  }, [mediaType, resolvedUri]);

  if (!resolvedUri || mediaType === 'none') {
    return (
      <View style={styles.emptyMedia}>
        <Icon name="image-outline" size={hp(4)} color={Colors.accentDeep} />
        <Text style={styles.emptyText}>No course media</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>Course Media</Text>
          <Text style={styles.title}>
            {mediaType === 'video' ? 'Annotated video stills' : 'Annotated course image'}
          </Text>
        </View>
        {editable && (
          <TouchableOpacity
            testID="media-annotation-open-editor"
            activeOpacity={0.88}
            style={styles.annotateButton}
            onPress={() => onAnnotate?.(0)}
          >
            <Icon name="brush-outline" size={hp(1.9)} color={Colors.ink} />
            <Text style={styles.annotateButtonText}>Annotate</Text>
          </TouchableOpacity>
        )}
      </View>

      {mediaType === 'video' ? (
        <>
          <View style={styles.videoShell}>
            <Video
              source={{ uri: resolvedUri }}
              style={styles.video}
              controls
              paused
              resizeMode="contain"
            />
            <View style={styles.videoBadge}>
              <Icon name="videocam-outline" size={hp(1.8)} color={Colors.neutral1} />
              <Text style={styles.videoBadgeText}>{counts.video} annotations</Text>
            </View>
          </View>
          <View style={styles.timestampRow}>
            {videoLayers.map(layer => (
              <TouchableOpacity
                key={layer.id}
                activeOpacity={0.86}
                style={styles.timestampChip}
                onPress={() => onAnnotate?.(layer.target.videoTimestampSeconds || 0)}
              >
                <Icon name="time-outline" size={hp(1.5)} color={Colors.ink} />
                <Text style={styles.timestampText}>
                  {formatMediaAnnotationTimestamp(layer.target.videoTimestampSeconds)}
                </Text>
              </TouchableOpacity>
            ))}
            {editable && (
              <TouchableOpacity
                activeOpacity={0.86}
                style={[styles.timestampChip, styles.addTimestampChip]}
                onPress={() => onAnnotate?.(0)}
              >
                <Icon name="add" size={hp(1.5)} color={Colors.ink} />
                <Text style={styles.timestampText}>0:00 still</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      ) : (
        <TouchableOpacity
          activeOpacity={0.94}
          onPress={() => editable && onAnnotate?.()}
          style={[
            styles.imageShell,
            {
              width: dimensions.width,
              height: dimensions.height,
            },
          ]}
        >
          <Image
            source={{ uri: resolvedUri }}
            style={styles.image}
            resizeMode="cover"
          />
          <MediaAnnotationOverlay marks={imageLayer?.marks || []} />
          {imageLayer?.marks.length ? (
            <View style={styles.annotationCount}>
              <Icon name="brush-outline" size={hp(1.45)} color={Colors.ink} />
              <Text style={styles.annotationCountText}>
                {imageLayer.marks.length} annotation{imageLayer.marks.length === 1 ? '' : 's'}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: wp(92),
    alignSelf: 'center',
    marginTop: hp(1),
    paddingVertical: hp(1.4),
  },
  headerRow: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  kicker: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
    marginTop: hp(0.2),
  },
  annotateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.75),
  },
  annotateButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginLeft: wp(0.8),
  },
  imageShell: {
    alignSelf: 'center',
    borderRadius: hp(2.4),
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDeep,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  annotationCount: {
    position: 'absolute',
    right: wp(2),
    bottom: hp(1),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.5),
  },
  annotationCountText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.2),
    marginLeft: wp(0.6),
  },
  videoShell: {
    width: wp(90),
    height: hp(30),
    alignSelf: 'center',
    borderRadius: hp(2.4),
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDeep,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoBadge: {
    position: 'absolute',
    left: wp(2),
    top: hp(1),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: 'rgba(16,17,20,0.82)',
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.5),
  },
  videoBadgeText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.2),
    marginLeft: wp(0.6),
  },
  timestampRow: {
    width: wp(90),
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1),
  },
  timestampChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.surface,
    paddingHorizontal: wp(2.1),
    paddingVertical: hp(0.55),
    marginRight: wp(1.3),
    marginBottom: hp(0.7),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.08)',
  },
  addTimestampChip: {
    backgroundColor: Colors.secondary2,
    borderColor: Colors.secondary2,
  },
  timestampText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(0.6),
  },
  emptyMedia: {
    width: wp(88),
    height: hp(22),
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(2.2),
    backgroundColor: Colors.surface,
    marginTop: hp(1.4),
  },
  emptyText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.5),
    marginTop: hp(0.6),
  },
});
