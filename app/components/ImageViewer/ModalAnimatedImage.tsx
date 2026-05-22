import React, { useEffect, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  useWindowDimensions,
  ImageSourcePropType,
  Image as RNImage,
  TouchableOpacity,
} from 'react-native';

import {
  GestureHandlerRootView,
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDecay,
  runOnJS,
} from 'react-native-reanimated';

import Icon from 'react-native-vector-icons/Entypo';
import { heightPercentageToDP, widthPercentageToDP } from 'react-native-responsive-screen';
import { Colors } from '../../theme';

const AnimatedImage = Animated.createAnimatedComponent(Image);
const HEADER_HEIGHT = 56; // adjust to your Header's actual height

type ModalAnimatedImageProps = {
  image: ImageSourcePropType;
  onRequestClose: () => void;
  onSingleTap?: () => void;
};

export const ModalAnimatedImage = ({
  image,
  onRequestClose,
  onSingleTap,
}: ModalAnimatedImageProps) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const availableHeight = screenHeight - HEADER_HEIGHT;

  // 1) track scale
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  // 2) track pan offsets
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  // 3) track image dimensions in shared values so worklets can read them
  const imageWidth = useSharedValue(screenWidth);
  const imageHeight = useSharedValue(availableHeight);

  // maintain React state for initial layout
  const [imageSize, setImageSize] = useState({
    width: screenWidth,
    height: availableHeight,
  });

  // load image size and compute fit-to-screen dimensions
  useEffect(() => {
    // 1) Make sure `image` is not null/undefined (image != null)
    // 2) Make sure it’s actually an object, not a string, etc.
    // 3) Only then check `'uri' in image`.
    if (
      image != null &&
      typeof image === 'object' &&
      'uri' in image
    ) {
      RNImage.getSize(
        (image as { uri: string }).uri,
        (w, h) => {
          const ratio = w / h;
          let finalW = screenWidth;
          let finalH = screenWidth / ratio;
          if (finalH > availableHeight) {
            finalH = availableHeight;
            finalW = availableHeight * ratio;
          }
          // update React state
          setImageSize({ width: finalW, height: finalH });
          // update shared values (if using Reanimated)
          imageWidth.value = finalW;
          imageHeight.value = finalH;
        },
        e => console.warn('Image size error', e),
      );
    }
  }, [image, screenWidth, availableHeight]);

  // pinch to zoom
  const pinch = Gesture.Pinch()
    .onStart(() => {
      savedScale.value = scale.value;
    })
    .onUpdate(e => {
      const newScale = savedScale.value * e.scale;
      scale.value = Math.max(1, Math.min(newScale, 3));
    });

  // pan when zoomed, with clamped decay on end
  const pan = Gesture.Pan()
    .onStart(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    })
    .onUpdate(e => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(e => {
      // compute clamped bounds based on zoom & image size
      const realW = imageWidth.value * scale.value;
      const realH = imageHeight.value * scale.value;
      const boundX = Math.max((realW - screenWidth) / 2, 0);
      const boundY = Math.max((realH - availableHeight) / 2, 0);

      translateX.value = withDecay({
        velocity: e.velocityX,
        clamp: [-boundX, boundX],
      });
      translateY.value = withDecay({
        velocity: e.velocityY,
        clamp: [-boundY, boundY],
      });
    });

  // double-tap to zoom in/out
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value > 1) {
        scale.value = withTiming(1);
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
      } else {
        scale.value = withTiming(2);
      }
    });

  // optional single-tap callback
  const singleTap = Gesture.Tap().onEnd(() => {
    if (onSingleTap) runOnJS(onSingleTap)();
  });

  // combine gestures
  const gesture = Gesture.Exclusive(
    Gesture.Simultaneous(pinch, pan),
    doubleTap,
    singleTap
  );

  // apply scale + pan transforms
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureHandlerRootView style={styles.flex}>
      {/* <Header style={styles.header} Title="" onPressBack={onRequestClose} /> */}
      <TouchableOpacity onPress={onRequestClose} style={{ marginTop: heightPercentageToDP(2), marginLeft: widthPercentageToDP(90), zIndex: 2, position: 'absolute' }}>
        <Icon name="circle-with-cross" size={heightPercentageToDP(3)} color={Colors.neutral3} />

      </TouchableOpacity>
      <View style={styles.flex}>
        {/* Header */}

        {/* <View style={{ backgroundColor: Colors.secondary3, flex: 0.08, top: 0, zIndex: 92, height: HEADER_HEIGHT }}>

        </View> */}

        {/* Zoomable area under the header */}
        <GestureDetector gesture={gesture} style={styles.content}>
          <View style={styles.center}>
            <AnimatedImage
              source={typeof image === 'string' ? { uri: image } : image}
              style={[
                animatedStyle,
                {
                  width: imageSize.width,
                  height: imageSize.height,
                },
              ]}
              resizeMode="contain"
            />
          </View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    position: 'absolute',
    top: heightPercentageToDP(7),
    left: 0,
    right: 0,
    backgroundColor: 'red',
    height: HEADER_HEIGHT,
    zIndex: 2,
  },
  content: {
    position: 'absolute',
    // top: HEADER_HEIGHT,
    bottom: 0,
    left: 0,
    right: 0,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'red',
    marginBottom: heightPercentageToDP(10)
  },
});
