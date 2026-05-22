// utils/authUtils.ts
import axios from 'axios';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const handleGoogleAuth = async ({
    BaseUrl,
    dispatch,
    login,
    signUp,
    navigation,
    setLoader,
    setMessage,
    setShowMessage,
    isPolicyChecked,
    Screens,
    isLogin,
}: {
    BaseUrl: string;
    dispatch: any;
    login: any;
    signUp: any;
    navigation: any;
    setLoader: (val: boolean) => void;
    setMessage: (val: string) => void;
    setShowMessage: (val: boolean) => void;
    isPolicyChecked: boolean;
    Screens: any;
    isLogin: boolean;
}) => {
    try {
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn();
        const user = userInfo.data?.user;

        if (!user) return;

        setLoader(true);

        const loginPayload = {
            email: user.email,
            password: user.id,
        };

        const userData = {
            type: 'social',
            email: user.email,
            password: user.id,
            firstname: user.givenName || 'null',
            lastname: user.familyName || 'null',
            navigation,
            setLoader,
        };

        try {
            const response = await axios.post(`${BaseUrl}users/login`, loginPayload, {
                headers: { 'Content-Type': 'application/json' },
            });

            // Successful login
            dispatch(login({ ...userData }));
        } catch (error: any) {
            if (!isLogin && isPolicyChecked) {
                // User not found: register
                const registerResponse = await fetch(`${BaseUrl}users/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userData),
                });

                const result = await registerResponse.json();
                setMessage('1:User Registered Successfully! Please log in to continue.');
                setShowMessage(true);
                await AsyncStorage.setItem('userToken', result.token);
                navigation.navigate(Screens.Video, { targetScreen: Screens.Home });
            } else {
                Alert.alert('Please agree to the Privacy Policy to continue.');
                navigation.navigate(Screens.PrivacyPolicy, { targetScreen: Screens.SignUp, user });
            }
        }
    } catch (error: any) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
            console.log('User cancelled Google sign-in');
        } else if (error.code === statusCodes.IN_PROGRESS) {
            console.log('Google sign-in is in progress');
        } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
            console.log('Google Play Services not available');
        } else {
            console.error('Google Sign-In error:', error);
        }
        setLoader(false);
    }
};
