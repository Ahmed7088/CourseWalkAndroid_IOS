/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useRef, useState } from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import type { CustomBottomSheetRef } from '../components/CustomBottomSheet';

import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import LinearGradient from 'react-native-linear-gradient';
import {
    heightPercentageToDP as hp,
    widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { Colors } from '../theme';
import { Fonts, Screens } from '../utils';
import { Modal, CustomBottomComponent } from '.';
import PermissionsHelper from '../utils/PermissionsHelper'; // adjust path

export interface Props {
    navigation: any;
    bottomSheetRef?: React.MutableRefObject<CustomBottomSheetRef | null>;
    isSkip?: boolean;
    setImage?: (img: any) => void;
    setLoader?: (b: boolean) => void;
}

type BottomSheetOptionProps = {
    icon: string;
    text: string;
    description: string;
    onPress: () => void;
};

const BottomSheetOption = ({
    icon,
    text,
    description,
    onPress,
}: BottomSheetOptionProps) => (
    <TouchableOpacity activeOpacity={0.86} style={styles.optionCard} onPress={onPress}>
        <LinearGradient
            colors={['rgba(247,184,75,0.98)', 'rgba(255,224,163,0.86)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.optionIcon}
        >
            <Icon name={icon} size={hp(3.2)} color={Colors.secondary3} />
        </LinearGradient>
        <Text numberOfLines={1} style={styles.optionTitle}>
            {text}
        </Text>
        <Text numberOfLines={2} style={styles.optionDescription}>
            {description}
        </Text>
    </TouchableOpacity>
);

function Cards(props: Props): React.JSX.Element {
    const { bottomSheetRef, isSkip = false, setImage, navigation, setLoader } = props;

    // If parent didn't pass a ref, use a local one:
    const localRef = useRef<CustomBottomSheetRef>(null);
    const sheetRef =
        (bottomSheetRef as React.MutableRefObject<CustomBottomSheetRef | null>) || localRef;

    const [showMessage, setShowMessage] = useState(false);
    const [message, setMessage] = useState(
        '4:Select Media Type , Would you like to take a photo or record a video?'
    );

    const handleImagePicker = async () => {
        // const permissionGranted = await requestPermissions(true);
        const permissionGranted = await PermissionsHelper.checkGalleryPermission(
            setShowMessage,
            setMessage
        );

        if (!permissionGranted) {
            return;
        }
        sheetRef.current?.close();

        const result = await launchImageLibrary({ mediaType: 'mixed', quality: 0.5 });
        if (result.assets && result.assets.length > 0) {
            setShowMessage && setShowMessage(false);
            setLoader && setLoader(false);
            setImage
                ? setImage(result.assets[0])
                : navigation.navigate(Screens.AddCourse, { image: result.assets[0] });
            sheetRef.current?.close();
        } else {
            setLoader && setLoader(false);
        }
    };

    const handleCameraLaunch = async () => {
        // const permissionGranted = await requestCameraPermissions();
        const permissionGranted = await PermissionsHelper.checkCameraPermission(
            setShowMessage,
            setMessage
        );
        if (!permissionGranted) {
            return;
        }
        setShowMessage(true);
        setMessage('4:Would you like to take a photo or record a video?');
    };

    const launchCameraWithType = (mediaType: 'photo' | 'video' | 'mixed') => {
        sheetRef.current?.close();
        const options: any = {
            mediaType,
            quality: 0.5,
        };
        setTimeout(() => {
            launchCamera(options, response => {
                if (response.assets && response.assets.length > 0) {
                    setShowMessage && setShowMessage(false);
                    setLoader && setLoader(false);
                    sheetRef.current?.close();
                    setImage
                        ? setImage(response.assets[0])
                        : navigation.navigate(Screens.AddCourse, { image: response.assets[0] });
                } else {
                    setLoader && setLoader(false);
                }
            });
        }, 100);
    };

    const heightRatio = isSkip ? 0.56 : 0.48;

    return (
        <CustomBottomComponent
            ref={sheetRef}
            heightRatio={heightRatio}
            dismissOnBackdropPress
            enablePanDownToClose
            onClose={() => { }}
            // header={null} // use default pill handle
            backgroundColor="transparent"
            backdropColor="rgba(0,0,0,0.66)"
            bottomOffsetDp={hp(9.4)}
        >
            <Modal
                type={'4'}
                visible={showMessage}
                setShowMessage={setShowMessage}
                message={message}
                launchCameraWithType={launchCameraWithType}
            />
            <LinearGradient
                colors={['rgba(27,27,29,0.98)', 'rgba(9,9,10,0.99)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.contentContainer}
            >
                <View style={styles.sheetHandle} />
                <View style={styles.headerRow}>
                    <View style={styles.brandBadge}>
                        <Icon name="map-outline" size={hp(3.8)} color={Colors.accent} />
                    </View>
                    <View style={styles.headerCopy}>
                        <Text style={styles.eyebrow}>ADD COURSE</Text>
                        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
                            Choose your course media
                        </Text>
                        <Text style={styles.subtitle}>
                            Capture a fresh course walk, import from the barn gallery, or start with details only.
                        </Text>
                    </View>
                </View>

                <View style={styles.optionRow}>
                    <BottomSheetOption
                        icon="camera-outline"
                        text="Camera"
                        description="Photo or video from your phone"
                        onPress={handleCameraLaunch}
                    />
                    <BottomSheetOption
                        icon="images-outline"
                        text="Gallery"
                        description="Import existing course media"
                        onPress={handleImagePicker}
                    />
                </View>

                {isSkip && (
                    <TouchableOpacity
                        activeOpacity={0.86}
                        onPress={() => {
                            navigation.navigate(Screens.AddCourse, { image: '' });
                            sheetRef.current?.close();
                        }}
                        style={styles.noMediaButton}
                    >
                        <Icon name="document-text-outline" size={hp(2.5)} color={Colors.accent} />
                        <View style={styles.noMediaCopy}>
                            <Text style={styles.noMediaTitle}>Start without media</Text>
                            <Text style={styles.noMediaDescription}>Build a draft and attach media later</Text>
                        </View>
                        <Icon name="chevron-forward" size={hp(2.2)} color="rgba(255,255,255,0.58)" />
                    </TouchableOpacity>
                )}
                <TouchableOpacity activeOpacity={0.75} onPress={() => sheetRef.current?.close()} style={styles.closeButton}>
                    <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
            </LinearGradient>
        </CustomBottomComponent>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: wp(80),
        padding: hp(3),
        backgroundColor: Colors.primary2,
        borderRadius: hp(2),
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: hp(2.5),
        fontWeight: 'bold',
        color: Colors.secondary3,
        marginBottom: hp(2),
    },
    skipbtn: { width: wp(70), height: hp(5), marginTop: hp(2), backgroundColor: Colors.secondary3 },
    btnText: { color: Colors.neutral1 },
    nameText: {
        fontSize: hp(2),
        color: Colors.secondary3,
        marginTop: hp(1),
        fontFamily: Fonts.medium,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    modalButton: {
        padding: hp(1.5),
        width: '45%',
        backgroundColor: Colors.accent,
        alignItems: 'center',
        borderRadius: hp(1),
    },
    modalButtonText: {
        color: Colors.neutral1,
        fontSize: hp(2),
    },
    ImageStyle: {
        width: hp(10),
        height: hp(10),
        alignSelf: 'center',
        borderRadius: hp(5),
        position: 'absolute',
        zIndex: 2,
    },
    bottomSheet: {},
    contentContainer: {
        flex: 1,
        marginHorizontal: wp(3.6),
        marginBottom: hp(1.1),
        paddingHorizontal: wp(4.5),
        paddingTop: hp(1.1),
        paddingBottom: hp(2.2),
        borderRadius: hp(3),
        borderWidth: 1,
        borderColor: 'rgba(247,184,75,0.24)',
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: -12 },
        shadowOpacity: 0.28,
        shadowRadius: 24,
        elevation: 16,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: wp(12),
        height: hp(0.55),
        borderRadius: hp(0.3),
        backgroundColor: 'rgba(255,255,255,0.24)',
        marginBottom: hp(1.5),
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(3),
        marginBottom: hp(2),
    },
    brandBadge: {
        width: hp(7.4),
        height: hp(7.4),
        borderRadius: hp(3.7),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(247,184,75,0.12)',
        borderWidth: 1,
        borderColor: 'rgba(247,184,75,0.35)',
    },
    headerCopy: {
        flex: 1,
    },
    eyebrow: {
        color: Colors.accent,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.35),
        letterSpacing: 0,
        marginBottom: hp(0.35),
    },
    title: {
        color: Colors.neutral1,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(2.65),
        letterSpacing: 0,
    },
    subtitle: {
        color: 'rgba(255,255,255,0.66)',
        fontFamily: Fonts.regular,
        fontSize: hp(1.48),
        lineHeight: hp(2.05),
        marginTop: hp(0.55),
    },
    optionRow: {
        flexDirection: 'row',
        gap: wp(3),
        marginBottom: hp(1.5),
    },
    optionCard: {
        flex: 1,
        minHeight: hp(14.5),
        borderRadius: hp(2.1),
        paddingVertical: hp(1.65),
        paddingHorizontal: wp(3),
        backgroundColor: 'rgba(255,255,255,0.075)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    optionIcon: {
        width: hp(5.6),
        height: hp(5.6),
        borderRadius: hp(2.8),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: hp(1.4),
    },
    optionTitle: {
        color: Colors.neutral1,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(2.02),
        letterSpacing: 0,
    },
    optionDescription: {
        color: 'rgba(255,255,255,0.58)',
        fontFamily: Fonts.regular,
        fontSize: hp(1.32),
        lineHeight: hp(1.78),
        marginTop: hp(0.45),
    },
    noMediaButton: {
        minHeight: hp(7.4),
        borderRadius: hp(2),
        paddingHorizontal: wp(3.5),
        flexDirection: 'row',
        alignItems: 'center',
        gap: wp(3),
        backgroundColor: 'rgba(0,0,0,0.32)',
        borderWidth: 1,
        borderColor: 'rgba(247,184,75,0.28)',
        marginBottom: hp(1.2),
    },
    noMediaCopy: {
        flex: 1,
    },
    noMediaTitle: {
        color: Colors.neutral1,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.78),
        letterSpacing: 0,
    },
    noMediaDescription: {
        color: 'rgba(255,255,255,0.56)',
        fontFamily: Fonts.regular,
        fontSize: hp(1.24),
        marginTop: hp(0.25),
    },
    closeButton: {
        minHeight: hp(4.6),
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeText: {
        color: 'rgba(255,255,255,0.68)',
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.55),
    },
    transparentBackground: {
        backgroundColor: 'transparent',
    },
});

export default Cards;









// /**
//  * Sample React Native App
//  * https://github.com/facebook/react-native
//  *
//  * @format
//  */

// import BottomSheet from '@gorhom/bottom-sheet';
// import React, { useEffect, useMemo, useState } from 'react';
// import {
//     Alert,
//     PermissionsAndroid,
//     Platform,
//     StyleSheet,
//     Text, Image,
//     TouchableOpacity,
//     View
// } from 'react-native';
// import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
// import { check, openSettings, PERMISSIONS, request, RESULTS } from 'react-native-permissions';
// import LinearGradient from 'react-native-linear-gradient';

// import { heightPercentageToDP, heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
// import Icon from 'react-native-vector-icons/Ionicons';
// import { Colors } from '../theme';
// import { Fonts, Screens } from '../utils';
// import { HourseIcon, media } from '../../assets';
// import { Button, Modal } from '.';
// import PermissionsHelper from '../utils/PermissionsHelper'; // adjust path

// export interface Props {
//     navigation: any
//     bottomSheetRef: any
//     isSkip?: boolean
//     setImage?: any
//     setLoader?: any
// }
// function Cards(props: Props): React.JSX.Element {
//     const { bottomSheetRef, isSkip = false, setImage, navigation, setLoader } = props
//     const snapPoints = useMemo(() => ['55%', '55%'], []);
//     const snapPoints1 = useMemo(() => ['65%', '65%'], []);

//     const [showMessage, setShowMessage] = useState(false);
//     const [message, setMessage] = useState('4:Select Media Type , Would you like to take a photo or record a video?');



//     const requestPermissions = async (forCamera = false) => {
//         if (Platform.OS === 'android') {
//             const isAndroid13OrHigher = Platform.Version >= 33;
//             if (!isAndroid13OrHigher) {
//                 await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
//             } else {
//                 await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
//             }
//             if (forCamera) {
//                 const cameraGranted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
//                 if (cameraGranted !== 'granted') {
//                     return false;
//                 }
//             }
//             return true;
//         } else {
//             const galleryResult = await check(PERMISSIONS.IOS.PHOTO_LIBRARY);
//             console.log(galleryResult)
//             if (galleryResult === 'blocked') {
//                 setShowMessage(true);
//                 setMessage('2:Gallery access required. Please enable it in settings.');
//                 return false;
//             }
//             if (galleryResult !== RESULTS.GRANTED) {
//                 await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
//                 return
//             }

//             if (forCamera) {
//                 const cameraResult = await check(PERMISSIONS.IOS.CAMERA);
//                 if (cameraResult !== RESULTS.GRANTED) {
//                     const cameraResponse = await request(PERMISSIONS.IOS.CAMERA);
//                     if (cameraResponse !== RESULTS.GRANTED) {
//                         console.log(cameraResponse)
//                         if (cameraResponse === 'blocked') {
//                             setShowMessage(true);
//                             setMessage('2:Gallery access required. Please enable it in settings.');
//                             return false;
//                         }
//                         return false;
//                     }
//                 }
//             }
//             return true;
//         }
//     };

//     const requestCameraPermissions = async () => {
//         if (Platform.OS === 'android') {
//             const cameraGranted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
//             if (cameraGranted === "never_ask_again") {
//                 setShowMessage(true);
//                 setMessage('7:Camera access required. Please enable it in settings.');
//                 return false;
//             }
//             if (cameraGranted !== RESULTS.GRANTED) {
//                 setShowMessage(true);
//                 setMessage('2:Camera access required. Please enable it in settings.');
//                 return false;
//             }
//             return true;
//         } else {
//             const cameraResult = await check(PERMISSIONS.IOS.CAMERA);
//             if (cameraResult !== RESULTS.GRANTED) {
//                 const cameraResponse = await request(PERMISSIONS.IOS.CAMERA);
//                 if (cameraResponse === RESULTS.BLOCKED || cameraResponse === RESULTS.DENIED) {
//                     setShowMessage(true);
//                     setMessage('2:Camera access required. Please enable it in settings.');
//                     return false;
//                 }
//             }
//             return true;
//         }
//     };

//     const handleImagePicker = async () => {
//         // const permissionGranted = await requestPermissions(true);
//         const permissionGranted = await PermissionsHelper.checkGalleryPermission(setShowMessage, setMessage);

//         if (!permissionGranted) {
//             return;
//         }
//         bottomSheetRef.current.close()

//         const result = await launchImageLibrary({ mediaType: 'mixed', quality: 0.5 });
//         if (result.assets && result.assets.length > 0) {
//             setShowMessage && setShowMessage(false)
//             setLoader && setLoader(false)
//             setImage ? setImage(result.assets[0]) :
//                 navigation.navigate(Screens.AddCourse, { image: result.assets[0] });
//             bottomSheetRef.current?.close();
//         }
//         else {
//             setLoader && setLoader(false);
//         }
//     };
//     const handleCameraLaunch = async () => {
//         // const permissionGranted = await requestCameraPermissions();
//         const permissionGranted = await PermissionsHelper.checkCameraPermission(setShowMessage, setMessage);
//         if (!permissionGranted) {
//             return;
//         }
//         setShowMessage(true)
//         setMessage('4:Would you like to take a photo or record a video?')
//     };

//     const launchCameraWithType = (mediaType) => {
//         bottomSheetRef.current.close()
//         const options = {
//             mediaType: mediaType,
//             quality: 0.5,
//         };
//         // setLoader && setLoader(true)
//         setTimeout(() => {

//             launchCamera(options, (response) => {
//                 if (response.assets && response.assets.length > 0) {
//                     console.log(response)
//                     setShowMessage && setShowMessage(false)
//                     setLoader && setLoader(false);
//                     // Navigate to the AddCourse screen or set the image
//                     bottomSheetRef.current?.close(); // Close the bottom sheet after selecting media

//                     setImage ? setImage(response.assets[0]) :
//                         navigation.navigate(Screens.AddCourse, { image: response.assets[0] });
//                 }
//                 else {
//                     setLoader && setLoader(false);
//                 }
//             });
//         }, 100);
//     };
//     const BottomSheetOption = ({ icon, text, onPress }) => (
//         <View style={{ marginVertical: hp(3), marginTop: hp(11), alignItems: 'center', width: wp(40) }}>
//             <TouchableOpacity style={styles.icon} onPress={onPress}>
//                 {text === 'Media' ? <Image
//                     source={media}
//                     style={styles?.ImageStyle}
//                 /> : <Icon name={icon} size={hp(4.4)} color={Colors.primary4} />}
//             </TouchableOpacity>
//             <Text style={{ fontFamily: Fonts.regular, fontSize: hp(2), color: Colors.secondary3, marginTop: hp(1) }}>{text}</Text>
//         </View>
//     );

//     return (
//         <BottomSheet style={styles.bottomSheet}
//             handleIndicatorStyle={{ display: 'none' }}
//             backgroundStyle={styles.transparentBackground}
//             ref={bottomSheetRef} index={-1}
//             snapPoints={isSkip ? snapPoints1 : snapPoints}
//             enablePanDownToClose={true}
//             enableHandlePanningGesture={false}>
//             <Modal type={'4'} visible={showMessage} setShowMessage={setShowMessage} message={message} launchCameraWithType={launchCameraWithType} />
//             <Image
//                 source={HourseIcon}
//                 style={styles?.ImageStyle}
//             />
//             <LinearGradient colors={['#a6a6a6', Colors.neutral1]} style={[styles.contentContainer, { paddingBottom: hp(isSkip ? 8 : 20) }]}>
//                 <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
//                     <BottomSheetOption icon="play" text="Media" onPress={handleCameraLaunch} />
//                     <BottomSheetOption icon="images-sharp" text="Gallery" onPress={handleImagePicker} />
//                 </View>
//                 {isSkip && <Button Title='Skip' onPress={() => { navigation.navigate(Screens.AddCourse, { image: '' }), bottomSheetRef?.current?.close() }} style={styles.skipbtn} textStyle={styles.btnText} />}
//                 <Button Title='Close' onPress={() => bottomSheetRef?.current?.close()} style={styles.skipbtn} textStyle={styles.btnText} />
//             </LinearGradient>

//         </BottomSheet>
//     );
// }

// const styles = StyleSheet.create({

//     modalContainer: {
//         flex: 1,
//         justifyContent: 'center',
//         alignItems: 'center',
//         backgroundColor: 'rgba(0,0,0,0.5)',
//     },
//     modalContent: {
//         width: wp(80),
//         padding: hp(3),
//         backgroundColor: Colors.primary2,
//         borderRadius: hp(2),
//         alignItems: 'center',
//     },
//     modalTitle: {
//         fontSize: hp(2.5),
//         fontWeight: 'bold',
//         color: Colors.secondary3,
//         marginBottom: hp(2),
//     },
//     skipbtn: { width: wp(70), height: hp(5), marginTop: hp(2), backgroundColor: Colors.secondary3 },
//     btnText: { color: Colors.neutral1 },
//     nameText: {
//         fontSize: hp(2),
//         color: Colors.secondary3,
//         marginTop: hp(1),
//         fontFamily: Fonts.medium,
//     },
//     modalButtons: {
//         flexDirection: 'row',
//         justifyContent: 'space-between',
//         width: '100%',
//     },
//     modalButton: {
//         padding: hp(1.5),
//         width: '45%',
//         backgroundColor: Colors.secondary3,
//         alignItems: 'center',
//         borderRadius: hp(1),
//     },
//     modalButtonText: {
//         color: Colors.neutral1,
//         fontSize: hp(2),
//     },
//     ImageStyle: {
//         width: hp(10),
//         height: hp(10), alignSelf: 'center',
//         borderRadius: hp(5), position: 'absolute', zIndex: 2,
//     },
//     bottomSheet: {
//     },
//     contentContainer: {
//         backgroundColor: Colors.neutral1,
//         alignItems: 'center',
//         justifyContent: 'center',
//         borderTopLeftRadius: hp(2),
//         marginTop: hp(4),
//         paddingBottom: hp(9),
//         borderTopRightRadius: hp(2), height: '100%'
//     },

//     icon: {
//         width: wp(17),
//         height: wp(17),
//         borderRadius: wp(10),
//         alignItems: 'center',
//         justifyContent: 'center',
//         backgroundColor: Colors.secondary3,
//     },
//     transparentBackground: {
//         backgroundColor: 'transparent',
//     },

// });

// export default Cards;
