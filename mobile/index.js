import { registerRootComponent } from 'expo';
import { ExpoRoot } from 'expo-router';

// This is the entry point for expo-router
export default function App() {
  return <ExpoRoot context={require.context('./src/app')} />;
}

registerRootComponent(App);
