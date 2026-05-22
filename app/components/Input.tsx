import React, { useState } from 'react';
import {
    StyleSheet,
    TextInput,
    TextInputProps,
    View,
    TouchableOpacity,
    ViewStyle,
} from 'react-native';
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Fonts } from '../utils';
import { Colors } from '../theme';
import Icon from 'react-native-vector-icons/Ionicons'; // Assuming you are using Ionicons

export interface InputProps extends TextInputProps {
    placeholderText?: string;
    multiLine?: boolean;
    focusDesign?: boolean;
    onChangeValue?: (text: string) => void;
    value?: string;
    style?: ViewStyle;
    isPassword?: boolean; // New prop to indicate if it's a password field
}

function Input(props: InputProps): React.JSX.Element {

    const [isFocused, setIsFocused] = useState(false); // State to track focus
    const [isPasswordVisible, setIsPasswordVisible] = useState(false); // State to toggle password visibility

    const {
        focusDesign = false,
        placeholderText,
        multiLine,
        onChangeValue,
        value,
        style,
        isPassword = false, // Defaults to false
        ...TextInputProps
    } = props;

    return (
        <View style={styles.inputWrapper}>
            <TextInput
                value={value}
                onChangeText={(text) => onChangeValue && onChangeValue(text)}
                multiline={multiLine ? true : false}
                numberOfLines={multiLine ? 4 : 1}
                placeholder={placeholderText}
                placeholderTextColor={Colors.neutral3}
                onFocus={() => setIsFocused(true)}   // Set focus state to true
                onBlur={() => setIsFocused(false)}   // Set focus state to false
                style={[
                    styles.inputContainer,
                    style,
                    multiLine && { height: hp(13), borderRadius: multiLine ? hp(2) : hp(3.5) },
                    {
                        backgroundColor: focusDesign
                            ? isFocused
                                ? Colors.glassStrong
                                : 'rgba(255, 255, 255, 0.24)'
                            : Colors.surfaceMuted,
                        borderColor: isFocused ? Colors.accent : 'rgba(16, 17, 20, 0.08)',
                    } // Change color on focus
                ]}
                secureTextEntry={isPassword && !isPasswordVisible} // Hide/Show password based on visibility state
                {...TextInputProps}
            />
            {isPassword && (
                <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setIsPasswordVisible(!isPasswordVisible)} // Toggle password visibility
                >
                    <Icon
                        name={isPasswordVisible ? 'eye' : 'eye-off'} // Toggle between eye and eye-off icon
                        size={24}
                        color={Colors.inkMuted}
                    />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        width: wp('85%'),
        alignSelf: 'center',
        marginTop: hp('1.2%'),
    },
    inputContainer: {
        borderRadius: hp(2.5),
        paddingLeft: wp('5%'),
        paddingRight: wp('12%'),
        color: Colors.ink,
        width: wp('85%'), // Adjust width to allow space for the eye icon
        height: hp('7%'),
        fontFamily: Fonts.regular,
        borderWidth: 1,
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 2,
    },
    eyeIcon: {
        position: 'absolute',
        right: wp('5%'), // Position the eye icon inside the TextInput field
    },
});

export default Input;
