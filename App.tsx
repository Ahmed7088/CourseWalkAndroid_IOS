import 'react-native-reanimated';
import * as React from 'react';
import Stacks from './app/app';

import RNBootSplash from 'react-native-bootsplash';
import { LogBox } from 'react-native';
import { decode as atob, encode as btoa } from 'base-64';

global.atob = atob;
global.btoa = btoa;
LogBox.ignoreLogs(['Warning: ...']); // Ignore log notification by message
LogBox.ignoreAllLogs(); //Ignore all log notifications
function App() {
  React.useEffect(() => {
    const hideSplash = () => {
      RNBootSplash.hide({ fade: true }).catch(() => undefined);
    };

    hideSplash();
    const fallback = setTimeout(hideSplash, 1200);

    return () => clearTimeout(fallback);
  }, []);

  return <Stacks hideSplashScreen={true} />;
}

export default App;
