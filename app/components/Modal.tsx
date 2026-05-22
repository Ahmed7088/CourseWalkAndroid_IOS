/*
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Colors } from '../theme';
import { Fonts } from '../utils';
import { handleImagePicker, launchCameraImage } from './mediaUtils';

import { openSettings } from 'react-native-permissions';
import { Button } from '.';

export interface Props {
    message: string,
    visible: boolean,
    type?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13,
    setShowMessage: any,
    launchCameraWithType?: any;
    setImage?: any;
    imageQuality?: number,
    navigation?: any;
    onDelete?: any,
    onEdit?: any,
    onLogout?: any,
    onConfirm?: any
}

type MediaChoiceOptionProps = {
    icon: string;
    label: string;
    description: string;
    onPress: () => void;
};

const MediaChoiceOption = ({ icon, label, description, onPress }: MediaChoiceOptionProps) => (
    <TouchableOpacity activeOpacity={0.86} style={styles.mediaChoiceCard} onPress={onPress}>
        <LinearGradient
            colors={['rgba(247,184,75,0.98)', 'rgba(255,224,163,0.86)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mediaChoiceIcon}
        >
            <Ionicons name={icon} size={hp(3)} color={Colors.secondary3} />
        </LinearGradient>
        <Text style={styles.mediaChoiceTitle}>{label}</Text>
        <Text style={styles.mediaChoiceDescription}>{description}</Text>
    </TouchableOpacity>
);

function messageModal(props: Props): React.JSX.Element {
    const {
        message,
        setImage,
        setShowMessage,
        launchCameraWithType,
        onDelete,
        onEdit,
        onLogout,
        visible,
        onConfirm,
    } = props;

    const me = message?.split(':') || [];
    const inputType = me[0] || '';
    const inputMessage = me[1] || '';
    const isMediaChoice = inputType === '4' || inputType === '6';

    const option1 = () => {
        setShowMessage(false);
        inputType === '6' ? launchCameraImage(setImage) : launchCameraWithType('photo');
    };

    const option2 = () => {
        setShowMessage(false);
        inputType === '6' ? handleImagePicker(setImage) : launchCameraWithType('video');
    };

    return (
        <Modal animationType='fade' transparent={true} visible={visible} onRequestClose={() => setShowMessage(false)}>
            <TouchableWithoutFeedback onPress={() => setShowMessage(false)}>
                <View style={[styles.modalContainer, isMediaChoice && styles.mediaModalContainer]}>
                    <View>
                        <View style={[styles.iconWrapper, isMediaChoice && styles.mediaIconWrapper]}>
                            {isMediaChoice ? (
                                <Ionicons
                                    name={inputType === '4' ? 'camera-outline' : 'images-outline'}
                                    color={Colors.accent}
                                    size={hp(4)}
                                />
                            ) : (
                                <Ionicons
                                    name={inputType === '1' ? 'checkmark-done-circle' : inputType === '2' ? 'close-circle' : 'information-circle-sharp'}
                                    color={inputType === '1' || inputType === '3' ? Colors.success : inputType === '8' || inputType === '9' || inputType === '10' || inputType === '11' ? Colors.accent : Colors.danger}
                                    size={hp(6)}
                                />
                            )}
                        </View>
                        <LinearGradient
                            colors={isMediaChoice ? ['rgba(27,27,29,0.98)', 'rgba(9,9,10,0.99)'] : [Colors.surface, Colors.surfaceMuted]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[styles.modalContent, isMediaChoice && styles.mediaModalContent]}
                        >
                            <Text numberOfLines={3} style={[
                                styles.modalTitle,
                                isMediaChoice && styles.mediaModalTitle,
                                (inputType === '5') && { marginTop: hp(4) },
                            ]}>{
                                inputType === '1' ? 'Success!' :
                                    inputType === '2' ? 'Error!' :
                                        inputType === '3' || inputType === '10' ? 'Info' :
                                            inputType === '4' ? 'Choose capture type' :
                                                inputType === '5' || inputType === '6' ? inputMessage : inputType === '8' ? 'Delete Account & Data' : inputType === '9' ? 'Confirm Logout' : inputType === '11' ? 'Delete Course' : 'Error!'
                            }</Text>
                            {(inputType !== '5' && inputType !== '6') && (
                                <Text numberOfLines={4} style={[styles.messageText, isMediaChoice && styles.mediaMessageText]}>{inputMessage}</Text>
                            )}
                            {(inputType === '4' || inputType === '6') && (
                                <View style={styles.modalButtonsRow}>
                                    <MediaChoiceOption
                                        icon={inputType === '6' ? 'camera-outline' : 'camera-outline'}
                                        label={inputType === '6' ? 'Capture' : 'Photo'}
                                        description={inputType === '6' ? 'Take a fresh profile photo' : 'Capture a still course view'}
                                        onPress={option1}
                                    />
                                    <MediaChoiceOption
                                        icon={inputType === '6' ? 'images-outline' : 'videocam-outline'}
                                        label={inputType === '6' ? 'Upload' : 'Video'}
                                        description={inputType === '6' ? 'Choose from gallery' : 'Record a course walk clip'}
                                        onPress={option2}
                                    />
                                </View>
                            )}
                            {isMediaChoice && (
                                <TouchableOpacity
                                    activeOpacity={0.75}
                                    style={styles.mediaCancelButton}
                                    onPress={() => setShowMessage(false)}
                                >
                                    <Text style={styles.mediaCancelText}>Cancel</Text>
                                </TouchableOpacity>
                            )}
                            {inputType === '5' && (
                                <View style={styles.modalButtonsColumn}>
                                    <Button Title='Edit' textStyle={styles.buttonText} style={styles.btn} onPress={onEdit} />
                                    <Button Title='Delete' textStyle={styles.buttonText} style={styles.btn} onPress={onDelete} />
                                </View>
                            )}
                            {inputType === '7' && (
                                <View style={styles.modalButtonsColumnSmall}>
                                    <Button Title='Open Settings' textStyle={styles.buttonText} style={styles.btn} onPress={() => { setShowMessage(false); openSettings(); }} />
                                </View>
                            )}
                            {(inputType === '8' || inputType === '9' || inputType === '11') && (
                                <View style={styles.modalButtonsColumn}>
                                    <Button Title='Confirm' textStyle={styles.buttonText} style={styles.btn} onPress={() => { setShowMessage(false); (inputType === '8' || inputType === '11' ? onDelete('course') : onLogout()); }} />
                                    <Button Title='Cancel' textStyle={styles.buttonText} style={styles.btn} onPress={() => { setShowMessage(false); }} />
                                </View>
                            )}
                            {(inputType === '10') && (
                                <View style={styles.modalButtonsColumn}>
                                    <Button Title='Confirm' textStyle={styles.buttonText} style={styles.btn} onPress={() => { setShowMessage(false); onConfirm() }} />
                                    <Button Title='Cancel' textStyle={styles.buttonText} style={styles.btn} onPress={() => { setShowMessage(false); }} />
                                </View>
                            )}
                        </LinearGradient>
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.48)',
    },
    mediaModalContainer: {
        backgroundColor: 'rgba(0,0,0,0.72)',
        paddingHorizontal: wp(4),
    },
    modalContent: {
        width: wp(80),
        padding: hp(2),
        backgroundColor: Colors.surface,
        borderRadius: hp(3),
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.72)',
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.28,
        shadowRadius: 26,
        elevation: 12,
    },
    mediaModalContent: {
        width: wp(90),
        paddingHorizontal: wp(4.5),
        paddingTop: hp(5.4),
        paddingBottom: hp(2),
        borderColor: 'rgba(247,184,75,0.28)',
        borderRadius: hp(3),
        backgroundColor: Colors.secondary3,
    },
    iconWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surface,
        borderRadius: hp(5),
        position: 'absolute',
        top: hp(-3.2),
        alignSelf: 'center',
        zIndex: 12
    },
    mediaIconWrapper: {
        width: hp(8),
        height: hp(8),
        borderRadius: hp(4),
        backgroundColor: Colors.secondary3,
        borderWidth: 1,
        borderColor: 'rgba(247,184,75,0.38)',
        top: hp(-4),
    },
    modalTitle: {
        fontSize: hp(2),
        textAlign: 'center',
        marginVertical: hp(1.5),
        marginTop: hp(2),
        fontFamily: Fonts.bold,
        color: Colors.ink,
        width: '100%'
    },
    mediaModalTitle: {
        color: Colors.neutral1,
        fontSize: hp(2.55),
        marginBottom: hp(0.55),
        marginTop: hp(0),
    },
    messageText: {
        fontFamily: Fonts.regular,
        fontSize: hp(2),
        textAlign: 'center',
        color: Colors.inkMuted,

    },
    mediaMessageText: {
        color: 'rgba(255,255,255,0.64)',
        fontSize: hp(1.45),
        lineHeight: hp(2.05),
        paddingHorizontal: wp(3),
    },
    mediaChoiceCard: {
        flex: 1,
        minHeight: hp(14),
        borderRadius: hp(2.1),
        paddingHorizontal: wp(3),
        paddingVertical: hp(1.55),
        backgroundColor: 'rgba(255,255,255,0.075)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    mediaChoiceIcon: {
        width: hp(5.4),
        height: hp(5.4),
        borderRadius: hp(2.7),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: hp(1.25),
    },
    mediaChoiceTitle: {
        color: Colors.neutral1,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.9),
    },
    mediaChoiceDescription: {
        color: 'rgba(255,255,255,0.58)',
        fontFamily: Fonts.regular,
        fontSize: hp(1.24),
        lineHeight: hp(1.72),
        marginTop: hp(0.4),
    },
    modalButtonsRow: {
        flexDirection: 'row',
        width: '100%',
        minHeight: hp(14),
        justifyContent: 'space-between',
        gap: wp(3),
        marginTop: hp(2),
    },
    mediaCancelButton: {
        minHeight: hp(4.4),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: hp(0.8),
    },
    mediaCancelText: {
        color: 'rgba(255,255,255,0.68)',
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.45),
    },
    modalButtonsColumn: {
        flexDirection: 'column',
        height: hp(13),
        width: '100%',
        justifyContent: 'space-evenly'
    },
    modalButtonsColumnSmall: {
        flexDirection: 'column',
        height: hp(8),
        width: '100%',
        justifyContent: 'center'
    },
    btn: {
        width: wp(60),
        height: hp(4),
        alignSelf: 'center',
        backgroundColor: Colors.secondary3
    },
    buttonText: {
        color: Colors.neutral1
    }
});

export default messageModal;
