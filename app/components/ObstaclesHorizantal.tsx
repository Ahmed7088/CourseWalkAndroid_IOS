import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Fonts } from '../utils';
import { Colors } from '../theme';

function ObstaclesHorizontal({ obstacles }) {
    return (
        <View style={styles.table}>

            <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                    <Text style={styles.headerText}>No.</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 2 }]}>
                    <Text style={styles.headerText}>Fence Type</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1.1 }]}>
                    <Text style={styles.headerText}>Strides</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 3 }]}>
                    <Text style={styles.headerText}>Rider Notes</Text>
                </View>
            </View>
            {obstacles?.map((item, i) => (
                <View key={i} style={styles.row}>
                    <View style={[styles.cell, { flex: 1 }]}>
                        <Text style={styles.cellText}>{i + 1}</Text>
                    </View>
                    <View style={[styles.cell, { flex: 2 }]}>
                        <Text style={styles.cellText}>{item.fenceType}</Text>
                    </View>
                    <View style={[styles.cell, { flex: 1 }]}>
                        <Text style={styles.cellText}>{item.strides}</Text>
                    </View>
                    <View style={[styles.cell, { flex: 3 }]}>
                        <Text numberOfLines={2} style={[styles.cellText, styles.wrap]}>
                            {item.riderNotes}
                        </Text>
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    table: {
        width: '100%',
        marginTop: hp(1.5),
        borderRadius: hp(1.6),
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(16, 17, 20, 0.08)',
    },
    row: {
        flexDirection: 'row',
    },
    cell: {
        borderWidth: 0.5,
        borderColor: 'rgba(16, 17, 20, 0.08)',
        paddingVertical: hp(0.8),
        paddingHorizontal: wp(1),
        justifyContent: 'center',
        backgroundColor: Colors.surface,
    },
    headerCell: {
        backgroundColor: Colors.surfaceDeep,
    },
    headerText: {
        fontFamily: Fonts.bold,
        fontWeight: 'bold',

        fontSize: hp(1.5),
        color: Colors.neutral1,
        textAlign: 'center',
    },
    cellText: {
        fontFamily: Fonts.bold,
        fontWeight: 'bold',

        fontSize: hp(1.2),
        color: Colors.ink,
        textAlign: 'center',
    },
    wrap: {
        flexWrap: 'wrap',
        textAlign: 'left',  // optional: makes long notes easier to scan
    },
});

export default ObstaclesHorizontal;


// /**
//  * Sample React Native App
//  * https://github.com/facebook/react-native
//  *
//  * @format
//  */

// import React from 'react';
// import {
//     Alert,
//     Image,
//     StyleSheet,
//     Text,
//     TextInput,
//     TouchableOpacity,
//     View
// } from 'react-native';
// import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
// import { HourseIcon } from '../../assets';
// import { Fonts } from '../utils';
// import { Colors } from '../theme';
// export interface Object {
//     name?: string,
//     status?: string,
//     venue?: string


// }
// export interface CourseObstacle {
//     FenceType?: string,
//     id?: Number,
//     stride?: Number,
//     RiderNotes: string
// }

// export interface inputProps {
//     obstacles: any;
// }

// function ObstaclesHorizantal(props: inputProps): React.JSX.Element {
//     const {
//         obstacles,
//         ...otherProps
//     } = props
//     return (
//         <>
//             <View style={styles?.Container}>
//                 <Text style={[styles?.TextStyle, { width: wp(10), borderLeftWidth: 1, borderBottomWidth: 1 }]}>No.</Text>
//                 <Text style={[styles?.TextStyle, { width: wp(21), borderBottomWidth: 1 }]}>Fence Type</Text>
//                 <Text style={[styles?.TextStyle, { width: wp(14.5), borderBottomWidth: 1 }]}>Strides</Text>
//                 <Text style={[styles?.TextStyle, { width: wp(44.5), borderBottomWidth: 1 }]}>Rider Notes</Text>
//             </View>
//             {
//                 obstacles && obstacles?.map((item: any, index: any) => {
//                     return (
//                         <View style={styles?.SubContainer}>
//                             <Text style={[styles?.SubTextStyle, { width: wp(10), fontFamily: Fonts.bold }]}>{index + 1}</Text>
//                             <Text numberOfLines={1} style={[styles?.SubTextStyle, { width: wp(21) }]}>{item?.fenceType}</Text>
//                             <Text numberOfLines={1} style={[styles?.SubTextStyle, { width: wp(14.5) }]}>{item?.strides}</Text>
//                             <Text numberOfLines={1} style={[styles?.SubTextStyle, { width: wp(44.5) }]}>{item?.riderNotes}</Text>
//                         </View>

//                     )

//                 })
//             }



//         </>

//     );
// }

// const styles = StyleSheet.create({
//     Container: {
//         flexDirection: 'row',
//         justifyContent: 'space-between',
//         marginTop: hp(1)
//     },
//     SubContainer: {
//         flexDirection: 'row',
//         alignItems: 'center',
//     },
//     TextStyle: {
//         fontFamily: Fonts.bold,
//         textAlign: 'center',
//         color: Colors.secondary3,
//         fontSize: hp(1.5),
//         paddingVertical: hp(0.5),
//         borderTopWidth: 1,
//         borderRightWidth: 1
//     },
//     SubTextStyle: {
//         color: 'black',
//         fontSize: hp(1.2),
//         fontFamily: Fonts.bold,
//         textAlign: 'center',
//         borderWidth: 1, padding: wp(1)
//     },


// });

// export default ObstaclesHorizantal;
