import {
  GoogleSignin
} from '@react-native-google-signin/google-signin';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  ImageBackground,
  Keyboard,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import { useDispatch } from 'react-redux';
import AuthService from '../../services/AuthService';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/AntDesign';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { barnAuthHero } from '../../../assets';
import { Button, Input, Loader, MediaBy, Modal } from '../../components';
import { login } from '../../redux/features/userSlice';
import { AppDispatch } from '../../redux/store';
import { Colors } from '../../theme';
import { Fonts, GoogleIOSKey, GoogleKey, isAndroid15, Screens } from '../../utils';


type RootStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  Home: undefined;
  SignUp: undefined;
};

type LoginScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Login'
>;
type LoginScreenRouteProp = RouteProp<RootStackParamList, 'Login'>;

type Props = {
  navigation: LoginScreenNavigationProp;
  route: LoginScreenRouteProp;
};

function Login({ navigation }: Props): React.JSX.Element {
  const [loader, setLoader] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [isPolicyChecked, setIsPolicyChecked] = useState(false);
  const dispatch = useDispatch<AppDispatch>();


  useEffect(() => {

    const initialize = async () => {
      GoogleSignin.configure({
        webClientId: GoogleKey,
        iosClientId: GoogleIOSKey,

        offlineAccess: true,
      });

      try {
        const value = await AsyncStorage.getItem('policyAgreed');
        if (value === 'true') {
          setIsPolicyChecked(true);
        } else {
          setIsPolicyChecked(false);
        }
      } catch (error) {
        console.error('Error reading policyAgreed from AsyncStorage:', error);
      }
    };

    initialize();

    const backAction = () => {
      if (navigation.isFocused()) {
        BackHandler.exitApp();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => {
      backHandler.remove();
    };
  }, [navigation]);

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



  const validateEmail = (email: string) => {
    const emailRegEx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegEx.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    setEmailError('');
    setPasswordError('');
    let isValid = true;
    let mail = email.toLowerCase();
    if (!validateEmail(mail)) {
      setEmailError('Please enter a valid email address.');
      isValid = false;
    }
    if (!validatePassword(password)) {
      setPasswordError('Password must be at least 6 characters.');
      isValid = false;
    }
    if (!isValid) {
      return;
    }
    const loginData = {
      email: mail,
      password,
      navigation,
      setLoader,
      setShowMessage,
      setMessage,
    };
    dispatch(login(loginData));
  };
  const handleDemoLogin = async () => {


    const loginData = {
      email: '',
      password: '',
      navigation,
      setLoader,
      setShowMessage,
      setMessage,
    };
    dispatch(login(loginData));
  };
  return (
    <View style={{ flex: 1 }}>
      <StatusBar
        barStyle={'light-content'}
        backgroundColor={Colors.secondary3}
      />
      <Loader loading={loader} />
      <Modal
        visible={showMessage}
        setShowMessage={setShowMessage}
        message={message}
      />

      <ImageBackground source={barnAuthHero} resizeMode="cover" style={styles.image}>
        <View style={styles.imageOverlay} />
        <KeyboardAwareScrollView
          enableOnAndroid={true}
          keyboardShouldPersistTaps="handled"
          extraScrollHeight={hp(4)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContainer}>
          <View style={styles.inputView}>
            <Text style={styles.brandTitle}>Course Walk</Text>
            <Text style={styles.brandSubtitle}>Course planning for equestrian teams</Text>
            <Input
              focusDesign={true}
              onChangeValue={setEmail}
              placeholderText={'Email'}
              value={email}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {emailError ? (
              <Text style={styles.errorText}>{emailError}</Text>
            ) : null}
            <Input
              focusDesign={true}
              onChangeValue={setPassword}
              placeholderText={'Password'}
              value={password}
              isPassword={true}
            />
            {passwordError ? (
              <Text style={styles.errorText}>{passwordError}</Text>
            ) : null}
            <Button onPress={handleLogin} Title="Sign in" />
            <View style={{ flexDirection: 'row' }}>

            </View>
            {Platform.OS === 'ios' && (
              <Button
                leftIcon={true}
                onPress={appleSignUp}
                Title="Continue with Apple"
              />)}
            <Button
              leftIcon={true}
              onPress={googleSignUp}
              Title="Continue with Google"
            />


            <TouchableOpacity
              onPress={() => {
                navigation.navigate('ForgotPassword');
              }}>
              <Text style={styles.bottomText}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dontText}
              onPress={() => {
                navigation.navigate(Screens.SignUp);
              }}>
              <Text style={[styles.topText, styles.dontHav]}>
                Don't have an account?{' '}
              </Text>
              <Text style={styles.topText}>SignUp</Text>
            </TouchableOpacity>

          </View>

          {Platform.OS === 'ios' && (<TouchableOpacity
            style={{ flexDirection: 'row', alignSelf: 'center', marginTop: hp(2), justifyContent: 'center' }}
            onPress={handleDemoLogin}>
            <Text style={[styles.bottomText, { color: 'lightgreen', fontSize: hp(2), marginTop: 0, marginRight: wp(2) }]}>
              Demo User
            </Text>
            <Icon name={"login"} size={hp(3)} color={'lightgreen'} />

          </TouchableOpacity>)}
          <MediaBy />
        </KeyboardAwareScrollView>

      </ImageBackground>
    </View>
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
  dontText: {
    flexDirection: 'row',
    alignSelf: 'center',
  },
  dontHav: {
    fontFamily: Fonts.regular,
  },
  btnContainer: {
    marginTop: '3%',
    flexDirection: 'row',

    width: wp('85%'),
    height: hp('5%'),
    alignSelf: 'center',
  },
  topText: {
    alignSelf: 'center',
    color: Colors.neutral1,
    fontSize: hp(2),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    marginTop: hp(1),
  },
  version: {
    marginBottom: hp(7),
    fontFamily: Fonts.regular,
    fontSize: wp(3),
    color: Colors.neutral1,
    textAlign: 'center',
  },
  media: {
    fontFamily: Fonts.regular,
    fontSize: wp(3),
  },
  spowart: {
    textDecorationLine: 'underline',
    fontSize: wp(3),
  },
  linking: {
    flexDirection: 'row',
    marginTop: hp(3),
    alignSelf: 'center',
  },
  bottomText: {
    fontSize: hp(2.5),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    color: Colors.neutral1,
    marginTop: '5%',
    alignSelf: 'center',
    textAlign: 'center',
  },
  inputView: {
    marginTop: hp(isAndroid15 ? 14 : 19),
    width: wp(92),
    alignSelf: 'center',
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
    fontSize: hp(4),
    width: wp(82),
    alignSelf: 'center',
    marginBottom: hp(0.2),
  },
  brandSubtitle: {
    color: Colors.secondary2,
    fontFamily: Fonts.medium,
    fontSize: hp(1.8),
    width: wp(82),
    alignSelf: 'center',
    marginBottom: hp(1.5),
  },
  right: {
    marginRight: '2%',
  },
  image: {

    height: hp(100),
    width: wp(100),
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.46)',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  imageView: {
    marginTop: hp(50),
  },
  errorText: {
    color: Colors.secondary2,
    alignSelf: 'center',
    fontSize: 14,
  },
});

export default Login;

