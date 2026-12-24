import React, { useCallback, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Check, Plus } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { colors, en } from '../theme';
import { useApp } from '../providers/AppProvider';

export function useColors() { const { settings } = useApp(); return { ...colors[settings.dark ? 'dark' : 'light'], accent: settings.accent }; }
type NoticeAction = { label: string; onPress?: () => void; tone?: 'primary' | 'danger' };
type NoticeState = { title: string; message?: string; actions: NoticeAction[] } | null;
export function useNotice() {
  const [notice, setNotice] = useState<NoticeState>(null);
  const notify = useCallback((title: string, message?: string, actions?: NoticeAction[]) => setNotice({ title, message, actions: actions?.length ? actions : [{ label: 'حسنًا', tone: 'primary' }] }), []);
  const dismiss = useCallback(() => setNotice(null), []);
  const dialog = <NoticeDialog notice={notice} dismiss={dismiss}/>;
  return { notify, dialog, dismiss };
}
function NoticeDialog({ notice, dismiss }: { notice: NoticeState; dismiss: () => void }) {
  const c = useColors(); const { settings } = useApp(); const { width } = useWindowDimensions();
  return <Modal transparent visible={Boolean(notice)} animationType="fade" statusBarTranslucent onRequestClose={dismiss}>
    <Pressable onPress={dismiss} style={noticeStyles.scrim}><Pressable onPress={(event) => event.stopPropagation()} style={[noticeStyles.card, { backgroundColor: c.surface, borderColor: c.line, width: Math.min(width - 38, 430) }]}>
      <View style={[noticeStyles.mark, { backgroundColor: c.soft }]}><Check size={19} color={c.accent}/></View>
      {notice ? <Text style={[noticeStyles.title, { color: c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left', writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr' }]}>{t(notice.title, settings.language)}</Text> : null}
      {notice?.message ? <Text style={[noticeStyles.message, { color: c.muted, textAlign: settings.language === 'ar' ? 'right' : 'left', writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr' }]}>{t(notice.message, settings.language)}</Text> : null}
      <View style={noticeStyles.actions}>{notice?.actions.map((action, index) => <Pressable key={`${action.label}-${index}`} accessibilityRole="button" onPress={() => { dismiss(); action.onPress?.(); }} style={({ pressed }) => [noticeStyles.action, { backgroundColor: action.tone === 'danger' ? '#a95148' : index === notice.actions.length - 1 ? c.accent : c.soft, opacity: pressed ? .82 : 1 }]}><Text style={{ color: action.tone === 'danger' || index === notice.actions.length - 1 ? '#fff' : c.ink, fontWeight: '700', fontSize: 13, writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr' }}>{t(action.label, settings.language)}</Text></Pressable>)}</View>
    </Pressable></Pressable>
  </Modal>;
}
export function t(value: string, lang: 'ar' | 'en') { return lang === 'en' ? en[value] || value : value; }
export function TText(props: React.ComponentProps<typeof Text>) { const { settings } = useApp(); const child = typeof props.children === 'string' ? t(props.children, settings.language) : props.children; return <Text {...props} style={[{ writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr' }, props.style]}>{child}</Text>; }

export function Page({ title, subtitle, right, children, scroll = true }: { title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode; scroll?: boolean }) {
  const c = useColors(); const { settings } = useApp();
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}><View style={styles.head}>
    <View style={{ flex: 1 }}><Text style={[styles.title, { color: c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left' }]}>{t(title, settings.language)}</Text>{subtitle ? <Text style={[styles.subtitle, { color: c.muted, textAlign: settings.language === 'ar' ? 'right' : 'left' }]}>{t(subtitle, settings.language)}</Text> : null}</View>{right}
  </View>{scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled"><Animated.View entering={FadeIn.duration(260)} style={styles.content}>{children}</Animated.View></ScrollView> : <Animated.View entering={FadeIn.duration(260)} style={styles.content}>{children}</Animated.View>}</SafeAreaView>;
}
export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) { const c = useColors(); return <View style={[styles.panel, { backgroundColor: c.surface, borderColor: c.line }, style]}>{children}</View>; }
export function Label({ children, muted = false, style }: { children: React.ReactNode; muted?: boolean; style?: StyleProp<TextStyle> }) { const c = useColors(); const { settings } = useApp(); const child = typeof children === 'string' ? t(children, settings.language) : children; return <Text style={[styles.label, { color: muted ? c.muted : c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left' }, style]}>{child}</Text>; }
export function Button({ title, onPress, icon, secondary = false, danger = false, selected = false, style, disabled = false }: { title: string; onPress: () => void; icon?: React.ReactNode; secondary?: boolean; danger?: boolean; selected?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const c = useColors(); const { settings } = useApp(); return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: danger ? '#fff0ed' : secondary ? c.surface : c.accent, borderColor: danger ? '#f2d1cb' : secondary ? c.line : c.accent, opacity: pressed ? .82 : disabled ? .55 : 1 }, selected && { borderWidth: 2, borderColor: c.accent }, style]}>{icon}{title ? <Text style={{ color: danger ? '#aa594f' : secondary ? c.ink : '#fff', fontWeight: '700', fontSize: 13, writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr' }}>{t(title, settings.language)}</Text> : null}</Pressable>;
}
export function BackButton() { const router = useRouter(); const c = useColors(); const { settings } = useApp(); return <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.back, { borderColor: c.line, backgroundColor: c.surface }]}><ArrowLeft size={18} color={c.ink} style={{ transform: [{ scaleX: settings.language === 'ar' ? -1 : 1 }] }}/></Pressable>; }
export function Empty({ title, text, action, onPress }: { title: string; text: string; action?: string; onPress?: () => void }) { const c = useColors(); return <Panel style={styles.empty}><View style={[styles.emptyMark, { backgroundColor: c.soft }]}><Check color={c.accent}/></View><Label>{title}</Label><Label muted style={{ textAlign: 'center' }}>{text}</Label>{action && onPress ? <Button title={action} onPress={onPress} icon={<Plus size={16} color="white"/>}/> : null}</Panel>; }
export function Busy() { const c = useColors(); return <SafeAreaView style={[styles.busy, { backgroundColor: c.bg }]}><ActivityIndicator size="large" color={c.accent}/></SafeAreaView>; }

export function MotionReducedToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  const c = useColors();
  const { settings } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onToggle}
      style={({ pressed }) => [
        styles.motionToggle,
        {
          backgroundColor: enabled ? c.accent : c.surface,
          borderColor: c.line,
          opacity: pressed ? 0.8 : 1
        }
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={[
          styles.motionToggleCircle,
          { backgroundColor: enabled ? '#fff' : c.muted }
        ]}/>
        <Text style={{
          color: enabled ? '#fff' : c.ink,
          fontWeight: '600',
          fontSize: 13,
          writingDirection: settings.language === 'ar' ? 'rtl' : 'ltr'
        }}>
          {settings.language === 'ar' ? 'وضع هادئ' : 'Motion Reduced'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ head: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }, title: { fontSize: 26, fontWeight: '700', letterSpacing: -.4 }, subtitle: { fontSize: 12, marginTop: 3, lineHeight: 18 }, content: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 34, gap: 13 }, panel: { borderWidth: 1, borderRadius: 18, borderCurve: 'continuous', padding: 16, gap: 10 }, label: { fontSize: 13, fontWeight: '600' }, button: { minHeight: 46, borderRadius: 13, borderCurve: 'continuous', borderWidth: 1, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, back: { width: 44, height: 44, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, empty: { alignItems: 'center', paddingVertical: 26 }, emptyMark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, busy: { flex: 1, alignItems: 'center', justifyContent: 'center' }, motionToggle: { minHeight: 40, borderRadius: 12, borderCurve: 'continuous', borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }, motionToggleCircle: { width: 20, height: 20, borderRadius: 10 } });
const noticeStyles = StyleSheet.create({ scrim: { flex: 1, backgroundColor: '#101b1780', alignItems: 'center', justifyContent: 'center', padding: 19 }, card: { borderWidth: 1, borderRadius: 22, padding: 21, gap: 11, shadowColor: '#0c2119', shadowOpacity: .2, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 }, mark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }, title: { fontSize: 17, lineHeight: 25, fontWeight: '700' }, message: { fontSize: 13, lineHeight: 21 }, actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8, marginTop: 5 }, action: { minWidth: 86, minHeight: 42, borderRadius: 13, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' } });
