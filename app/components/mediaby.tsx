/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import { TouchableOpacity, View, StyleSheet, Text, Linking, Platform } from 'react-native';

import { Colors } from '../theme';
import { heightPercentageToDP, widthPercentageToDP } from 'react-native-responsive-screen';
import { Fonts } from '../utils';

const ANDROID_API = Platform.OS === 'android' ? Number(Platform.Version) : 0;

export const isAndroid15 = Platform.OS === 'android' && ANDROID_API >= 35; // or === 35
export interface buttonProps {
  loading?: boolean;
}

function Media(props: buttonProps): React.JSX.Element {
  const { loading } = props;
  return (
    <View style={{ position: 'absolute', height: heightPercentageToDP(Platform.OS === 'ios' ? 7 : 9), bottom: heightPercentageToDP(isAndroid15 ? 6 : 0), right: 0, left: 0 }}>
      <TouchableOpacity
        style={{ flexDirection: 'row', alignSelf: 'center', }}
        onPress={() => {
          Linking.openURL('https://www.spowartholm.ca/')
        }}
      >
        <Text style={[styles.topText, { fontFamily: Fonts.regular, fontSize: widthPercentageToDP(3), }]}>
          Media by{' '}
        </Text>
        <Text style={[styles.topText, { textDecorationLine: 'underline', fontSize: widthPercentageToDP(3) }]}>
          SpowartHolm
        </Text>

      </TouchableOpacity>
      <Text style={[{
        fontFamily: Fonts.regular, fontSize: widthPercentageToDP(3), marginBottom: heightPercentageToDP(1),
        color: Colors.neutral1, textAlign: 'center'
      }]}>
        © 2024, used with permission.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {

    backgroundColor: 'rgba(0,0,0,0)',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topText: {
    alignSelf: 'center',
    color: '#fff',
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

  },
});

export default Media;
