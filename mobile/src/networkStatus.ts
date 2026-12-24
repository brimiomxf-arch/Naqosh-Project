import { useEffect, useState } from 'react';
import * as Network from 'expo-network';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    Network.getNetworkStateAsync().then((state) => {
      setIsConnected(state.isConnected ?? null);
    });

    const subscription = Network.addNetworkStateListener((state) => {
      setIsConnected(state.isConnected ?? null);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return { isConnected };
}