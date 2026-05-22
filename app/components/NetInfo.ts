import { useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export function useNetInfo() {
  const [state, setState] = useState<NetInfoState | null>(null);

  useEffect(() => {
    NetInfo.fetch().then(initialState => {
      setState(initialState);
    });

    const unsubscribe = NetInfo.addEventListener(updatedState => {
      setState(updatedState);
    });

    return () => unsubscribe();
  }, []);

  return state;
}
