import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RNBootSplash from 'react-native-bootsplash';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { EdgeToEdgeScreen } from './components/EdgeToEdgeScreen';
import AppNavigator from './navigators/mainStack';
import store from './redux/store';
import { Colors } from './theme';

interface AppProps {
  hideSplashScreen: boolean;
}

/**
 * This is the root component of our app.
 * @param {AppProps} props - The props for the `App` component.
 * @returns {JSX.Element} The rendered `App` component.
 */
function App(props: AppProps) {
  useEffect(() => {
    RNBootSplash.hide({ fade: true }).catch(() => undefined);
  }, []);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Provider store={store}>
          {/* <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: 'transparent' }}> */}
          <EdgeToEdgeScreen background={Colors.secondary3} barStyle="light-content">

            <AppNavigator />
          </EdgeToEdgeScreen>
        </Provider>
      </GestureHandlerRootView>
    </SafeAreaProvider >
  );
}

export default App;
