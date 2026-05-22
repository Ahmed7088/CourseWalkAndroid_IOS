// screens/Login.tsx

import React, { useState } from 'react';
import {
  ImageBackground,
  Keyboard,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { barnAuthHero } from '../../../assets';
import { Button, Input, MediaBy, Loader, Modal } from '../../components';
import { Colors } from '../../theme';
import { BaseUrl, Fonts, Screens } from '../../utils';

function Login({ navigation }): React.JSX.Element {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loader, setLoader] = useState(false);

  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  const validateEmail = (value: string) => {
    const emailRegEx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegEx.test(value);
  };

  const handlePasswordResetRequest = async () => {
    Keyboard.dismiss();
    setLoader(true);

    // Validate email
    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address.');
      setLoader(false);
      return;
    }

    try {
      const response = await fetch(BaseUrl + 'users/requestReset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();

      if (result.error) {
        setMessage('2:' + result.message);
        setShowMessage(true);
        setLoader(false);
      } else {
        setMessage('1:Six digit code sent to your email');
        setShowMessage(true);
        setLoader(false);

        setTimeout(() => {
          navigation.navigate(Screens.ResetPassword, { email });
        }, 2000);
      }
    } catch (error) {
      console.error(error);
      setLoader(false);
      if (error.message === 'Network request failed' || // React Native fetch
        error.message === 'Network Error' ||          // Axios
        error.code === 'ERR_NETWORK') {
        setShowMessage(true);
        setMessage('2:Network error. Please check your internet connection.');
      }
      else {
        setMessage('2:Something went wrong. Please try again.');
        setShowMessage(true);
      }

    }
  };

  return (
    <KeyboardAwareScrollView
      style={styles.flex}
      contentContainerStyle={styles.contentContainer}
      enableOnAndroid={true}
      enableAutomaticScroll={true}
      keyboardShouldPersistTaps="handled"
      scrollEnabled={false}
      keyboardDismissMode="on-drag"
      extraScrollHeight={20}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 50 : 0}
    >
      <StatusBar barStyle="light-content" backgroundColor={Colors.secondary3} />

      {/* Modal for success / error messages */}
      <Modal visible={showMessage} setShowMessage={setShowMessage} message={message} />

      {/* Loader overlay */}
      <Loader loading={loader} />

      <ImageBackground source={barnAuthHero} resizeMode="cover" style={styles.image}>
        <View style={styles.imageOverlay} />
        {/* Spacer to push content down; adjust if needed */}
        <View style={styles.topSpacer} />

        <View style={styles.formPanel}>
        <Input
          onChangeValue={setEmail}
          value={email}
          focusDesign={true}
          placeholderText="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

        <Button Title="Submit" onPress={handlePasswordResetRequest} />

        <View style={styles.linkRow}>
          <TouchableOpacity
            style={styles.signUpLink}
            onPress={() => navigation.navigate('SignUp')}
          >
            <Text style={[styles.bottomText, styles.fontRegular]}>Don't have an account?</Text>
            <Text style={styles.bottomText}> SignUp</Text>
          </TouchableOpacity>
        </View>
        </View>
        <MediaBy />
      </ImageBackground>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  contentContainer: {
    flexGrow: 1,              // allows the scroll-view to expand/contract with keyboard
    justifyContent: 'center', // center vertically if there's extra space
  },
  image: {
    width: wp(100),
    height: hp(100),
    justifyContent: 'center',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  topSpacer: {
    marginTop: hp('34%'), // pushes the input/button down; tweak if needed
  },
  formPanel: {
    width: wp(92),
    alignSelf: 'center',
    paddingVertical: hp(2),
    paddingHorizontal: wp(1),
    borderRadius: hp(3),
    backgroundColor: 'rgba(8, 8, 9, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  errorText: {
    color: Colors.secondary2,
    alignSelf: 'center',
    marginBottom: hp('2%'),
    fontSize: 14,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: hp('3%'),
  },
  signUpLink: {
    flexDirection: 'row',
  },
  bottomText: {
    fontSize: hp('2%'),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    color: Colors.neutral1,
    textAlign: 'center',
  },
  fontRegular: {
    fontFamily: Fonts.regular,
  },
  mediaBy: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: hp('7%'),
  },
  mediaText: {
    fontFamily: Fonts.regular,
    fontSize: wp('3%'),
  },
  spowartText: {
    textDecorationLine: 'underline',
    fontSize: wp('3%'),
  },
  versionText: {
    marginTop: hp('1%'),
    marginBottom: hp('8%'),
    fontFamily: Fonts.regular,
    fontSize: wp('3%'),
    color: Colors.neutral1,
    textAlign: 'center',
  },
});

export default Login;
