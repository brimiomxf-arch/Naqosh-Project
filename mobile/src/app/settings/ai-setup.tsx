import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput, Pressable, Text } from 'react-native';
import { Check, Eye, EyeOff, Download, RefreshCw, BookOpen, Shield, AlertCircle } from 'lucide-react-native';
import { Page, Panel, Button, Label, useColors, useNotice, t } from '../../components/ui';
import { readAiProviderConfig, removeAiProviderKey, saveAiProviderKey, type AIProvider } from '../../aiKey';
import { Linking } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

export default function AiSetupSettings() {
  const c = useColors();
  const { notify } = useNotice();
  const [aiKey, setAiKey] = useState('');
  const [aiKeyPresent, setAiKeyPresent] = useState(false);
  const [aiProvider, setAiProvider] = useState<AIProvider>('openai');
  const [showAiKey, setShowAiKey] = useState(false);
  const [savingAiKey, setSavingAiKey] = useState(false);

  useEffect(() => {
    readAiProviderConfig()
      .then((value) => {
        setAiKeyPresent(Boolean(value.key));
        setAiProvider(value.provider);
      })
      .catch(() => {});
  }, []);

  const providerKeyUrl =
    aiProvider === 'openai'
      ? 'https://platform.openai.com/api-keys'
      : aiProvider === 'claude'
      ? 'https://console.anthropic.com/settings/keys'
      : 'https://aistudio.google.com/apikey';

  const persistAiKey = async () => {
    const value = aiKey.trim();
    if (!value) {
      notify('أدخل مفتاحًا', 'الصق مفتاح مزود الذكاء الاصطناعي أولًا.');
      return;
    }

    setSavingAiKey(true);
    try {
      await saveAiProviderKey(value, aiProvider);
      setAiKey('');
      setAiKeyPresent(true);
      notify('تم الحفظ', 'حُفظ المفتاح بأمان على هذا الجهاز، ولا يدخل في النسخ الاحتياطي أو المزامنة.');
    } catch {
      notify('تعذر الحفظ', 'تحقق من مساحة التخزين الآمنة في الجهاز.');
    } finally {
      setSavingAiKey(false);
    }
  };

  const clearAiKey = async () => {
    const confirmed = window.confirm ? await new Promise<boolean>((resolve) => {
      // لا دعم مباشر للـ confirm، نستخدم notify مع زر الحذف مباشرة
      resolve(window.confirm('حذف مفتاح الذكاء الاصناعي؟'));
    }).catch(() => false) : false;

    if (!confirmed) {
      notify('تم إلغاء العملية', 'لم يتم حذف المفتاح.');
      return;
    }

    try {
      await removeAiProviderKey();
      setAiKeyPresent(false);
      setAiKey('');
      notify('تم الحذف', 'حُذف المفتاح المحفوظ بنجاح.');
    } catch {
      notify('خطأ في الحذف', 'تعذر حذف المفتاح. حاول مرة أخرى.');
    }
  };

  const openProviderPage = () => {
    Linking.openURL(providerKeyUrl);
  };

  const providers = [
    { code: 'openai' as AIProvider, label: 'OpenAI' },
    { code: 'claude' as AIProvider, label: 'Claude' },
    { code: 'gemini' as AIProvider, label: 'Google Gemini' },
  ];

  return (
    <Page title="إعدادات الذكاء الاصطناعي" subtitle="تفعيل المساعد الذكي العائد">
      <ScrollView contentContainerStyle={{ gap: 16, padding: 8 }}>
        {/* حالة الاتصال */}
        <Panel style={styles.section}>
          <View style={styles.row}>
            <Shield size={18} color={c.accent} />
            <Text style={{ color: c.ink, fontSize: 14, marginLeft: 8 }}>
              {aiKeyPresent ? 'متصل بـ' : 'غير مُفعّل'}
            </Text>
          </View>
          {aiKeyPresent && (
            <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>
              مزود: {aiProvider === 'openai' ? 'OpenAI' : aiProvider === 'claude' ? 'Claude' : 'Google Gemini'}
            </Text>
          )}
        </Panel>

        {/* اختيار مزود الخدمة */}
        <Panel style={styles.section}>
          <Label>مزود الذكاء الاصطناعي</Label>
          <View style={styles.options}>
            {providers.map((item) => (
              <Button
                key={item.code}
                title={item.label}
                secondary
                selected={aiProvider === item.code}
                onPress={() => setAiProvider(item.code)}
                style={{ flex: 1, minHeight: 36 }}
              />
            ))}
          </View>
        </Panel>

        {/* رابط صفحة المفاتيح */}
        <Panel style={styles.section}>
          <Button
            title="فتح صفحة مفتاح المزود"
            secondary
            icon={<BookOpen size={15} color={c.ink} />}
            onPress={openProviderPage}
            style={{ width: '100%', height: 44 }}
          />
        </Panel>

        {/* إدخال المفتاح */}
        <Panel style={styles.section}>
          <Label>مفتاح API</Label>
          <View style={[styles.keyField, { borderColor: c.line, backgroundColor: c.surface }]}>
            <TextInput
              value={aiKey}
              onChangeText={setAiKey}
              placeholder={aiKeyPresent ? 'أدخل مفتاحًا جديدًا للاستبدال' : 'الصق مفتاح API هنا'}
              placeholderTextColor={c.muted}
              secureTextEntry={!showAiKey}
              autoCapitalize="none"
              autoCorrect={false}
              style={{ flex: 1, color: c.ink, textAlign: 'left', writingDirection: 'ltr', paddingVertical: 12 }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showAiKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
              onPress={() => setShowAiKey((v) => !v)}
              style={{ padding: 8 }}
            >
              {showAiKey ? <EyeOff size={18} color={c.muted} /> : <Eye size={18} color={c.muted} />}
            </Pressable>
          </View>

          <View style={styles.buttons}>
            <Button
              title={savingAiKey ? 'جارٍ الحفظ...' : 'حفظ المفتاح'}
              disabled={savingAiKey}
              onPress={persistAiKey}
              icon={<Check size={15} color="white" />}
              style={{ flex: 1 }}
            />
            {aiKeyPresent && (
              <Button
                title="حذف المفتاح"
                secondary
                onPress={() => {
                  setAiKeyPresent(false);
                  setAiKey('');
                  removeAiProviderKey();
                  notify('تم الحذف', 'حُذف المفتاح المحفوظ بنجاح.');
                }}
                style={{ flex: 1 }}
              />
            )}
          </View>

          <Text style={{ color: c.muted, fontSize: 11, lineHeight: 14, marginTop: 8 }}>
            حساب ChatGPT العادي لا يشارك رصيد API تلقائيًا؛ ربط خطة ChatGPT داخل التطبيقات متاح للتطبيقات المشاركة والمعتمدة فقط.
          </Text>
        </Panel>

        {/* تعليمات إضافية */}
        <Panel style={styles.section}>
          <Label>ملاحظات مهمة</Label>
          <Text style={{ color: c.muted, fontSize: 12, lineHeight: 16, marginTop: 4 }}>
            • المفتاح يُحفظ على الجهاز بمخزن آمن ولا يُرسل إلى الخوادم
            {'\n'}• يمكنك تغيير المزود في أي وقت
            {'\n'}• احفظ نسخة احتياطية قبل تغيير المزود
          </Text>
        </Panel>

        {/* فحص التحديثات */}
        <Panel style={styles.section}>
          <Button
            title="تحقق من تحديثات المزود"
            secondary
            icon={<RefreshCw size={15} color={c.ink} />}
            onPress={() => {
              notify('لم يتم تنفيذ هذا الإجراء', 'هذا مجرد زر إرشادي');
            }}
            style={{ width: '100%', height: 44 }}
          />
        </Panel>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  options: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  keyField: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  buttons: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 8,
  },
});