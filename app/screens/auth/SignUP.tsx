
import AsyncStorage from '@react-native-async-storage/async-storage';
import CheckBox from '@react-native-community/checkbox';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ImageBackground, Keyboard, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { heightPercentageToDP, heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useDispatch } from 'react-redux';
import { barnSignupHero } from '../../../assets';
import { Button, Input, Loader, MediaBy, Modal } from '../../components';
import { signUp } from '../../redux/features/userSlice';
import { AppDispatch } from '../../redux/store';
import AuthService from '../../services/AuthService';
import { Colors } from '../../theme';
import { Fonts, GoogleIOSKey, GoogleKey, isAndroid15, Screens } from '../../utils';

type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  EmailConfirmation: { email: string };
};
type SignUpScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SignUp'>;
type Props = {
  navigation: SignUpScreenNavigationProp;
};
function SignUp({ navigation }: Props): React.JSX.Element {

  const dispatch = useDispatch<AppDispatch>();
  const [email, setEmail] = useState('');
  const [firstname, setfirstname] = useState('');
  const [lastname, setlastname] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [firstnameError, setfirstnameError] = useState('');
  const [lastnameError, setlastnameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loader, setLoader] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [isPolicyChecked, setIsPolicyChecked] = useState(false);
  const [showPolicyCheck, setShowPolicyCheck] = useState(true);


  const validateEmail = (email: string) => {
    const emailRegEx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegEx.test(email);
  };
  const validatePassword = (password: string) => {
    return password.length >= 6;
  };
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: GoogleKey,
      iosClientId: GoogleIOSKey,

      offlineAccess: true,
    });
  }, []);
  useEffect(() => {
    const initialize = async () => {
      try {
        const value = await AsyncStorage.getItem('policyAgreed');
        if (value === 'true') {
          setIsPolicyChecked(true);
          setShowPolicyCheck(false);
        } else {
          setIsPolicyChecked(false);
          setShowPolicyCheck(true);
        }
      } catch (error) {
        console.error('Error reading policyAgreed from AsyncStorage:', error);
      }
    };
    initialize();
  }, [navigation]);

  const handleSignUp = () => {

    Keyboard.dismiss()
    setLoader(true)
    setEmailError('');
    setfirstnameError('');
    setlastnameError('');
    setPasswordError('');
    let isValid = true;
    let mail = email.toLowerCase()
    if (!validateEmail(mail)) {
      setEmailError('Please enter a valid email address.');
      isValid = false;

    }
    if (firstname === '') {
      setfirstnameError('Enter First name');
      isValid = false;
    }
    if (lastname === '') {
      setlastnameError('Enter Last name');
      isValid = false;
    }
    if (!validatePassword(password)) {
      setPasswordError('Password must be at least 6 characters.');
      isValid = false;
    }
    if (!isValid) {
      setLoader(false)
      return;
    }
    if (!isPolicyChecked) {
      setMessage("3:Please agree to the privacy policy before signing up.");
      setShowMessage(true);
      setLoader(false)

      return;
    }
    const userData = {
      email: mail,
      password,
      firstname,
      lastname,
      navigation,
      setLoader,
      setShowMessage,
      setMessage
    };
    dispatch(signUp(userData))
  };
  const appleSignUp = async () => {
    await AuthService.appleSignIn(
      isPolicyChecked,
      navigation,
      setLoader,
      setMessage,
      setShowMessage,
      dispatch
    );
  };

  const googleSignUp = async () => {
    await AuthService.googleSignIn(
      isPolicyChecked,
      navigation,
      setLoader,
      setMessage,
      setShowMessage,
      dispatch
    );
  };
  return (
    <ScrollView scrollEnabled={false} style={{ backgroundColor: Colors.secondary3 }}>
      <StatusBar
        barStyle={'light-content'}
        backgroundColor={Colors.secondary3}
      />
      <Loader loading={loader} />
      <Modal visible={showMessage} setShowMessage={setShowMessage} message={message} />

      <ImageBackground source={barnSignupHero} resizeMode="cover" style={styles.image}>
        <View style={styles.imageOverlay} />
        <View style={[styles.formPanel, { marginTop: hp(isAndroid15 ? '4%' : '9%') }]}>
          <Text style={styles.brandTitle}>Join Course Walk</Text>
          <Text style={styles.brandSubtitle}>Build your stable of course notes.</Text>
          <Input focusDesign={true} placeholderText={'Email'} autoCapitalize="none"
            onChangeValue={setEmail} value={email} keyboardType="email-address" />
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

          <Input focusDesign={true} placeholderText={'First Name'} onChangeValue={setfirstname} value={firstname} />
          {firstnameError ? <Text style={styles.errorText}>{firstnameError}</Text> : null}

          <Input focusDesign={true} placeholderText={'Last Name'} onChangeValue={setlastname} value={lastname} />
          {lastnameError ? <Text style={styles.errorText}>{lastnameError}</Text> : null}

          <Input focusDesign={true} placeholderText={'Password'} onChangeValue={setPassword} value={password} isPassword={true} />
          {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}

          {showPolicyCheck && (
            <View style={{ flexDirection: 'row', marginLeft: wp(9), marginTop: hp(1.5), alignItems: 'center' }}>
              <View
                style={{ marginRight: wp(2), backgroundColor: Platform.OS === 'ios' ? Colors.neutral1 : 'transparent', height: hp(4), width: hp(4), alignItems: 'center', justifyContent: 'center', borderRadius: heightPercentageToDP(4) }}
              >
                <CheckBox
                  value={isPolicyChecked}
                  onValueChange={setIsPolicyChecked}
                  tintColors={{ true: Colors.accent, false: '#fff' }}
                />
              </View>
              <Text style={{ color: '#fff', fontSize: hp(2) }}>
                I agree to the{' '}
                <Text
                  onPress={() => navigation.navigate(Screens.PrivacyPolicy, { targetScreen: Screens.PrivacyPolicy })}
                  style={{ textDecorationLine: 'underline', color: Colors.secondary2 }}
                >
                  Privacy Policy
                </Text>
              </Text>
            </View>)}
          <Button onPress={handleSignUp} Title="Sign Up" />

          <View style={{ flexDirection: 'row', marginTop: hp(1), alignSelf: 'center', width: wp(90), alignItems: 'center', justifyContent: 'center' }}>
            <View style={styles.line} />
            <Text style={styles.bottomText}>OR</Text>
            <View style={styles.line} />
          </View>
          {Platform.OS === 'ios' &&
            (<Button
              leftIcon={true}
              onPress={appleSignUp}
              Title="Continue with Apple"
              style={{ marginTop: hp(1) }}
            />)}
          <Button leftIcon={true} onPress={googleSignUp} Title="Continue with Google" />
          <View style={styles.bottomView}>
            <Text style={[styles.bottomText, { marginRight: '2%' }]}>Have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.bottomText}>Login</Text>
            </TouchableOpacity>
          </View>
        </View>
        <MediaBy />
      </ImageBackground>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    color: '#fff',
    width: '90%',
    alignSelf: 'center',
    textAlign: 'center',
  },
  line: {
    flex: 1,              // This makes the line take up all available space
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.55)', // Line color (you can change to any color you prefer)
    marginHorizontal: 10,  // Margin between the text and the line
  },
  orText: {
    fontSize: 16,         // Size of the OR text
    fontWeight: 'bold',   // Styling for the text
    color: '#000',        // Text color
  },
  topText: {
    alignSelf: 'center',
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    marginTop: '10%',
  },
  bottomView: { flexDirection: 'row', textAlign: 'center', alignSelf: 'center', marginTop: '5%', },
  bottomText: {
    fontSize: wp(4.5),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    color: Colors.neutral1,
    alignSelf: 'center',
    textAlign: 'center',
  },
  image: {
    height: hp(100),
    width: wp(100),
    justifyContent: 'center',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  formPanel: {
    width: wp(92),
    alignSelf: 'center',
    marginBottom: hp('2%'),
    paddingVertical: hp(2),
    paddingHorizontal: wp(1),
    borderRadius: hp(3),
    backgroundColor: 'rgba(8, 8, 9, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  brandTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(3),
    width: wp(82),
    alignSelf: 'center',
  },
  brandSubtitle: {
    color: Colors.secondary2,
    fontFamily: Fonts.medium,
    fontSize: hp(1.5),
    width: wp(82),
    alignSelf: 'center',
    marginBottom: hp(1),
  },
  errorText: {
    color: Colors.secondary2,
    alignSelf: 'center',
    fontSize: hp(1.5),
  },
});

export default SignUp;
