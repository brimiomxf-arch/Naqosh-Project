import React, { useEffect, useState } from 'react';
import { AppState, Linking, Modal, Pressable, StyleSheet, Switch, TextInput, View, ScrollView, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Paths, Directory, File, writeAsStringAsync, readAsStringAsync } from 'expo-file-system';

function getCacheUri(): string {
  return (Paths as any).cache?.uri ?? (require('expo-file-system') as any).cacheDirectory;
}
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Check, Download, Languages, Moon, Palette, RotateCcw, Trash2, Upload, UserRound, Eye, EyeOff, Sparkles, RefreshCw, Bug } from 'lucide-react-native';
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import Animated, { FadeIn, FadeOut, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Button, Label, Page, Panel, useColors, TText, useNotice, t } from '../../components/ui';
import { useApp, type Note, type Tx } from '../../providers/AppProvider';
import { currencyOptions, palettes } from '../../theme';
import { readAiProviderConfig, removeAiProviderKey, saveAiProviderKey, type AIProvider } from '../../aiKey';
import { deviceFeatures } from '../../device';
import { errorDictionary, type ErrorCode, type TroubleshootingCard } from '../../errors';

export default function SettingsScreen() {
  const { settings, setSettings, trash, restore, exportBackup, importBackup, session, sync } = useApp(); const c = useColors(); const { notify, dialog } = useNotice(); const [trashOpen, setTrashOpen] = useState(false);
  const [aiKey, setAiKey] = useState(''); const [aiKeyPresent, setAiKeyPresent] = useState(false); const [aiProvider, setAiProvider] = useState<AIProvider>('openai'); const [showAiKey, setShowAiKey] = useState(false); const [savingAiKey, setSavingAiKey] = useState(false); const [checkingUpdate, setCheckingUpdate] = useState(false); const [downloadedUpdate, setDownloadedUpdate] = useState(false);
  const [notificationAccess, setNotificationAccess] = useState(false); const [paymentCapture, setPaymentCapture] = useState(false);
  useEffect(() => { readAiProviderConfig().then((value) => { setAiKeyPresent(Boolean(value.key)); setAiProvider(value.provider); }).catch(() => {}); }, []);
  useEffect(() => {
    const native = deviceFeatures; if (!native) return;
    const refresh = async () => { try { const [access, enabled] = await Promise.all([native.hasNotificationAccess(), native.isPaymentCaptureEnabled()]); setNotificationAccess(access); setPaymentCapture(enabled); } catch {} };
    void refresh(); const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh(); }); return () => sub.remove();
  }, []);
  const persistAiKey = async () => { const value = aiKey.trim(); if (!value) { notify('أدخل مفتاحًا', 'الصق مفتاح مزود الذكاء الاصطناعي أولًا.'); return; } setSavingAiKey(true); try { await saveAiProviderKey(value, aiProvider); setAiKey(''); setAiKeyPresent(true); notify('تم الحفظ', 'حُفظ المفتاح بأمان على هذا الجهاز، ولا يدخل في النسخ الاحتياطي أو المزامنة.'); } catch { notify('تعذر الحفظ', 'تحقق من مساحة التخزين الآمنة في الجهاز.'); } finally { setSavingAiKey(false); } };
  const providerKeyUrl = aiProvider === 'openai' ? 'https://platform.openai.com/api-keys' : aiProvider === 'claude' ? 'https://console.anthropic.com/settings/keys' : 'https://aistudio.google.com/apikey';
  const clearAiKey = () => notify('حذف مفتاح الذكاء الاصطناعي؟', 'سيُحذف المفتاح المحفوظ على هذا الجهاز.', [{ label: 'إلغاء' }, { label: 'حذف', tone: 'danger', onPress: async () => { await removeAiProviderKey(); setAiKeyPresent(false); setAiKey(''); } }]);
  const checkForUpdate = async () => { if (!Updates.isEnabled) { notify('التحديثات غير متاحة', 'ثبّت آخر نسخة APK التي تدعم التحديثات، ثم انشر تحديثًا على قناة Expo EAS.'); return; } setCheckingUpdate(true); try { const result = await Updates.checkForUpdateAsync(); if (!result.isAvailable) { notify('التطبيق محدّث', 'لا توجد نسخة أحدث متوافقة حاليًا.'); return; } await Updates.fetchUpdateAsync(); setDownloadedUpdate(true); notify('التحديث جاهز', 'أُنزِل التحديث. أعد تشغيل التطبيق لتطبيقه الآن.', [{ label: 'لاحقًا' }, { label: 'إعادة التشغيل', tone: 'primary', onPress: () => { void Updates.reloadAsync(); } }]); } catch { notify('تعذر التحقق', 'تحقق من اتصال الإنترنت وأن التحديث منشور لقناة هذا الإصدار.'); } finally { setCheckingUpdate(false); } };
  const togglePaymentCapture = async (enabled: boolean) => {
    if (!deviceFeatures) { notify('الميزة على Android', 'التقاط إشعارات الدفع متاح في نسخة Android حاليًا.'); return; }
    setPaymentCapture(enabled); deviceFeatures.setPaymentCaptureEnabled(enabled);
    if (enabled) { const granted = await deviceFeatures.hasNotificationAccess(); setNotificationAccess(granted); if (!granted) { notify('اسمح لنقوش بقراءة إشعارات الدفع', 'سيفلتر التطبيق الرسائل المالية على الجهاز، ولن يحفظ نص الإشعار كاملًا.'); await deviceFeatures.openNotificationSettings(); } }
  };
  const exportFile = async () => { try { const filename = `noqoosh-backup-${new Date().toISOString().slice(0, 10)}.json`; const uri = getCacheUri() + filename; await writeAsStringAsync(uri, exportBackup()); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'نسخة نقوش الاحتياطية' }); else notify('تم التصدير', uri); } catch { notify('تعذر التصدير', 'حاول مرة أخرى.'); } };
  const importFile = async () => { try { const pick = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true }); if (pick.canceled) return; const text = await readAsStringAsync(pick.assets[0].uri); importBackup(text); notify('تم الاسترداد', 'تم استيراد الملاحظات والحركات والإعدادات.'); } catch { notify('تعذر الاسترداد', 'الملف غير صالح أو لا يمكن قراءته.'); } };
  const syncCopy = { local: 'الحفظ على هذا الجهاز', loading: 'جارٍ تحميل بيانات الحساب', saving: 'جارٍ حفظ التغييرات', saved: 'الملاحظات والحركات متزامنة', error: 'تعذرت المزامنة · تحقق من إعداد قاعدة البيانات' }[sync];
  return <Page title="الإعدادات" subtitle="اختر المظهر واللغة والعملة التي تناسبك.">
    <Panel><View style={styles.section}><View style={styles.icon}><UserRound size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>{session?.user.email || 'بدون حساب'}</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{sync !== 'local' ? syncCopy : 'لا توجد حسابات مرتبطة'}</TText></View><Button title={session ? 'الحساب' : 'إنشاء حساب'} secondary onPress={() => router.push('/account')} style={{ minHeight: 38, paddingHorizontal: 10 }}/></View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Moon size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>المظهر</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>فاتح أو مظلم</TText></View><Switch value={settings.dark} onValueChange={(dark) => setSettings({ dark })} trackColor={{ false: '#cfd9d0', true: c.accent }}/></View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><EyeOff size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>إخفاء الأرصدة</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>أخفِ المبالغ في الرئيسية والحركات والتقارير.</TText></View><Switch value={settings.hideBalances} onValueChange={(hideBalances) => setSettings({ hideBalances })} trackColor={{ false: '#cfd9d0', true: c.accent }}/></View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Download size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>تسجيل مصروف من رسالة البنك</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{notificationAccess ? 'إذن إشعارات Android مفعّل' : 'يحتاج إذن إشعارات اختياريًا من Android'}</TText></View><Switch value={paymentCapture} onValueChange={(value) => void togglePaymentCapture(value)} trackColor={{ false: '#cfd9d0', true: c.accent}}/></View><TText style={{ color: c.muted, fontSize: 10, lineHeight: 17 }}>يُحلّل إشعارات الدفع المطابقة على الجهاز فقط. لا تُحفظ الرسالة كاملة؛ راجع الحركة بعد إضافتها.</TText>{deviceFeatures && !notificationAccess && paymentCapture ? <Button title="فتح إذن الإشعارات" secondary onPress={() => void deviceFeatures?.openNotificationSettings()}/> : null}</Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Palette size={18} color={c.accent}/></View><Label>لون التطبيق</Label></View><View style={styles.swatches}>{palettes.map((color) => <Pressable key={color} accessibilityRole="button" accessibilityLabel={`لون ${color}`} onPress={() => setSettings({ accent: color })} style={[styles.swatch, { backgroundColor: color, borderColor: settings.accent === color ? c.ink : c.surface }]}>{settings.accent === color ? <Check size={14} color="white"/> : null}</Pressable>)}</View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Languages size={18} color={c.accent}/></View><Label>اللغة</Label></View><View style={styles.options}>{([{ code: 'ar', label: 'العربية' }, { code: 'en', label: 'English' }] as const).map((item) => <Option key={item.code} title={item.label} selected={settings.language === item.code} onPress={() => setSettings({ language: item.code })}/>)}</View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Sparkles size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>المساعد الذكي العائم</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{aiKeyPresent ? `متصل بـ ${aiProvider === 'openai' ? 'OpenAI' : aiProvider === 'claude' ? 'Claude' : 'Gemini'}` : 'اختر مزودًا وأضف مفتاح API لتفعيله.'}</TText></View></View><View style={styles.options}>{([{ code: 'openai', label: 'OpenAI' }, { code: 'claude', label: 'Claude' }, { code: 'gemini', label: 'Google Gemini' }] as const).map((item) => <Option key={item.code} title={item.label} selected={aiProvider === item.code} onPress={() => setAiProvider(item.code)}/>)}</View><TText style={{ color: c.muted, fontSize: 10, lineHeight: 18 }}>افتح صفحة مفاتيح المطور للمزود، ثم الصق المفتاح هنا. يُحفظ على هذا الجهاز بمخزن آمن. أسئلة المساعد قد ترسل بياناتها المحددة للمزود لإعداد الرد.</TText><Button title="فتح صفحة مفتاح المزود" secondary onPress={() => void Linking.openURL(providerKeyUrl)} style={{ minHeight: 40 }}/><View style={[styles.keyField, { borderColor: c.line, backgroundColor: c.surface }]}><TextInput value={aiKey} onChangeText={setAiKey} placeholder={aiKeyPresent ? 'أدخل مفتاحًا جديدًا للاستبدال' : 'الصق مفتاح API هنا'} placeholderTextColor={c.muted} secureTextEntry={!showAiKey} autoCapitalize="none" autoCorrect={false} style={{ flex: 1, color: c.ink, textAlign: 'left', writingDirection: 'ltr', paddingVertical: 12 }}/><Pressable accessibilityRole="button" accessibilityLabel={showAiKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'} onPress={() => setShowAiKey((v) => !v)} style={{ padding: 8 }}>{showAiKey ? <EyeOff size={18} color={c.muted}/> : <Eye size={18} color={c.muted}/>}</Pressable></View><View style={styles.buttons}><Button title={savingAiKey ? 'جارٍ الحفظ' : 'حفظ المفتاح'} disabled={savingAiKey} onPress={persistAiKey} icon={<Check size={15} color="white"/>} style={{ flex: 1 }}/>{aiKeyPresent ? <Button title="حذف المفتاح" secondary onPress={clearAiKey} style={{ flex: 1 }}/>: null}</View><TText style={{ color: c.muted, fontSize: 9, lineHeight: 16 }}>حساب ChatGPT العادي لا يشارك رصيد API تلقائيًا؛ ربط خطة ChatGPT داخل التطبيقات متاح للتطبيقات المشاركة والمعتمدة فقط.</TText></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><TText style={{ color: c.accent, fontWeight: '800' }}>ر.س</TText></View><View style={{ flex: 1 }}><Label>العملة</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>
          الأسعار المرجعية من البنك المركزي السعودي
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Text style={{ fontSize: 9 }}>· ٣٠ أكتوبر ٢٠٢٦</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={{ fontSize: 10, color: '#666' }}>•</Text>
              <Pressable onPress={() => Linking.openURL('https://saudiservices.cbz.gov.sa')} style={{ padding: 2 }}>
                <Text style={{ fontSize: 9, color: c.accent, textDecorationLine: 'underline' }}>المصدر</Text>
              </Pressable>
            </View>
          </View>
        </TText></View></View><View style={styles.currencyGrid}>{currencyOptions.map((item) => <Option key={item.code} title={item.code} selected={settings.currency === item.code} onPress={() => setSettings({ currency: item.code })}/>)}</View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Download size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>النسخ الاحتياطي</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>صدّر بياناتك أو استرد نسخة سابقة.</TText></View></View><View style={styles.buttons}><Button title="تصدير" secondary icon={<Download size={15} color={c.ink}/>} onPress={exportFile} style={{ flex: 1 }}/><Button title="استرداد" secondary icon={<Upload size={15} color={c.ink}/>} onPress={importFile} style={{ flex: 1 }}/></View></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Bug size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>مركز الشؤون الإصلاحية</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>حلول سريعة للمشكلات الشائعة</TText></View></View>
    <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
      {Object.entries(errorDictionary).map(([code, card]) => (
        <TroubleshootingCardComponent
          key={code}
          code={code as ErrorCode}
          card={card as TroubleshootingCard}
          color={c}
        />
      ))}
      {Object.entries(errorDictionary).length === 0 && (
        <TText style={{ textAlign: 'center', color: c.muted, paddingVertical: 20 }}>لا توجد مشكلات محلية حالياً</TText>
      )}
    </ScrollView>
  </Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><RefreshCw size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>تحديث التطبيق</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>إصدار {Constants.expoConfig?.version || '1.0.0'} · تحقق من التحديثات.</TText></View></View><Button title={checkingUpdate ? 'جارٍ التحقق' : downloadedUpdate ? 'تحقق من تحديث آخر' : 'التحقق من التحديثات'} disabled={checkingUpdate} secondary icon={<RefreshCw size={15} color={c.ink}/>} onPress={checkForUpdate}/></Panel>
    <Panel><View style={styles.section}><View style={styles.icon}><Trash2 size={18} color={c.accent}/></View><View style={{ flex: 1 }}><Label>سلة المهملات</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{trash.length} عنصر · الاستعادة متاحة</TText></View><Button title="عرض" secondary onPress={() => setTrashOpen(true)} style={{ minHeight: 38 }}/></View></Panel>
    <Modal transparent animationType="slide" visible={trashOpen} onRequestClose={() => setTrashOpen(false)}><Pressable style={styles.scrim} onPress={() => setTrashOpen(false)}><Pressable onPress={() => {}} style={[styles.trashSheet, { backgroundColor: c.surface }]}><Label style={{ fontSize: 18 }}>سلة المهملات</Label>{trash.length ? <FlashList data={trash} keyExtractor={(item: any) => item.id} renderItem={({ item }: { item: any }) => { const title = 'title' in item ? item.title : item.name; return <View style={styles.trashRow}><TText numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 12 }}>{title}</TText><Pressable onPress={() => restore(item.id)} style={{ padding: 8 }}><RotateCcw size={17} color={c.accent}/></Pressable></View>; }}/> : <TText style={{ textAlign: 'center', color: c.muted, paddingVertical: 30 }}>السلة فارغة</TText>}<Button title="إغلاق" secondary onPress={() => setTrashOpen(false)}/></Pressable></Pressable></Modal>
    {dialog}
  </Page>;
}
function TroubleshootingCardComponent({ code, card, color }: { code: ErrorCode; card: TroubleshootingCard; color: any }) {
  return (
    <View style={[styles.cardContainer, { backgroundColor: color.surface, borderColor: color.line }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.cardIcon, { backgroundColor: color.soft }]}>
          {card.icon}
        </View>
        <View style={{ flex: 1 }}>
          <TText style={{ color: color.ink, fontWeight: '600' }}>{card.title}</TText>
          <TText style={{ color: color.muted, fontSize: 11, marginTop: 2 }}>{card.description}</TText>
        </View>
      </View>
      {card.solution && (
        <TText style={{ color: color.muted, fontSize: 11, lineHeight: 14, paddingHorizontal: 12, paddingBottom: 8 }}>{card.solution}</TText>
      )}
      {card.action && card.action.length > 0 ? (
        <View style={styles.cardActions}>
          {card.action.map((action, idx) => (
            <Button
              key={idx}
              title={action.label}
              secondary
              disabled={false}
              onPress={action.onPress}
              style={{ flex: 1 }}
              icon={action.icon}
            />
          ))}
        </View>
      ) : (
        <Button
          title={card.actionLabel}
          secondary
          disabled={false}
          onPress={card.onAction}
          style={{ marginTop: 8 }}
        />
      )}
    </View>
  );
}

