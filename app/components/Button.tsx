/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
 } from 'react-native';

import { heightPercentageToDP as hp, widthPercentageToDP as wp, } from 'react-native-responsive-screen';
import { Fonts } from '../utils';
import { google, apple } from '../../assets';
import { Colors } from '../theme';

export interface buttonProps {

    Title?: string
    onPress?: Function
    textStyle?: Function
    leftIcon?: boolean
    disabled?: boolean
    style?: any
}

function Input(props: buttonProps): React.JSX.Element {
    const {
        Title,
        onPress,
        style,
        leftIcon = false,
        textStyle, disabled = false
    } = props
    return (
        <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.container, style]}>
            {leftIcon && <Image style={{
                width: wp('5%'),
                height: wp('5%'),
                marginRight: wp('2')
            }}
                resizeMode="contain"
                // source={google} />}
            source={Title==='Continue with Google'?google:apple} />} 

            <Text style={[styles.text, textStyle]}>
                {Title}
            </Text>
        </TouchableOpacity>

    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.accent,
        marginTop: '3%',
        flexDirection: 'row',

        borderRadius: hp(2.8),
        color: Colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        width: wp('85%'),
        height: hp('5.6%'),
        alignSelf: 'center',
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 18,
        elevation: 6,
    },
    text: {
        fontSize: 15,
        fontFamily: Fonts.bold,
        fontWeight:'bold',
        color: Colors.ink,
    }

});

export default Input;
