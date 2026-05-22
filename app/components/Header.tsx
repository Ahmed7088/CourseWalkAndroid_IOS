/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import {
  Platform,
  StatusBar,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Icon from 'react-native-vector-icons/Ionicons';

import LinearGradient from 'react-native-linear-gradient';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import { useNetInfo } from '../components/NetInfo';
import { Colors } from '../theme';
import { Fonts, Screens } from '../utils';

export interface buttonProps {
  Title?: string;
  backIcon?: boolean;
  rightIcon?: boolean;
  navigation?: any;
  onPressBack?: any;
  onPressRight?: any;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

function Header(props: buttonProps): React.JSX.Element {
  const {
    Title,
    icon = 'chevron-back-circle',
    navigation,
    rightIcon = false,
    backIcon = true,
    onPressRight = () => navigation.navigate(Screens.EditProfile),
    onPressBack = () => navigation.goBack(),
    style,
  } = props;

  const netInfo = useNetInfo();
  const [isConnected, setIsConnected] = useState();

  useEffect(() => {
    setIsConnected(netInfo?.isConnected)
  }, [netInfo?.isConnected]);
  return (
    <>
      <LinearGradient
        colors={[Colors.secondary3, Colors.gradient, Colors.secondary3]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.container, style]}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={Colors.secondary3}
          translucent={false}
        />
        {backIcon ? (
          <TouchableOpacity onPress={onPressBack} style={styles.backView}>
            <Icon name={icon} size={hp(3.4)} color={Colors.neutral1} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backView} />
        )}
        <Text style={styles.text}>{Title}</Text>
        {rightIcon ? (
          <TouchableOpacity
            onPress={onPressRight}
            style={[styles.backView, { alignItems: 'flex-start' }]}>
            <FontAwesome name={icon} size={hp(3.4)} color={Colors.neutral1} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backView} />
        )}
      </LinearGradient>
      {isConnected === false && (<View style={styles.offlineBar}>
        <Text style={styles.offlineText}>Internet not available.</Text>

      </View>)}
    </>

  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.secondary3,
    height: hp(Platform.OS === 'ios' ? 7.5 : 9),
    width: wp(100),
    paddingBottom: hp(Platform.OS === 'ios' ? 1 : 0),
    alignItems: 'center',
    flexDirection: 'row',
    borderBottomLeftRadius: hp(3),
    borderBottomRightRadius: hp(3),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 10,
    zIndex: 3,
  },
  backView: {
    width: wp(13),
    alignItems: 'flex-end',
  },
  text: {
    fontSize: hp(2.35),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    width: wp(74),
    textAlign: 'center',
    color: Colors.neutral1,
  },
  offlineBar: {
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    height: hp(3.6),
    width: wp(100),
  },
  offlineText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.5),
  },
});

export default Header;
