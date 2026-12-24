import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';

export function ConnectionBanner({ isConnected }: { isConnected: boolean | null }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isConnected === false) {
      // Use setTimeout to defer state update and avoid synchronous setState warning
      const timeoutId = setTimeout(() => setVisible(false), 5000);
      // Schedule state update in next microtask
      setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(timeoutId);
    }
  }, [isConnected]);

  return (
    <View style={visible ? styles.visible : styles.hidden}>
      <Text style={styles.text}>لا يوجد اتصال بالإنترنت</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  visible: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    backgroundColor: '#ff4d4f',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#cc9a9e',
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: {
    display: 'none',
  },
  text: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
});