import React from 'react';
import {
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Video from 'react-native-video';

import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { useDispatch } from 'react-redux';
import { video, video1 } from '../../../assets';
import { loadTokenFromStorage } from '../../redux/features/userSlice';
import { AppDispatch } from '../../redux/store';
import { Colors } from '../../theme';
import { Fonts, Screens } from '../../utils';

const VideoScreen = ({ navigation, route }: any) => {
  const targetScreen = route?.params?.targetScreen || '';

  const dispatch = useDispatch<AppDispatch>();
  const hasAdvanced = React.useRef(false);

  const handleSkip = React.useCallback(() => {
    if (hasAdvanced.current) {
      return;
    }
    hasAdvanced.current = true;

    if (targetScreen == Screens.Home) {
      dispatch(loadTokenFromStorage());
    } else {
      navigation.replace(Screens.Login);
    }
  }, [dispatch, navigation, targetScreen]);

  React.useEffect(() => {
    const fallback = setTimeout(handleSkip, 7000);

    return () => clearTimeout(fallback);
  }, [handleSkip]);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle={'light-content'}
        backgroundColor={Colors.secondary3}
      />
      <Video
        source={
          targetScreen == Screens.Home
            ? video
            : video1
        }
        style={[
          styles.video,
          { height: targetScreen != Screens.Home ? '100%' : '100%' },
        ]}
        controls={false}
        resizeMode="cover"
        onEnd={handleSkip}
        onError={handleSkip}
      />
      <TouchableOpacity onPress={handleSkip}
        style={[
          styles.skipButton,
          { margin: Platform.OS === 'ios' ? wp(10) : wp(0) },
        ]}>

        <Text style={styles.skipText}>Skip</Text>
        <Icon name={'arrow-forward'} size={hp(3)} color={Colors.neutral1} />

      </TouchableOpacity>
      {targetScreen != Screens.Home && (
        <>
          <View style={styles.overlay}>
            <Text style={styles.title}>COURSE WALK APPLICATION</Text>
          </View>
          <View style={styles.textBox}>
            <Text style={styles.description}>
              The app is built for horse riders, course designers, and event
              organizers. It enables users to manage jumping courses by adding
              course details, uploading images, and viewing course information.
            </Text>
          </View>
        </>
      )}
    </View>
  );
};

// Define styles using wp and hp for responsive design
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: wp('100%'), // Full screen width
    height: hp('100%'), // Full screen height
    position: 'absolute',
    top: 0,
    left: 0,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: hp(18),
    justifyContent: 'flex-end',
  },
  textBox: {
    position: 'absolute',
    bottom: 0,
    zIndex: 2,
    height: hp(18),
    fontFamily: Fonts.medium,
    backgroundColor: 'rgba(0,0,0,0.58)',
    padding: wp('5%'),
    paddingTop: wp('3%'),
  },
  title: {
    fontSize: wp('5%'),
    color: Colors.neutral1,
    width: wp('100%'),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.58)',
    paddingTop: hp('1%'),
  },
  description: {
    fontSize: wp('4%'),
    color: Colors.neutral1,
    fontFamily: Fonts.regular,
    textAlign: 'center',
  },
  skipButton: {
    position: 'absolute',
    flexDirection: 'row',
    // backgroundColor: 'rgba(000, 000, 000, 0.5)',
    width: '100%',
    top: hp(2),
    height: hp(4),
    paddingTop: hp(0.5),
    paddingLeft: wp(78),
    zIndex: 2
  },
  skipText: {
    color: Colors.neutral1,
    fontSize: wp('4.5%'), // Responsive font size
    fontWeight: 'bold',
  },
});

export default VideoScreen;
