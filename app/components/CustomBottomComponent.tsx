// components/CustomBottomSheet.tsx
import React,
{
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    Animated,
    BackHandler,
    Easing,
    Keyboard,
    PanResponder,
    Pressable,
    StyleSheet,
    View,

    LayoutChangeEvent,
    Platform,
} from 'react-native';

import {
    heightPercentageToDP as hp,
    widthPercentageToDP as wp,
} from 'react-native-responsive-screen';

/**
 * Fully responsive Bottom Sheet (no external deps)
 * - Height is percentage-based (responsive by nature)
 * - Corner radius, handle size, paddings scale with screen dp via hp/wp
 * - Keeps mounted by default to avoid flicker on reopen
 */

export type CustomBottomSheetRef = {
    open: () => void;
    close: () => void;
    toggle: () => void;
    isOpen: () => boolean;
};

type Props = {
    /** Portion of the screen height to show (0..1). Example: 0.55 */
    heightRatio?: number;

    /** Alternative to heightRatio: 0..100 (e.g., 55 = 55% height) */
    heightPercent?: number;

    /** Called when the sheet fully closes */
    onClose?: () => void;

    /** Optional controlled mode */
    visible?: boolean;

    /** Dismiss on backdrop press (default true) */
    dismissOnBackdropPress?: boolean;

    /** Allow pan down to close (default true) */
    enablePanDownToClose?: boolean;

    /** Optional custom header/handle area */
    header?: React.ReactNode;

    /** Sheet content */
    children?: React.ReactNode;

    /** Backdrop color */
    backdropColor?: string;

    /** Background color for the sheet */
    backgroundColor?: string;

    /** Keep component mounted when closed to avoid layout races (default true) */
    keepMounted?: boolean;

    /** Corner radius in dp (responsive default = hp(2)) */
    cornerRadiusDp?: number;

    /** Top/Bottom internal padding for content area (dp) */
    contentVerticalPadDp?: number;

    /** Offset the sheet above persistent chrome such as the custom tab bar. */
    bottomOffsetDp?: number;
};

const DEFAULT_HEIGHT_RATIO = 0.55;