function Option({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) { const c = useColors(); return <Pressable onPress={onPress} style={[styles.option, { backgroundColor: selected ? c.soft : c.surface, borderColor: selected ? c.accent : c.line }]}><TText style={{ color: selected ? c.accent : c.ink, fontSize: 11, fontWeight: selected ? '700' : '500' }}>{title}</TText>{selected ? <Check size={14} color={c.accent}/> : null}</Pressable>; }
const styles = StyleSheet.create({ section: { flexDirection: 'row', alignItems: 'center', gap: 10 }, icon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#e9f1e8', alignItems: 'center', justifyContent: 'center' }, swatches: { flexDirection: 'row', gap: 11, flexWrap: 'wrap', paddingTop: 5 }, swatch: { width: 31, height: 31, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, options: { flexDirection: 'row', gap: 8 }, option: { minHeight: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, currencyGrid: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' }, buttons: { flexDirection: 'row', gap: 9 }, keyField: { minHeight: 48, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }, scrim: { flex: 1, backgroundColor: '#00000080', justifyContent: 'center', alignItems: 'center' }, trashSheet: { height: '70%', borderTopLeftRadius: 23, borderTopRightRadius: 23, padding: 20, gap: 14 }, trashRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5ece4' }, cardContainer: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 }, cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, cardIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, cardActions: { flexDirection: 'row', gap: 8, marginTop: 4 } });
