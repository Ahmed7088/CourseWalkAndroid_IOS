import AsyncStorage from '@react-native-async-storage/async-storage';
import CheckBox from '@react-native-community/checkbox';
import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { heightPercentageToDP, widthPercentageToDP } from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons'; // Using Ionicons for back icon
import { Button, Loader, Modal } from '../../components';
import { Colors } from '../../theme';
import { BaseUrl, Fonts, Screens } from '../../utils';

const PrivacyPolicyScreen = ({ navigation, route }) => {
    const targetScreen = route?.params?.targetScreen || '';
    const user = route?.params?.user || '';


    const [loader, setLoader] = useState(false);
    const [message, setMessage] = useState('');
    const [showMessage, setShowMessage] = useState(false);
    const [isPolicyChecked, setIsPolicyChecked] = useState(false);
    const [showPolicyCheck, setShowPolicyCheck] = useState(true);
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

    const onBackPress = () => {
        if (targetScreen == Screens.SignUp) {
            navigation.navigate(targetScreen)
        }
        else if (targetScreen == Screens.Login) {
            navigation.navigate(targetScreen)
        }
        else if (targetScreen == Screens.PrivacyPolicy) {
            navigation.goBack()
        }
        else {
            navigation.navigate(Screens.SignUp)

        }
    }
    const googleSignUp = async () => {
        setLoader(true)
        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        const raw = JSON.stringify({
            email: user.email,
            password: user.id,
            firstname: user.givenName || 'null',
            lastname: user.familyName || 'null',
        });
        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: raw,
            redirect: "follow"
        };

        if (isPolicyChecked) {
            fetch(BaseUrl + "users/register", requestOptions)
                .then((response) => response.json())
                .then(async (result) => {
                    setLoader(false)
                    if (result.message === 'User already exists') {
                        setMessage(
                            '2:This email is already registered. Please sign in with the same method you used to sign up (Apple, Google, or Email & Password).',)
                        setShowMessage(true)
                    }
                    else {
                        setMessage('1:User Registered Successfully!')
                        setShowMessage(true)
                        await AsyncStorage.setItem('userToken', result.token);
                        await AsyncStorage.setItem('policyAgreed', 'true');
                        const userWithType = {
                            ...result.user,
                            type: 'social', // or 'email', or any value you want
                        };
                        await AsyncStorage.setItem('user', JSON.stringify(userWithType));
                        navigation.navigate(Screens.Video, { targetScreen: Screens.Home });
                    }


                })
                .catch((error) => setLoader(false)
                    , console.error(error));
        }
        else {
            setMessage("3:Please agree to the privacy policy to continue");
            setShowMessage(true);
            setLoader(false)
            return;
        }
    };
    return (
        <View style={styles.container}>
            <Modal visible={showMessage} setShowMessage={setShowMessage} message={message} />
            <Loader loading={loader} />
            <View style={styles.header}>
                <TouchableOpacity onPress={onBackPress} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color={Colors.neutral1} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Privacy Policy</Text>
            </View>
            <ScrollView contentContainerStyle={styles.scrollContainer}>
                <Text style={styles.subtitle}>Effective Date: March 7, 2025</Text>
                <Text style={styles.subtitle}>Last Updated: April 28, 2025</Text>
                <Text style={[styles.text, { marginTop: heightPercentageToDP(4) }]}>
                    At Course Walk App, we take your privacy seriously and are committed to safeguarding the personal information you provide while using our app. This Privacy Policy explains how we collect, use, and protect your data in connection with our services.
                </Text>

                <Section title="1. Information We Collect">
                    <Text style={styles.text}><Text style={styles.bold}>Camera & Gallery Access:</Text> We request camera access to take new photos and gallery access to select existing images for uploading course images/diagrams and profile pictures.</Text>
                    <Text style={styles.text}><Text style={styles.bold}>Google Sign-In:</Text> If you use Google Sign-In, we collect your email, account ID, and name for authentication.</Text>
                </Section>
                <Section title="2. How We Use Your Information">
                    <Text style={styles.text}>Images are used for course collaboration and profile personalization.</Text>
                    <Text style={styles.text}>Google account info is used only for login and identity verification.</Text>

                </Section>
                <Section title="3. Data Retention and Deletion">
                    <Text style={styles.text}>We retain data only as long as needed.</Text>
                    <Text style={styles.text}>You may delete your account and all related data via the in-app “Delete Account” feature.</Text>

                </Section>
                <Section title="4. Data Security">
                    <Text style={styles.text}>We prioritize the security of your data. Any images you upload or capture are stored securely within the app. We take appropriate technical and organizational measures to protect your data from unauthorized access or disclosure. Your images and data are only used within the app for the purposes described above.</Text>
                </Section>
                <Section title="5. Sharing of Information">
                    <Text style={styles.text}>We do not sell or rent your data.</Text>

                    <Text style={styles.text}>We only share data if legally required or with your consent.</Text>
                </Section>
                <Section title="6. Third-Party Services">
                    <Text style={styles.text}>We use third-party services such as Google Sign-In SDK which may collect limited data under their own policies.</Text>
                </Section>
                <Section title="7. Your Consent">
                    <Text style={styles.text}>By using our services, you agree to the terms in this Privacy Policy.</Text>
                    <Text style={styles.text}>You may withdraw consent anytime through account deletion.</Text>

                </Section>
                <Section title="8. Your Rights">
                    <Text style={styles.text}>You may access, update, or delete your data, and withdraw consent at any time.</Text>
                </Section>
                <Section title="9. Changes to This Privacy Policy">
                    <Text style={styles.text}>We may update this policy. Users will be notified of major changes.</Text>
                </Section>
                <Section title="10. Contact Us">
                    <Text style={styles.text}>Email: courseplan.app@inovat8.com</Text>
                    <Text style={styles.text}>Email: courseplanapp@gmail.com</Text>
                </Section>
                {showPolicyCheck && targetScreen !== Screens.PrivacyPolicy && (
                    <>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: heightPercentageToDP(2), alignSelf: 'center' }}>
                            <CheckBox
                                value={isPolicyChecked}
                                onValueChange={setIsPolicyChecked}
                                tintColors={{ true: Colors.accent, false: Colors.ink }}
                            />
                            <Text style={{ marginLeft: widthPercentageToDP(2), color: Colors.ink, fontFamily: Fonts.medium }}>
                                I agree to the{' '}
                                {(targetScreen === Screens.Login || targetScreen === Screens.SignUp) ? (
                                    <Text style={{ color: Colors.ink, fontFamily: Fonts.medium }}>
                                        Privacy Policy
                                    </Text>
                                ) : (
                                    <Text
                                        onPress={() => navigation.navigate(Screens.PrivacyPolicy)}
                                        style={{ textDecorationLine: 'underline', color: '#00BFFF' }}
                                    >
                                        Privacy Policy
                                    </Text>
                                )}
                            </Text>
                        </View>

                        <Button
                            onPress={googleSignUp}
                            Title="Continue"
                            style={{ backgroundColor: Colors.accent, marginTop: heightPercentageToDP(2) }}
                            textStyle={{ color: Colors.ink }}
                        />
                    </>
                )}
                <View style={{ height: heightPercentageToDP(15) }}></View>
            </ScrollView>
        </View>
    );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {children}
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surfaceMuted,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.secondary3,
        borderBottomLeftRadius: heightPercentageToDP(3),
        borderBottomRightRadius: heightPercentageToDP(3),
    },
    backButton: {
        marginRight: 10,
    },
    headerTitle: {
        fontSize: 18,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',

        textAlign: 'center',
        color: Colors.neutral1,
    },
    scrollContainer: {
        padding: 20,
    },
    title: {
        fontSize: 20,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',

        color: Colors.ink,
        marginTop: 20,
        marginBottom: 30,
    },
    subtitle: {
        fontFamily: Fonts.medium,
        color: Colors.inkMuted,
        marginBottom: 10,
    },
    section: {
        marginTop: 20,
        backgroundColor: Colors.surface,
        borderRadius: heightPercentageToDP(2),
        padding: heightPercentageToDP(1.6),
    },
    sectionTitle: {
        fontFamily: Fonts.bold,
        fontWeight: 'bold',

        color: Colors.ink,
        marginBottom: 6,
    },
    text: {
        fontFamily: Fonts.regular,
        color: Colors.inkMuted,
        marginBottom: 10,
    },
    bold: {
        fontWeight: 'bold',
    },
});

export default PrivacyPolicyScreen;
