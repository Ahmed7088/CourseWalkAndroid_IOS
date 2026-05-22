import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as React from 'react';
import 'react-native-reanimated';
import { PrivacyPolicy, Setting } from '../screens';
import { Screens } from '../utils';
const CourseStackNav = createNativeStackNavigator();

interface AppProps {
  hideSplashScreen: boolean;
}

/**
 * This is the root component of our app.
 * @param {AppProps} props - The props for the `App` component.
 * @returns {JSX.Element} The rendered `App` component.
 */
function CourseStack(props: AppProps) {
  return (
    <CourseStackNav.Navigator>
      <CourseStackNav.Screen
        name={Screens.Setting}
        component={Setting}
        options={{
          headerShown: false,
        }}
      />
      <CourseStackNav.Screen
        options={{ headerShown: false }}
        name={Screens.PrivacyPolicy}
        component={PrivacyPolicy}
      />


    </CourseStackNav.Navigator>
  );
}

export default CourseStack;
