import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAppStore } from '../store';
import MarketingLandingPage from '../web/pages/Landing';

export default function RootIndex() {
  const sessionRestored = useAppStore((state) => state.sessionRestored);
  const accessToken = useAppStore((state) => state.accessToken);

  if (!sessionRestored) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0d1117', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#dfb7ff" />
      </View>
    );
  }

  // If user is authenticated, route directly to main app tab layout
  if (accessToken) {
    return <Redirect href="/(tabs)" />;
  }

  // Otherwise, render the SEO public marketing landing page
  return <MarketingLandingPage />;
}
