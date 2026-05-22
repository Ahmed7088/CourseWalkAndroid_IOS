import { Platform, Alert, Linking, PermissionsAndroid } from 'react-native';
import { check, request, PERMISSIONS, RESULTS, openSettings } from 'react-native-permissions';

// Helper function to open the settings if permissions are blocked
const openAppSettings = () => {
    openSettings().catch(() => Linking.openSettings());
};

export default class PermissionsHelper {
    static async checkGalleryPermission(setShowMessage?: any, setMessage?: any): Promise<boolean> {
        if (Platform.OS === 'android') {
            const isAndroid13OrHigher = Platform.Version >= 33;

            // For Android 13+, use READ_MEDIA_IMAGES, otherwise use READ_EXTERNAL_STORAGE for older versions
            const permission = isAndroid13OrHigher
                ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
                : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

            const result = await PermissionsAndroid.request(permission);

            if (result !== PermissionsAndroid.RESULTS.GRANTED) {
                if (result === PermissionsAndroid.RESULTS.DENIED) {
                    // Alert.alert("Info", 'Gallery access denied. Please enable it in settings.');
                } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
                    // Alert.alert("Info", 'Gallery access is permanently denied. Please enable it in settings.');
                    openAppSettings(); // Open settings to let the user enable permission manually
                }
                return false;
            }

            return true;
        } else {
            // iOS permission logic for gallery
            const result = await check(PERMISSIONS.IOS.PHOTO_LIBRARY);

            if (result === RESULTS.GRANTED) return true;

            if (result === RESULTS.BLOCKED && setShowMessage && setMessage) {
                Alert.alert("Info", 'Gallery access required. Please enable it in settings.');
                return false;
            }

            const reqResult = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
            return reqResult === RESULTS.GRANTED;
        }
    }

    static async checkCameraPermission(setShowMessage?: any, setMessage?: any): Promise<boolean> {
        if (Platform.OS === 'android') {
            const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);

            if (result !== PermissionsAndroid.RESULTS.GRANTED) {
                if (result === PermissionsAndroid.RESULTS.DENIED) {
                    // Alert.alert("Info", 'Camera access denied. Please enable it in settings.');
                } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
                    // Alert.alert("Info", 'Camera access is permanently denied. Please enable it in settings.');
                    openAppSettings(); // Open settings to let the user enable permission manually
                }
                return false;
            }

            return true;
        } else {
            // iOS permission logic for camera
            const result = await check(PERMISSIONS.IOS.CAMERA);

            if (result === RESULTS.GRANTED) return true;

            const reqResult = await request(PERMISSIONS.IOS.CAMERA);

            if (reqResult === RESULTS.BLOCKED || reqResult === RESULTS.DENIED) {
                Alert.alert("Info", 'Camera access required. Please enable it in settings.');
                return false;
            }

            return reqResult === RESULTS.GRANTED;
        }
    }
}
