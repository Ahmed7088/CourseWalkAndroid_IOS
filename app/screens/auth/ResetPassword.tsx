// screens/ResetPassword.tsx

import React, { useState } from 'react';
import {
  ImageBackground,
  Keyboard,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';

import { useDispatch } from 'react-redux';
import { barnSettingsHero } from '../../../assets';
import { Button, Input, Loader, MediaBy, Modal } from '../../components';
import { ResetPassword } from '../../redux/features/userSlice';
import { Colors } from '../../theme';
import { Fonts } from '../../utils';

function ResetPasswordScreen({ navigation, route }): React.JSX.Element {
  const { email } = route.params;
  const dispatch = useDispatch();
  const isDarkMode = useColorScheme() === 'dark';

  const [resetKey, setResetKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loader, setLoader] = useState(false);

  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  const handlePasswordResetRequest = async () => {
    Keyboard.dismiss();
    setLoader(true);

    dispatch(
      ResetPassword({
        email,
        resetKey,
        newPassword,
        setLoader,
        setMessage,
        setShowMessage,
        navigation,
      })
    );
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
      <StatusBar
        backgroundColor={Colors.secondary3}
      />

      {/* Loader overlay */}
      <Loader loading={loader} />

      {/* Modal for errors/success */}
      <Modal visible={showMessage} setShowMessage={setShowMessage} message={message} />

      <ImageBackground source={barnSettingsHero} resizeMode="cover" style={styles.image}>
        <View style={styles.imageOverlay} />
        {/* Spacer pushes the inputs down; adjust the percentage if you like */}
        <View style={styles.topSpacer} />

        <View style={styles.formPanel}>
        <Input
          onChangeValue={setResetKey}
          value={resetKey}
          focusDesign={true}
          placeholderText="Enter 6-digit code"
          keyboardType="numeric"
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />

        <Input
          onChangeValue={setNewPassword}
          value={newPassword}
          isPassword={true}
          focusDesign={true}
          placeholderText="New Password"
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />

        <Button Title="Submit" onPress={handlePasswordResetRequest} />

        <TouchableOpacity
          style={styles.signUpLink}
          onPress={() => navigation.navigate('SignUp')}
        >
          <Text style={[styles.bottomText, { fontFamily: Fonts.regular }]}>
            Don't have an account?
          </Text>
          <Text style={styles.bottomText}> SignUp</Text>
        </TouchableOpacity>
        </View>

      </ImageBackground>
      <MediaBy />

    </KeyboardAwareScrollView>



  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'center',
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
    marginTop: hp('32%'), // adjust so inputs start lower on screen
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
  bottomText: {
    fontSize: hp('2%'),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    color: Colors.neutral1,
    textAlign: 'center',
    marginTop: hp('2%'),
  },
  signUpLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: hp('2%'),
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

export default ResetPasswordScreen;
