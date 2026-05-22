// EdgeToEdgeScreen.tsx
import React from 'react';
import { View, StatusBar, ViewProps } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export function EdgeToEdgeProvider({ children }: { children: React.ReactNode }) {
    return <SafeAreaProvider>{children}</SafeAreaProvider>;
}

export function EdgeToEdgeScreen({
    children,
    background = '#FFFFFF',
    barStyle = 'dark-content',
}: ViewProps & { background?: string; barStyle?: 'light-content' | 'dark-content' }) {
    const insets = useSafeAreaInsets();

    return (
        <View style={{ flex: 1, backgroundColor: background }}>
            {/* Keep the system bar transparent and control colors via props */}
            <StatusBar translucent backgroundColor="transparent" barStyle={barStyle} />

            {/* Paint the TOP safe area (status bar) so 14 & 15 look identical */}
            <SafeAreaView edges={['top']} style={{ backgroundColor: background }} />

            {/* Content area */}
            <View style={{ flex: 1 }}>
                {children}
            </View>

            {/* Keep fixed bottom things (tabs/CTA) above the gesture bar */}
            <View style={{ paddingBottom: insets.bottom }} />
        </View>
    );
}
