// src/services/AuthService.ts

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { appleAuth } from '@invertase/react-native-apple-authentication';
import { jwtDecode } from 'jwt-decode';
import { BaseUrl, Screens } from '../utils';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppDispatch } from '../redux/store';
import { login } from '../redux/features/userSlice';

export interface SocialUser {
    email: string;
    id: string;
    givenName: string;
    familyName: string;
}

const normalizeGoogleUser = (googleUser: any): SocialUser | null => {
    const profile = googleUser?.user ?? googleUser;
    if (!profile?.email || !profile?.id) {
        return null;
    }

    return {
        email: String(profile.email),
        id: String(profile.id),
        givenName: profile.givenName || profile.name || 'null',
        familyName: profile.familyName || 'null',
    };
};

const getGoogleUserFromResponse = (response: any): SocialUser | null => {
    if (response?.type === 'success') {
        return normalizeGoogleUser(response.data);
    }

    return normalizeGoogleUser(response?.data || response);
};

const getGoogleErrorMessage = (error: any): string => {
    const code = String(error?.code ?? error?.statusCode ?? '');
    const message = String(error?.message ?? '');

    if (code === statusCodes.SIGN_IN_CANCELLED) {
        return '3:Google sign-in was cancelled before it finished.';
    }

    if (code === statusCodes.IN_PROGRESS) {
        return '3:Google sign-in is already in progress.';
    }

    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return '2:Google Play Services is not available or needs to be updated on this phone.';
    }

    if (code === '10' || message.toUpperCase().includes('DEVELOPER_ERROR')) {
        return '2:Google sign-in needs this release SHA-1 registered in Google Console.';
    }

    return '2:Google sign-in could not be completed. Please try again.';
};

export default class AuthService {
    static async socialSignUp(
        user: SocialUser,
        isPolicyChecked: boolean,
        navigation: NativeStackNavigationProp<any>,
        setLoader: (v: boolean) => void,
        setMessage: (msg: string) => void,
        setShowMessage: (v: boolean) => void,
        dispatch: AppDispatch
    ) {
        setLoader(true);

        const myHeaders = new Headers();
        myHeaders.append('Content-Type', 'application/json');

        const loginData = JSON.stringify({
            email: user.email,
            password: user.id,
        });
        const SignUpData = JSON.stringify({
            email: user.email,
            password: user.id,
            firstname: user.givenName || 'null',
            lastname: user.familyName || 'null',
        });
        const requestOptions: RequestInit = {
            method: 'POST',
            headers: myHeaders,
            body: SignUpData,
            redirect: 'follow',
        };

        let config = {
            method: 'post',
            maxBodyLength: Infinity,
            url: BaseUrl + 'users/login',
            headers: {
                'Content-Type': 'application/json',
            },
            data: loginData,
        };
        axios
            .request(config)
            .then(response => {
                const data = {
                    type: 'social',
                    email: user.email,
                    password: user.id,
                    navigation, // Pass the navigation object to the thunk
                    setLoader, // Pass the loader control function to the thunk
                    setMessage,
                    setShowMessage,
                };
                dispatch(login(data as any));
            })
            .catch(error => {
                if (isPolicyChecked) {
                    fetch(BaseUrl + 'users/register', requestOptions)
                        .then(response => response.json())
                        .then(async result => {
                            setLoader(false);
                            if (result.message === 'User already exists') {
                                setMessage(
                                    '2:This email is already registered. Please sign in with the same method you used to sign up (Apple, Google, or Email & Password).',
                                );
                                setShowMessage(true);
                            } else {
                                setMessage('1:User Registered Successfully!');
                                setShowMessage(true);
                                const userWithType = {
                                    ...result.user,
                                    type: 'social',
                                };
                                await AsyncStorage.setItem(
                                    'user',
                                    JSON.stringify(userWithType),
                                );
                                await AsyncStorage.setItem('userToken', result.token);
                                navigation.navigate(Screens.Video, {
                                    targetScreen: Screens.Home,
                                });
                            }
                        })
                        .catch(error => console.error(error));
                } else {
                    setLoader(false);
                    navigation.navigate(Screens.PrivacyPolicy, {
                        targetScreen: Screens.Login,
                        user: user,
                    });
                }
            });

    }

    /** Apple Sign-In flow */
    static async appleSignIn(
        isPolicyChecked: boolean,
        navigation: NativeStackNavigationProp<any>,
        setLoader: (v: boolean) => void,
        setMessage: (msg: string) => void,
        setShowMessage: (v: boolean) => void,
        dispatch: AppDispatch
    ) {

        try {
            const res = await appleAuth.performRequest({
                requestedOperation: appleAuth.Operation.LOGIN,
                requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
            });
            if (!res.identityToken) {
                console.error('No identityToken!');
                return;
            }
            const payload = jwtDecode<{ email?: string }>(res.identityToken);
            if (payload.email) {
                const user = {
                    email: payload?.email,
                    id: res.user,
                    givenName: res.fullName?.familyName || 'null',
                    familyName: res.fullName?.givenName || 'null',
                }
                await this.socialSignUp(
                    user,
                    isPolicyChecked,
                    navigation,
                    setLoader,
                    setMessage,
                    setShowMessage,
                    dispatch
                );
            }
        } catch (err: any) {
            setLoader(false);
            // setMessage(`2:Apple sign-in error: ${err.message}`);
            // setShowMessage(true);
        }




    }

    /** Google Sign-In flow */
    static async googleSignIn(
        isPolicyChecked: boolean,
        navigation: NativeStackNavigationProp<any>,
        setLoader: (v: boolean) => void,
        setMessage: (msg: string) => void,
        setShowMessage: (v: boolean) => void,
        dispatch: AppDispatch
    ) {
        setLoader(true);
        try {
            await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
            const userInfo = await GoogleSignin.signIn();
            let user = getGoogleUserFromResponse(userInfo);

            if (!user) {
                user = normalizeGoogleUser(GoogleSignin.getCurrentUser());
            }

            if (user) {
                await this.socialSignUp(
                    user,
                    isPolicyChecked,
                    navigation,
                    setLoader,
                    setMessage,
                    setShowMessage,
                    dispatch
                );
            } else {
                setLoader(false);
                const message =
                    userInfo?.type === 'cancelled'
                        ? '3:Google sign-in was cancelled before it finished.'
                        : '2:Google did not return account details. Please try again.';
                setMessage(message);
                setShowMessage(true);
            }
            return;
        } catch (error: any) {
            console.error('Google sign-in failed', {
                code: error?.code,
                message: error?.message,
            });
            setLoader(false);
            setMessage(getGoogleErrorMessage(error));
            setShowMessage(true);
        }
    }


}
