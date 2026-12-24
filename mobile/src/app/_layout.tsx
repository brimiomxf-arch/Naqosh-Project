import React, { useEffect, useState, Component, ErrorInfo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring } from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ShieldCheck, AlertTriangle } from 'lucide-react-native';
import { AppProvider, useApp } from '../providers/AppProvider';
import { useColors, TText, Button, Busy } from '../components/ui';
import { DraggableFAB } from '../components/DraggableFAB';
import { OnboardingScreens } from '../components/OnboardingScreens';

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', padding: 25 }}>
          <AlertTriangle size={60} color="#ff4d4f" />
          <TText style={{ fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 15 }}>عذراً، حدث خطأ غير متوقع</TText>
          <ScrollView style={{ maxHeight: 150, marginVertical: 15, padding: 10, backgroundColor: '#f5f5f5', borderRadius: 8, width: '100%' }}>
            <TText style={{ fontSize: 12, color: '#ff4d4f' }}>{(this.state.error as Error | string | null)?.toString() || 'خطأ غير معروف'}</TText>
          </ScrollView>
          <Button title="إعادة تشغيل التطبيق" onPress={() => this.setState({ hasError: false, error: null })} />
        </View>
      );
    }
    return this.props.children;
  }
}

function Onboarding({ onAccept }: { onAccept: () => void }) {
  const c = useColors();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(50);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 1000 });
    translateY.value = withSpring(0, { damping: 10 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={[styles.overlay, { backgroundColor: c.bg }]}>
      <Animated.View style={[styles.content, animatedStyle]}>
        <View style={[styles.iconBox, { backgroundColor: c.accent }]}>
          <ShieldCheck size={50} color="white" />
        </View>
        <TText style={{ fontSize: 26, fontWeight: '900', color: c.ink, marginTop: 20 }}>أهلاً بك في نقوش</TText>
        <TText style={{ fontSize: 15, color: c.muted, textAlign: 'center', marginTop: 10 }}>مساعدك المالي الذكي. بياناتك بأمان.</TText>
        <View style={[styles.termsBox, { backgroundColor: c.soft }]}>
          <TText style={{ fontSize: 12, color: c.ink, textAlign: 'right' }}>
            سياسة الخصوصية وشروط الاستخدام
          </TText>
          <Button
            title="الموافقة على جميع الشروط"
            onPress={onAccept}
            style={{ marginTop: 10 }}
          />
        </View>
      </Animated.View>
    </View>
  );
}

function Navigation() {
  const { settings, ready } = useApp();
  const c = useColors();
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('nuqosh.terms.accepted').then((val) => {
      if (val === 'true') setAccepted(true);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const handleAccept = async () => {
    await AsyncStorage.setItem('nuqosh.terms.accepted', 'true');
    setAccepted(true);
  };

  if (loading || !ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center' }}>
        <Busy />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, direction: settings.language === 'ar' ? 'rtl' : 'ltr' }}>
      <StatusBar style="auto" />
      {!accepted ? (
        <OnboardingScreens onAcceptAll={handleAccept} />
      ) : (
        <>
          <Stack screenOptions={{ contentStyle: { backgroundColor: c.bg }, headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="editor" options={{ presentation: 'modal' }} />
          </Stack>
          <DraggableFAB />
        </>
      )}
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <Navigation />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 999, justifyContent: 'center', padding: 25 },
  content: { alignItems: 'center' },
  iconBox: { width: 110, height: 110, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  termsBox: { padding: 20, borderRadius: 15, marginVertical: 25 },
});