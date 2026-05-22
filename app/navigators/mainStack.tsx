import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as React from 'react';
import BottomTabs from './tab'; // Assuming this is your tab navigator
import AuthStack from './authStack'; // Your auth stack
import { useDispatch, useSelector } from 'react-redux';
import { loadTokenFromStorage } from '../redux/features/userSlice';
import { AppDispatch, RootState } from '../redux/store';
import { View } from 'react-native';
import { Colors } from '../theme';
import RNBootSplash from 'react-native-bootsplash';
import { Loader } from '../components';

const Stack = createNativeStackNavigator();

function StackNavigator() {
  const dispatch = useDispatch<AppDispatch>();

  const { isAuthenticated, loading } = useSelector((state: RootState) => state.user);

  React.useEffect(() => {
    dispatch(loadTokenFromStorage());
  }, [dispatch]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.secondary3 }}>
        <Loader loading label="Opening Course Walk" />
      </View>
    );
  }

  return (
    <NavigationContainer onReady={() => RNBootSplash.hide({ fade: true })}>
      <Stack.Navigator>
        {isAuthenticated ? (
          <Stack.Screen
            options={{ headerShown: false }}
            name="Home"
            component={BottomTabs}
          />
        ) : (
          <Stack.Screen
            options={{ headerShown: false }}
            name="Auth"
            component={AuthStack}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default StackNavigator;
