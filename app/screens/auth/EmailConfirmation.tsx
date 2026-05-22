import React, { useState } from 'react';
import { ImageBackground, Keyboard, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useDispatch } from 'react-redux';
import { barnSettingsHero } from '../../../assets';
import { Button, Input, Loader, MediaBy, Modal } from '../../components';
import { confirmEmailWithKey, requestEmailConfirmationKey } from '../../redux/features/userSlice';
import { AppDispatch } from '../../redux/store';
import { Colors } from '../../theme';
import { Fonts, Screens } from '../../utils';

function EmailConfirmation({ navigation, route }): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const email = route?.params?.email || '';
  const [emailKey, setEmailKey] = useState('');
  const [loader, setLoader] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);

  const onConfirm = async () => {
    Keyboard.dismiss();
    setLoader(true);
    await dispatch(
      confirmEmailWithKey({
        email,
        emailKey,
        setLoader,
        setMessage,
        setShowMessage,
        navigation,
      }),
    );
  };

  const onResend = async () => {
    Keyboard.dismiss();
    setLoader(true);
    await dispatch(requestEmailConfirmationKey({ email, setLoader, setMessage, setShowMessage }));
  };

  return (
    <KeyboardAwareScrollView
      style={styles.flex}
      contentContainerStyle={styles.contentContainer}
      enableOnAndroid={true}
      keyboardShouldPersistTaps="handled"
      scrollEnabled={false}
      keyboardDismissMode="on-drag"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 50 : 0}
    >
      <StatusBar barStyle="light-content" backgroundColor={Colors.secondary3} />
      <Loader loading={loader} />
      <Modal visible={showMessage} setShowMessage={setShowMessage} message={message} />

      <ImageBackground source={barnSettingsHero} resizeMode="cover" style={styles.image}>
        <View style={styles.imageOverlay} />
        <View style={styles.formPanel}>
          <Text style={styles.brandTitle}>Confirm Email</Text>
          <Text style={styles.brandSubtitle}>Finish securing your Course Walk account.</Text>
          <Text style={styles.infoText}>Enter the email key sent to</Text>
          <Text numberOfLines={1} style={styles.emailText}>{email}</Text>
          <Input
            onChangeValue={setEmailKey}
            value={emailKey}
            focusDesign={true}
            placeholderText="Enter email key"
            returnKeyType="done"
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          <Button Title="Confirm Email" onPress={onConfirm} />
          <TouchableOpacity onPress={onResend}>
            <Text style={styles.bottomText}>Resend Email Key</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.signInLink} onPress={() => navigation.navigate(Screens.Login)}>
            <Text style={styles.bottomText}>Back to Login</Text>
          </TouchableOpacity>
        </View>
        <MediaBy />
      </ImageBackground>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.secondary3 },
  contentContainer: { flexGrow: 1, justifyContent: 'center' },
  image: { width: wp(100), height: hp(100), justifyContent: 'center' },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  formPanel: {
    width: wp(92),
    alignSelf: 'center',
    paddingVertical: hp(2.6),
    paddingHorizontal: wp(1),
    borderRadius: hp(3),
    backgroundColor: 'rgba(8, 8, 9, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  brandTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3.2),
    width: wp(82),
    alignSelf: 'center',
  },
  brandSubtitle: {
    color: Colors.secondary2,
    fontFamily: Fonts.medium,
    fontSize: hp(1.55),
    width: wp(82),
    alignSelf: 'center',
    marginTop: hp(0.6),
    marginBottom: hp(2),
  },
  infoText: {
    color: Colors.neutral1,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    fontSize: hp(1.7),
  },
  emailText: {
    color: Colors.secondary2,
    fontFamily: Fonts.bold,
    textAlign: 'center',
    marginBottom: hp(1),
    paddingHorizontal: wp(7),
    fontSize: hp(1.7),
  },
  bottomText: {
    fontSize: hp('2%'),
    fontFamily: Fonts.bold,
    color: Colors.neutral1,
    textAlign: 'center',
    marginTop: hp('2%'),
  },
  signInLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: hp('1%'),
  },
});

export default EmailConfirmation;
