
// export default ImageCustom;
import React, { useEffect, useState } from 'react';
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
import LottieView from 'lottie-react-native';

import Icon from 'react-native-vector-icons/FontAwesome';
import AntDesign from 'react-native-vector-icons/MaterialIcons';

import { ImageViewer, Loader, useImageViewerRef } from '.';
import { Colors } from '../theme';
import { Fonts } from '../utils';

export interface CustomImageProps {
  image?: string;               // URL or local file path
  handleToggleBottomSheet?: () => void;
  onDelete?: () => void;
  editable?: boolean;
  loader?: boolean;
}

const IMAGE_SCREEN_PADDING = 20;
const URI_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

// Move this function outside the component so it's not re-created on every render:
const isVideo = (url?: string) => {
  return !!url?.match(/\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)$/i);
};

const resolveMediaUri = (url?: string) => {
  if (!url) return '';
  return URI_SCHEME_PATTERN.test(url) ? url : `file://${url}`;
};

export default function ImageCustom(props: CustomImageProps): React.JSX.Element {
  const {
    image,
    handleToggleBottomSheet,
    onDelete,
    editable = false,
    loader = false,
  } = props;

  const imageViewerRef = useImageViewerRef();
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (image && !isVideo(image)) {
      const resolvedImage = resolveMediaUri(image);
      Image.getSize(
        resolvedImage,
        (width, height) => {
          if (!isMounted) return;

          const screen = Dimensions.get('window');
          const aspectRatio = width / height;

          let newWidth: number;
          let newHeight: number;

          if (width > height) {
            // Landscape image → fit to screen width (minus padding)
            newWidth = screen.width - IMAGE_SCREEN_PADDING;
            newHeight = newWidth / aspectRatio;
          } else {
            // Portrait image → fit to screen height (minus padding)
            newHeight = screen.height - IMAGE_SCREEN_PADDING;
            newWidth = newHeight * aspectRatio;
          }

          // Ensure we never exceed screen bounds
          if (newWidth > screen.width) {
            newWidth = screen.width - IMAGE_SCREEN_PADDING;
            newHeight = newWidth / aspectRatio;
          }
          if (newHeight > screen.height) {
            newHeight = screen.height - IMAGE_SCREEN_PADDING;
            newWidth = newHeight * aspectRatio;
          }

          setDimensions({ width: newWidth, height: newHeight });
        },
        (error) => {
          if (isMounted) {
            // fallback to a square
            setDimensions({ width: 100, height: 100 });
          }
        }
      );
    }
    return () => {
      isMounted = false;
    };
  }, [image]);

  // 1) Compute the loader or the main UI
  if (loader) {
    return (
      <View style={[styles.addView, styles.top]}>
        <Loader loading={true} />
      </View>
    );
  }

  // 3) Overlay edit & delete buttons if editable
  let editButtons: React.ReactNode = null;
  if (editable && image) {
    editButtons = (
      <>
        <TouchableOpacity
          style={[styles.edit, { right: wp(20) }]}
          onPress={handleToggleBottomSheet}
        >
          <Icon name="edit" size={hp(3)} color={Colors.neutral1} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.edit} onPress={onDelete}>
          <AntDesign name="delete" size={hp(3)} color={Colors.neutral1} />
        </TouchableOpacity>
      </>
    );
  }

  // 4) Title text
  const titleText = isVideo(image)
    ? 'Course Video'
    : image
      ? 'Course Image'
      : 'Course Image/Video';

  // 5) Main content: either Video, Image, “Add Content” or a blank placeholder
  let mainContent: React.ReactNode;
  if (isVideo(image)) {
    mainContent = (
      <Video
        source={{ uri: resolveMediaUri(image) }}
        style={styles.video}
        controls={true}
        paused={true}
        resizeMode="contain"
      />
    );
  } else if (image) {
    const uri = resolveMediaUri(image);
    mainContent = (
      <>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.image}
          onPress={() => imageViewerRef?.current?.openImage?.({ uri })}
        >
          <Image
            source={{ uri }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={() => setLoading(false)}
            style={{
              alignSelf: 'center',
              width: dimensions.width,
              height: dimensions.height,
            }}
            resizeMode="contain"
          />
          {loading && (
            <LottieView
              style={styles.loader}
              source={require("../utils/imageLoading.json")}
              autoPlay
            />
          )}
        </TouchableOpacity>
        <ImageViewer ref={imageViewerRef} />
      </>
    );
  } else if (editable) {
    mainContent = (
      <TouchableOpacity style={styles.addView} onPress={handleToggleBottomSheet}>
        <Text style={styles.text}>Add Content</Text>
      </TouchableOpacity>
    );
  } else {
    mainContent = <View style={styles.addView} />;
  }

  return (
    <>
      {editButtons}
      <Text style={styles.imageTitle}>{titleText}</Text>
      {mainContent}
    </>
  );
}

const styles = StyleSheet.create({
  imageTitle: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    textAlign: 'center',
    fontSize: hp(2),
    marginTop: hp(2),
    marginBottom: hp(1),
    color: Colors.ink,
  },
  video: {
    width: wp('90%'),
    height: hp(30),
    alignSelf: 'center',
    borderRadius: hp(3),
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDeep,
  },
  image: {
    minHeight: hp(30),
    width: wp(90),
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hp(3),
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDeep,
  },
  text: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    fontSize: wp(4),
    color: Colors.inkMuted,
  },
  top: {
    marginTop: hp(5),
  },
  addView: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: hp(3),
    height: hp(25),
    width: wp(85),
    marginBottom: hp(3),
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 17, 20, 0.08)',
  },
  loader: {
    position: "absolute",
    zIndex: -1,
    width: wp(24),
    height: wp(24),
  },
  edit: {
    position: 'absolute',
    zIndex: 2,
    padding: wp(2),
    borderRadius: hp(2),
    top: hp(10),
    right: wp(5),
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
});
