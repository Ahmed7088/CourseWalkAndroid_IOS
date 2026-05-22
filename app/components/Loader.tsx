import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';

import { barnLoaderHorse } from '../../assets';
import { Colors } from '../theme';
import { Fonts } from '../utils';

export interface LoaderProps {
  loading?: boolean;
  label?: string;
}

function Loader({ loading, label = 'Preparing Course Walk' }: LoaderProps): React.JSX.Element {
  const pulse = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!loading) return undefined;

    pulse.setValue(0);
    rotate.setValue(0);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 950,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );
    const rotateLoop = Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    pulseLoop.start();
    rotateLoop.start();

    return () => {
      pulseLoop.stop();
      rotateLoop.stop();
    };
  }, [loading, pulse, rotate]);

  if (!loading) return <></>;

  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.14],
  });
  const haloOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.08],
  });
  const imageScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
  });
  const ringRotation = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View pointerEvents="auto" style={styles.container}>
      <View style={styles.card}>
        <Animated.View
          style={[
            styles.halo,
            {
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />
        <Animated.View style={[styles.ring, { transform: [{ rotate: ringRotation }] }]}>
          <View style={styles.ringGap} />
        </Animated.View>
        <Animated.Image
          source={barnLoaderHorse}
          resizeMode="contain"
          style={[styles.image, { transform: [{ scale: imageScale }] }]}
        />
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    elevation: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(9,9,10,0.22)',
  },
  card: {
    width: wp(46),
    minHeight: hp(20),
    borderRadius: hp(3),
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(2),
    paddingHorizontal: wp(5),
    backgroundColor: 'rgba(9,9,10,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.32)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 8,
  },
  halo: {
    position: 'absolute',
    width: hp(11.8),
    height: hp(11.8),
    borderRadius: hp(5.9),
    top: hp(2.2),
    backgroundColor: Colors.accent,
  },
  ring: {
    width: hp(11.2),
    height: hp(11.2),
    borderRadius: hp(5.6),
    borderWidth: 2,
    borderColor: 'rgba(247,184,75,0.34)',
    borderTopColor: Colors.accent,
    borderRightColor: 'rgba(255,224,163,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringGap: {
    width: hp(8.9),
    height: hp(8.9),
    borderRadius: hp(4.45),
    backgroundColor: Colors.secondary3,
  },
  image: {
    position: 'absolute',
    top: hp(3),
    width: hp(9.8),
    height: hp(9.8),
  },
  label: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    marginTop: hp(1.25),
    letterSpacing: 0,
  },
});

export default React.memo(Loader);