const CustomBottomSheet = forwardRef<CustomBottomSheetRef, Props>(
    (
        {
            heightRatio,
            heightPercent,
            onClose,
            visible,
            dismissOnBackdropPress = true,
            enablePanDownToClose = true,
            header,
            children,
            backdropColor = 'rgba(0,0,0,0.4)',
            backgroundColor = '#FFFFFF',
            keepMounted = true,
            cornerRadiusDp = hp(2),          // responsive corner radius
            contentVerticalPadDp = hp(1.5),  // responsive content padding
            bottomOffsetDp = 0,
        },
        ref
    ) => {
        // Resolve effective ratio (responsive by definition)
        const ratio: number = (() => {
            if (typeof heightPercent === 'number') {
                // clamp to 0..1
                return Math.max(0, Math.min(1, heightPercent / 100));
            }
            if (typeof heightRatio === 'number') {
                return Math.max(0, Math.min(1, heightRatio));
            }
            return DEFAULT_HEIGHT_RATIO;
        })();

        // Start far off-screen so nothing "peeks" before layout.
        const translateY = useRef(new Animated.Value(10000)).current;

        const containerHeight = useRef(0);
        const sheetHeight = useRef(0);

        const [internalOpen, setInternalOpen] = useState(false);
        const [measured, setMeasured] = useState(false);
        const [pendingOpen, setPendingOpen] = useState(false); // open requested before measure
        const keyboardVisibleRef = useRef(false);

        const isControlled = typeof visible === 'boolean';
        const openState = isControlled ? !!visible : internalOpen;

        const setOffscreen = useCallback(() => {
            translateY.setValue(sheetHeight.current || 10000);
        }, [translateY]);

        const animateOpen = useCallback(() => {
            if (!measured || sheetHeight.current === 0) {
                // Defer until we know exact height
                setPendingOpen(true);
                if (!isControlled) setInternalOpen(true); // mark open so we render
                return;
            }
            Animated.spring(translateY, {
                toValue: 0,
                tension: 250,
                friction: 30,
                useNativeDriver: true,
            }).start();
            if (!isControlled) setInternalOpen(true);
        }, [isControlled, measured, translateY]);

        const animateClose = useCallback(() => {
            Keyboard.dismiss();
            keyboardVisibleRef.current = false;
            Animated.timing(translateY, {
                toValue: sheetHeight.current || 10000,
                duration: 180,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }).start(() => {
                if (!isControlled) setInternalOpen(false);
                onClose?.();
            });
        }, [isControlled, onClose, translateY]);

        const dismissKeyboardFromSheetTouch = useCallback(() => {
            if (keyboardVisibleRef.current) {
                Keyboard.dismiss();
                keyboardVisibleRef.current = false;
            }
            return false;
        }, []);

        useImperativeHandle(
            ref,
            () => ({
                open: animateOpen,
                close: animateClose,
                toggle: () => (openState ? animateClose() : animateOpen()),
                isOpen: () => !!openState,
            }),
            [animateOpen, animateClose, openState]
        );

        // Controlled prop sync
        useEffect(() => {
            if (!isControlled) return;
            if (visible) animateOpen();
            else if (openState) animateClose();
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [visible]);

        // Android back button closes when open
        useEffect(() => {
            if (!openState) return;
            const sub = BackHandler.addEventListener('hardwareBackPress', () => {
                animateClose();
                return true;
            });
            return () => sub.remove();
        }, [openState, animateClose]);

        useEffect(() => {
            const showSub = Keyboard.addListener('keyboardDidShow', () => {
                keyboardVisibleRef.current = true;
            });
            const hideSub = Keyboard.addListener('keyboardDidHide', () => {
                keyboardVisibleRef.current = false;
            });

            return () => {
                showSub.remove();
                hideSub.remove();
            };
        }, []);

        // Pan to close (threshold scales with height)
        const panResponder = useMemo(
            () =>
                PanResponder.create({
                    onMoveShouldSetPanResponder: (_, g) =>
                        enablePanDownToClose && (g.dy > 2 || Math.abs(g.vy) > 0.1),
                    onPanResponderMove: (_, g) => {
                        const y = Math.max(0, g.dy);
                        translateY.setValue(y);
                    },
                    onPanResponderRelease: (_, g) => {
                        const threshold = sheetHeight.current * 0.22; // ~22% of sheet height
                        const shouldClose = g.dy > threshold || g.vy > 1.15;
                        if (shouldClose) animateClose();
                        else {
                            Animated.spring(translateY, {
                                toValue: 0,
                                tension: 250,
                                friction: 30,
                                useNativeDriver: true,
                            }).start();
                        }
                    },
                }),
            [animateClose, enablePanDownToClose, translateY]
        );

        const onContainerLayout = (e: LayoutChangeEvent) => {
            const wasMeasured = measured;
            containerHeight.current = e.nativeEvent.layout.height;
            sheetHeight.current = Math.round(containerHeight.current * ratio);

            // Keyboard and system inset changes can trigger layout again while the sheet
            // is already open. Keep the sheet anchored instead of pushing it off-screen.
            if (!wasMeasured || hidden) {
                setOffscreen();
            } else if (openState) {
                translateY.setValue(0);
            }

            setMeasured(true);

            if (pendingOpen) {
                setPendingOpen(false);
                requestAnimationFrame(() => {
                    Animated.spring(translateY, {
                        toValue: 0,
                        tension: 250,
                        friction: 30,
                        useNativeDriver: true,
                    }).start();
                });
            }
        };

        // If not keeping mounted and not open/pending, unmount subtree
        if (!keepMounted && !openState && !pendingOpen) return null;

        // Visibility controls when keepMounted = true
        const hidden = !openState && !pendingOpen;
        const rootPointerEvents = hidden ? 'none' : 'auto';
        const backdropOpacity = measured && !hidden ? 1 : 0;

        // When we become hidden (closed), force the sheet off-screen to be safe
        useEffect(() => {
            if (hidden) setOffscreen();
        }, [hidden, setOffscreen]);

        // Responsive handle sizes
        const HANDLE_WIDTH = wp(12);   // ~12% of screen width
        const HANDLE_HEIGHT = hp(0.6); // ~0.6% of screen height
        const HANDLE_RADIUS = HANDLE_HEIGHT / 2;

        return (
            <View
                style={styles.root}
                pointerEvents={rootPointerEvents as any}
                onLayout={onContainerLayout}
            >
                {/* Backdrop */}
                <Pressable
                    style={[StyleSheet.absoluteFill, { backgroundColor: backdropColor, opacity: backdropOpacity }]}
                    onPress={dismissOnBackdropPress ? animateClose : undefined}
                />

                {/* Sheet */}
                <Animated.View
                    style={[
                        styles.sheet,
                        {
                            height: sheetHeight.current || `${ratio * 100}%`,
                            transform: [{ translateY }],
                            borderTopLeftRadius: cornerRadiusDp,
                            borderTopRightRadius: cornerRadiusDp,
                            backgroundColor,
                            opacity: measured ? (hidden ? 0 : 1) : 0,
                            marginBottom: bottomOffsetDp,
                            paddingTop: contentVerticalPadDp,
                            paddingBottom: Platform.OS === 'ios' ? contentVerticalPadDp : Math.max(contentVerticalPadDp, hp(1)),
                        },
                    ]}
                    {...panResponder.panHandlers}
                    onStartShouldSetResponderCapture={dismissKeyboardFromSheetTouch}
                >
                    <SafeAreaView style={styles.safe}>
                        {header ?? (
                            <View style={styles.handleContainer}>
                                <View style={{
                                    width: HANDLE_WIDTH,
                                    height: HANDLE_HEIGHT,
                                    borderRadius: HANDLE_RADIUS,
                                    backgroundColor: 'rgba(0,0,0,0.2)',
                                }}
                                />
                            </View>
                        )}
                        {children}
                    </SafeAreaView>
                </Animated.View>
            </View>
        );
    }
);

const styles = StyleSheet.create({
    root: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
    },
    sheet: {
        overflow: 'hidden',
    },
    safe: { flex: 1 },
    handleContainer: {
        alignItems: 'center',
        paddingTop: hp(1),
        paddingBottom: hp(0.5),
    },
});

export default CustomBottomSheet;
