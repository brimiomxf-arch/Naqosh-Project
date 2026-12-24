import React, { useState, useRef, useCallback, useEffect, ComponentRef } from 'react';
import { View, StyleSheet, Pressable, Dimensions, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Check, ShieldCheck, AlertTriangle, HelpCircle } from 'lucide-react-native';
import { TText, Button, useColors, Label } from './ui';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getPolicyItems,
  POLICY_META,
  PolicyType,
  isPolicyConsentCurrent,
} from '../legal/legalPolicies';

const { width, height } = Dimensions.get('window');

// ===== LinearProgress Component =====
function LinearProgress({
  current,
  dotsPress,
}: {
  current: number;
  dotsPress?: (index: number) => void;
}) {
  const c = useColors();
  const animProgress = useSharedValue(current);

  useEffect(() => {
    animProgress.value = withTiming(current / 3, { duration: 300 });
  }, [current]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${animProgress.value * 100}%`,
  }));

  return (
    <View style={styles.progressContainer}>
      <Animated.View
        style={[
          styles.progressBar,
          { backgroundColor: c.accent },
          progressStyle,
        ]}
      />
      <View style={styles.dotsContainer}>
        {[0, 1, 2, 3].map((i) => (
          <Pressable key={i} onPress={() => dotsPress?.(i)}>
            <Dot active={i === current} index={i} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Dot({ active, index }: { active: boolean; index: number }) {
  const c = useColors();
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withTiming(active ? 1.3 : 1, { duration: 200 });
  }, [active]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: active ? c.accent : c.line,
  }));

  return <Animated.View style={[styles.dot, style]} />;
}

// ===== Screen Components =====

// Screen 1: Welcome
function Screen1({ onNext }: { onNext: () => void }) {
  const c = useColors();
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(30);

  useEffect(() => {
    scale.value = withTiming(1, { duration: 800 });
    opacity.value = withTiming(1, { duration: 600 });
    translateY.value = withSpring(0, { damping: 15 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={[styles.screen, styles.screen1]}>
      <Animated.View style={[styles.welcomeBox, animatedStyle]}>
        <View
          style={[styles.iconBox, { backgroundColor: c.accent }]}
        >
          <ShieldCheck size={60} color="white" />
        </View>
        <TText style={styles.welcomeTitle}>أهلاً بك في نقوش</TText>
        <TText style={styles.welcomeSubtitle}>
          مساعدك المالي الذكي. بياناتك بأمان.
        </TText>
        <Button title="التالي" onPress={onNext} style={styles.nextBtn} />
      </Animated.View>
    </View>
  );
}

// Screen 2: Privacy Policy (مرحلة العرض)
function Screen2({
  policyType,
  items,
  accepted,
  onAccept,
}: {
  policyType: PolicyType;
  items: readonly string[];
  accepted: boolean;
  onAccept: () => void;
}) {
  const c = useColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // التمرير إلى أول عنصر عند تغير نوع السياسة
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
  }, [policyType]);

  return (
    <View style={styles.screen}>
      <View style={styles.policyContainer}>
        <View style={styles.policyHeader}>
          <ShieldCheck size={32} color={c.accent} />
          <TText style={styles.policyTitle}>
            {policyType === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
          </TText>
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.policyText}
          showsVerticalScrollIndicator={false}
        >
          {items.map((item, index) => (
            <TText
              key={index}
              style={{ color: c.muted, lineHeight: 22, marginBottom: 8 }}
            >
              {item}
            </TText>
          ))}
        </ScrollView>
        <Pressable
          onPress={onAccept}
          style={({ pressed }) => [
            styles.acceptBtn,
            { backgroundColor: pressed ? '#216E5080' : c.accent },
          ]}
        >
          <Check size={20} color="white" />
          <TText style={styles.acceptText}>
            {policyType === 'privacy'
              ? 'وافقت على سياسة الخصوصية'
              : 'وافقت على شروط الاستخدام'}
          </TText>
        </Pressable>
        {accepted && (
          <View style={styles.verifiedBadge}>
            <Check size={16} color="white" />
            <TText style={styles.verifiedText}>تم القبول</TText>
          </View>
        )}
      </View>
    </View>
  );
}

// Screen 4: Final acceptance
interface Screen4Props {
  acceptedAll: boolean;
  onAcceptAll: () => void;
}

function Screen4({ acceptedAll, onAcceptAll }: Screen4Props) {
  const c = useColors();
  const [privacyVersion, setPrivacyVersion] = useState<string | null>(null);
  const [termsVersion, setTermsVersion] = useState<string | null>(null);

  // استرجاع إصدارات السياسات المعتمدة
  useEffect(() => {
    const loadVersions = async () => {
      try {
        const stored = await AsyncStorage.getItem('nuqosh.policy.versions');
        if (stored) {
          const versions = JSON.parse(stored);
          setPrivacyVersion(versions.privacy || null);
          setTermsVersion(versions.terms || null);
        }
      } catch (e) {
        // فشل في استرجاع الإصدارات
      }
    };
    loadVersions();
  }, []);

  const handleAcceptAll = async () => {
    // حفظ إصدارات السياسات المعتمدة
    const versions = {
      privacy: POLICY_META.privacy.version,
      terms: POLICY_META.terms.version,
      privacyDate: POLICY_META.privacy.effectiveDate,
      termsDate: POLICY_META.terms.effectiveDate,
    };
    await AsyncStorage.setItem('nuqosh.policy.versions', JSON.stringify(versions));
    await AsyncStorage.setItem('nuqosh.terms.accepted', 'true');
    onAcceptAll();
  };

  return (
    <View style={styles.screen}>
      <View style={styles.finalContainer}>
        <View style={styles.successBox}>
          <Check size={70} color={c.accent} />
        </View>
        <TText style={styles.finalTitle}>تم الموافقة على جميع الشروط!</TText>
        <TText style={styles.finalSubtitle}>
          جاهز لبدء رحلتك المالية مع نقوش
        </TText>
        <View style={styles.versionInfo}>
          <TText style={styles.versionText}>
            سياسة الخصوصية: إصدار {POLICY_META.privacy.version} (من {POLICY_META.privacy.effectiveDate})
          </TText>
          <TText style={styles.versionText}>
            شروط الاستخدام: إصدار {POLICY_META.terms.version} (من {POLICY_META.terms.effectiveDate})
          </TText>
        </View>
        <Button
          title="بدء التطبيق"
          onPress={handleAcceptAll}
          disabled={!acceptedAll}
          style={!acceptedAll ? styles.disabledBtn : undefined}
        />
      </View>
    </View>
  );
}

// ===== Main Component =====

export function OnboardingScreens({ onAcceptAll }: { onAcceptAll: () => void }) {
  const c = useColors();
  const [screen, setScreen] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // حالة القبول مع التحقق من النسخ الحالية
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // استرجاع حالة القبول الحالية
  useEffect(() => {
    const loadConsentStatus = async () => {
      try {
        const stored = await AsyncStorage.getItem('nuqosh.policy.versions');
        if (stored) {
          const versions = JSON.parse(stored);
          if (isPolicyConsentCurrent(versions)) {
            setAcceptedPrivacy(true);
            setAcceptedTerms(true);
          }
        }
      } catch (e) {
        // فشل في استرجاع الحالة
      }
    };
    loadConsentStatus();
  }, []);

  const handleDotPress = useCallback((index: number) => {
    setScreen(index);
    scrollRef.current?.scrollTo({ x: index * width, y: 0, animated: true });
  }, []);

  const nextScreen = useCallback(() => {
    if (screen < 3) {
      setScreen(screen + 1);
      scrollRef.current?.scrollTo({
        x: (screen + 1) * width,
        y: 0,
        animated: true,
      });
    }
  }, [screen]);

  const prevScreen = useCallback(() => {
    if (screen > 0) {
      setScreen(screen - 1);
      scrollRef.current?.scrollTo({
        x: (screen - 1) * width,
        y: 0,
        animated: true,
      });
    }
  }, [screen]);

  const acceptAll = async () => {
    await AsyncStorage.setItem('nuqosh.terms.accepted', 'true');
    onAcceptAll();
  };

  // الحصول على البنود حسب الشاشة الحالية
  const getPolicyItemsForScreen = (screenIndex: number): PolicyType => {
    if (screenIndex === 1) return 'privacy';
    if (screenIndex === 2) return 'terms';
    return 'privacy';
  };

  const privacyItems = getPolicyItems('privacy');
  const termsItems = getPolicyItems('terms');

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: c.bg }]}
      edges={[]}
    >
      <LinearProgress current={screen} dotsPress={handleDotPress} />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event: { nativeEvent: { contentOffset: { x: number } } }) => {
          setScreen(Math.round(event.nativeEvent.contentOffset.x / width));
        }}
      >
        {/* Screen 1: Welcome */}
        <Screen1 onNext={nextScreen} />

        {/* Screen 2: Privacy Policy - 25 items */}
        <Screen2
          policyType="privacy"
          items={privacyItems}
          accepted={acceptedPrivacy}
          onAccept={() => setAcceptedPrivacy(true)}
        />

        {/* Screen 3: Terms of Use - 25 items */}
        <Screen3
          policyType="terms"
          items={termsItems}
          accepted={acceptedTerms}
          onAccept={() => setAcceptedTerms(true)}
        />

        {/* Screen 4: Final acceptance */}
        <Screen4
          acceptedAll={acceptedPrivacy && acceptedTerms}
          onAcceptAll={acceptAll}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

// Screen 3: Terms of Use
function Screen3({
  policyType,
  items,
  accepted,
  onAccept,
}: {
  policyType: PolicyType;
  items: readonly string[];
  accepted: boolean;
  onAccept: () => void;
}) {
  const c = useColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // التمرير إلى أول عنصر عند تغير نوع السياسة
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
  }, [policyType]);

  return (
    <View style={styles.screen}>
      <View style={styles.policyContainer}>
        <View style={styles.policyHeader}>
          <HelpCircle size={32} color={c.accent} />
          <TText style={styles.policyTitle}>
            {policyType === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
          </TText>
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.policyText}
          showsVerticalScrollIndicator={false}
        >
          {items.map((item, index) => (
            <TText
              key={index}
              style={{ color: c.muted, lineHeight: 22, marginBottom: 8 }}
            >
              {item}
            </TText>
          ))}
        </ScrollView>
        <Pressable
          onPress={onAccept}
          style={({ pressed }) => [
            styles.acceptBtn,
            { backgroundColor: pressed ? '#216E5080' : c.accent },
          ]}
        >
          <Check size={20} color="white" />
          <TText style={styles.acceptText}>
            {policyType === 'privacy'
              ? 'وافقت على سياسة الخصوصية'
              : 'وافقت على شروط الاستخدام'}
          </TText>
        </Pressable>
        {accepted && (
          <View style={styles.verifiedBadge}>
            <Check size={16} color="white" />
            <TText style={styles.verifiedText}>تم القبول</TText>
          </View>
        )}
      </View>
    </View>
  );
}

// Linear gradient component (placeholder)
const LinearGradient = ({
  children,
}: {
  children: React.ReactNode;
}) => <>{children}</>;

const styles = StyleSheet.create({
  container: { flex: 1 },
  screen: { width, height, justifyContent: 'center', alignItems: 'center' },
  screen1: { justifyContent: 'center', alignItems: 'center' },
  screen2: { paddingHorizontal: 20 },
  screen3: { paddingHorizontal: 20 },
  screen4: { justifyContent: 'center', alignItems: 'center' },

  // Welcome Screen
  welcomeBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 28,
    padding: 30,
    maxWidth: 380,
  },
  iconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    color: '#e7eee8',
    marginBottom: 10,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#a4b2a8',
    textAlign: 'center',
    lineHeight: 22,
  },
  nextBtn: { marginTop: 25 },

  // Policy Screens
  policyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
  },
  policyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  policyTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  policyText: {
    maxHeight: 300,
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 15,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 10,
  },
  acceptText: {
    color: 'white',
    fontWeight: '600',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  verifiedText: {
    color: '#88cc8c',
    fontSize: 12,
  },

  // Final Screen
  finalContainer: {
    alignItems: 'center',
    gap: 20,
  },
  successBox: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  finalTitle: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  finalSubtitle: {
    fontSize: 14,
    color: '#a4b2a8',
    textAlign: 'center',
    marginTop: 5,
  },
  versionInfo: {
    alignItems: 'center',
    marginBottom: 10,
  },
  versionText: {
    fontSize: 12,
    color: '#a4b2a8',
    textAlign: 'center',
  },
  disabledBtn: {
    opacity: 0.5,
  },

  // Progress
  progressBar: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    height: 4,
    borderRadius: 2,
  },
  progressContainer: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});