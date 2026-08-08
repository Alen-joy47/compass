import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CompassScreen from './src/screens/CompassScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <CompassScreen />
    </SafeAreaProvider>
  );
}
