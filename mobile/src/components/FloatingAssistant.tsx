import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Bot, Send, Sparkles, X, FileText, Clipboard } from 'lucide-react-native';
import { useApp, transactionCategories, BankExpenseDraft } from '../providers/AppProvider';
import { useColors, TText, Button } from './ui';
import { readAiProviderConfig, type AIProvider } from '../aiKey';
import { askProvider, type ChatMessage } from '../ai';
import { currencyOptions } from '../theme';
import { ConnectionBanner } from './ConnectionBanner';
import { useNetworkStatus } from '../networkStatus';

const providerNames: Record<AIProvider, string> = { openai: 'OpenAI', claude: 'Claude', gemini: 'Gemini' };
type Action = { type: 'transaction'; direction: 'income' | 'expense'; name: string; amount: number; category?: string; wallet?: string } | { type: 'note'; title: string; body: string };
type Message = ChatMessage & { action?: Action; saved?: boolean };
const starters = ['كم صرفت هذا الشهر؟', 'لخّص ملاحظاتي الأخيرة', 'سجّل مصروف ٣٥ ريال قهوة', 'ما هي ميزاني الشهرية؟', 'أضف دينًا جديدًا', 'سجل هدف ادخار', 'ما هي معاملاتي الأخيرة؟', 'خلاصة أهدافي', 'سجّل مصروف من رسالة بنك'];// suggestions for AI features

function hideBalancesInText(text: string, hideBalances: boolean): string {
  if (!hideBalances) return text;
  return text.replace(/([\d,]+\.?\d*)\s*(?:(SAR|ريال|USD|دولار|EUR|يورو|GBP|البندون)|(?=\s*[ريال]|$))/gi, '••••');
}

export function FloatingAssistant() {
  const [connectionStatus, setConnectionStatus] = useState<boolean | null>(null);
  const { isConnected } = useNetworkStatus();

  useEffect(() => {
    if (isConnected === false) {
      // Use setTimeout to defer state update and avoid synchronous setState warning
      setTimeout(() => setConnectionStatus(false), 0);
    } else if (isConnected === true) {
      setTimeout(() => setConnectionStatus(true), 0);
    }
  }, [isConnected]);

  useEffect(() => {
    if (connectionStatus === false) {
      const timer = setTimeout(() => setConnectionStatus(null), 5000);
      return () => clearTimeout(timer);
    } else if (connectionStatus === true) {
      const timer = setTimeout(() => setConnectionStatus(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [connectionStatus]);

  const { transactions, notes, debts, goals, budgets, settings, addTransaction, saveNote, createExpenseFromBankMessage } = useApp();
  const c = useColors();
  const [visible, setVisible] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const totals = useMemo(() => ({ income: transactions.filter((tx) => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0), expenses: transactions.filter((tx) => tx.amount < 0).reduce((sum, tx) => sum + Math.abs(tx.amount), 0) }), [transactions]);
  const maskedIncome = settings.hideBalances ? '••••' : totals.income.toString();
  const maskedExpenses = settings.hideBalances ? '••••' : totals.expenses.toString();

  const [bankMessageText, setBankMessageText] = useState('');

  const handleCreateExpenseFromBankMessage = async (text: string = bankMessageText) => {
    if (!text.trim()) return;
    try {
      const draft: BankExpenseDraft = { text, currency: settings.currency, wallet: 'بنك' };
      const result = await createExpenseFromBankMessage(draft);
      if (result.ok) {
        setBankMessageText('');
        setMessages((items) => [...items, { role: 'assistant', content: `✅ تم إنشاء المصروف بنجاح (المعرف: ${result.id}).${settings.hideBalances ? '' : '\nهل تريد إضافة تفاصيل أخرى؟'}` }]);
      } else {
        setMessages((items) => [...items, { role: 'assistant', content: '⚠️ تعذر تحليل رسالة البنك. تأكد من وجود مبلغ في الرسالة.' }]);
      }
    } catch (e) {
      setMessages((items) => [...items, { role: 'assistant', content: '❌ حدث خطأ أثناء إنشاء المصروف.' }]);
    }
  };

  const send = async (text = input) => {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setInput(''); setBusy(true);
    const next = [...messages, { role: 'user' as const, content: prompt }]; setMessages(next);
    try {
      const config = await readAiProviderConfig();
      if (!config.key) { setMessages((items) => [...items, { role: 'assistant', content: 'لربط المساعد، اختر OpenAI أو Claude أو Gemini وأضف مفتاح API من الإعدادات. مفاتيح الربط تحفظ على جهازك فقط.' }]); setBusy(false); return; }
      const isRecordingRequest = /سجّل|سجل|أضف|اضف|أنشئ|انشئ|احفظ|create|add|record/i.test(prompt);
      const asksMoney = !isRecordingRequest && /صرف|مصروف|مصاريف|نفقات|دخل|راتب|ميزاني|دين|ديون|ادخار|حرك|حساب|محفظ|spent|expense|income|budget|debt|saving|transaction|wallet|balance/i.test(prompt);
      const asksNotes = /ملاحظ|ملاحظة|فكرة|اجتماع|لخّص|لخص|تلخيص|summari[sz]|meeting|note/i.test(prompt);
      const asksDebts = /دين|ديون|مستحق|قرض|debt|loan|owe/i.test(prompt);
      const asksGoals = /هدف|أهداف|ادخار|saving|goal/i.test(prompt);
      const asksBudget = /ميزاني|حد الإنفاق|budget|spending limit/i.test(prompt);
      const txContext = asksMoney ? transactions.filter((tx) => tx.cat !== 'تحويل').slice(0, 40).map((tx) => {
        const amountTxt = settings.hideBalances ? '••••' : `${tx.amount}`;
        return `${new Date(tx.createdAt).toLocaleDateString(settings.language === 'ar' ? 'ar-SA' : 'en-US')} | ${tx.name} | ${tx.cat} | ${amountTxt} | ${tx.wallet}`;
      }).join('\n') : 'لم تُرسل الحركات؛ السؤال لا يحتاجها.';
      const noteContext = asksNotes ? notes.slice(0, 20).map((note) => `${new Date(note.createdAt).toLocaleDateString(settings.language === 'ar' ? 'ar-SA' : 'en-US')} | ${note.type} | ${note.title} | ${note.body}`).join('\n') : 'لم تُرسل الملاحظات؛ السؤال لا يحتاجها.';
      const budgetContext = asksBudget ? budgets.map((budget) => `${budget.category}: limit ${budget.limit}`).join(', ') || 'لا توجد ميزانيات محددة' : 'لم تُرسل الميزانيات؛ السؤال لا يحتاجها.';
      const debtContext = asksDebts ? debts.map((debt) => `${debt.person}: ${debt.direction} ${debt.amount}, due ${debt.dueDate}`).join('\n') || 'لا توجد ديون مسجلة' : 'لم تُرسل بيانات الديون؛ السؤال لا يحتاجها.';
      const goalContext = asksGoals ? goals.map((goal) => `${goal.name}: ${goal.saved} / ${goal.target}`).join('\n') || 'لا توجد أهداف ادخار' : 'لم تُرسل الأهداف؛ السؤال لا يحتاجها.';
      const system = `أنت مساعد نقوش المالي والشخصي. أجب بلغة المستخدم (${settings.language === 'ar' ? 'العربية' : 'English'}). اعتمد على البيانات التالية فقط عند السؤال عن حساب المستخدم، وقل بوضوح إذا لم تتوفر البيانات. لا تخترع أرقامًا أو تواريخ. أعد JSON صالحًا فقط بشكل {"reply":"...","action":null}. إذا طلب بوضوح تسجيل دخل أو مصروف وكانت بيانات الاسم والمبلغ واضحة، ضع action بالشكل {"type":"transaction","direction":"income أو expense","name":"...","amount":رقم,"category":"...","wallet":"..."}، والعملة المفترضة عملة التطبيق ${settings.currency}. إذا طلب ملاحظة وكانت الفكرة واضحة، ضع action بالشكل {"type":"note","title":"...","body":"..."}. إذا نقصت بيانات مهمة، اسأل عنها وضع action=null. لا تضع إجراءً للأسئلة العادية. لا تقل إنك حفظت قبل موافقة المستخدم. ${asksMoney ? [maskedIncome, maskedExpenses].join('/') : ''}
الحركات الحديثة:
${txContext || 'لا توجد حركات'}
الملاحظات:
${noteContext || 'لا توجد ملاحظات'}
الميزانيات: ${budgetContext}
الديون:
${debtContext}
الأهداف:
${goalContext}`;
      const answer = await askProvider(config.provider, config.key, system, next);
      let content = answer; let action: Action | undefined;
      try { const parsed = JSON.parse(answer.match(/\{[\s\S]*\}/)?.[0] || 'null') as { reply?: string; action?: Action | null } | null; if (parsed) { content = parsed.reply || answer; action = parsed.action || undefined; if (action?.type === 'transaction' && (!action.name?.trim() || !Number.isFinite(action.amount) || action.amount <= 0)) action = undefined; if (action?.type === 'note' && (!action.title?.trim() || !action.body?.trim())) action = undefined; } } catch { /* Show non-JSON provider responses as plain text. */ }
      setMessages((items) => [...items, { role: 'assistant', content, action }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'تعذر الاتصال. تحقق من المفتاح والإنترنت.';
      setMessages((items) => [...items, { role: 'assistant', content: message }]);
    } finally { setBusy(false); }
  };

  const confirmAction = async (index: number) => {
    const message = messages[index]; const action = message?.action;
    if (!action || message.saved) return;
    try {
      if (action.type === 'transaction') {
        const rate = currencyOptions.find((item) => item.code === settings.currency)?.rate || 1;
        const category = action.direction === 'income' ? 'دخل' : transactionCategories.find((item) => item === action.category) || action.category || transactionCategories[0];
        addTransaction({ name: action.name.trim(), cat: category, amount: (action.direction === 'income' ? 1 : -1) * action.amount * rate, wallet: action.wallet || 'نقدي' });
      } else await saveNote({ title: action.title.trim(), body: action.body.trim(), type: 'نص' });
      setMessages((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, saved: true } : row));
    } catch { setMessages((items) => [...items, { role: 'assistant', content: 'تعذر الحفظ الآن. حاول مرة أخرى.' }]); }
  };

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="المساعد الذكي" onPress={() => setVisible(true)} style={({ pressed }) => [styles.fab, { backgroundColor: c.accent, opacity: pressed ? .85 : 1 }]}><Sparkles size={22} color="white"/><View style={styles.fabDot}/></Pressable>
    <View style={{ position: 'absolute', top: 88, right: 17, zIndex: 15, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <TText style={{ color: isConnected === undefined ? c.muted : isConnected ? '#34d399' : '#f87171', fontSize: 11 }}>مفتاح الذكاء الاصطناعي</TText>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isConnected === undefined ? c.muted : isConnected ? '#22c55e' : '#ef4444' }}/>
    </View>
    <ConnectionBanner isConnected={connectionStatus} />
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setVisible(false)}>
      <View style={styles.scrim}><Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)}/><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheet}>
        <View style={[styles.card, { backgroundColor: c.bg }]}>
          <View style={styles.header}><View style={[styles.logo, { backgroundColor: c.soft }]}><Bot color={c.accent} size={20}/></View><View style={{ flex: 1 }}><TText style={{ color: c.ink, fontWeight: '800', fontSize: 17 }}>مساعد نقوش</TText><TText style={{ color: c.muted, fontSize: 10, marginTop: 2 }}>معلوماتك تساعده يجاوب بدقة</TText></View><Pressable accessibilityRole="button" onPress={() => setVisible(false)} style={styles.close}><X size={19} color={c.ink}/></Pressable></View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled">
            {messages.length === 0 ? <View style={styles.welcome}><View style={[styles.welcomeMark, { backgroundColor: c.soft }]}><Sparkles color={c.accent} size={22}/></View><TText style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>وش تبي تعرف؟</TText><TText style={{ color: c.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>اسأل عن مصروفاتك، ملاحظاتك، ديونك أو أهدافك. المساعد يجهز الحركة أو الملاحظة لتراجعها قبل الحفظ.</TText><View style={styles.starters}>{starters.map((item) => <Pressable key={item} onPress={() => void send(item)} style={[styles.starter, { backgroundColor: c.surface, borderColor: c.line }]}><TText style={{ color: c.ink, fontSize: 11 }}>{item}</TText></Pressable>)}</View>
          <Pressable onPress={() => {
            setMessages((items) => [...items, { role: 'user', content: 'سجّل مصروف من رسالة بنك' }]);
            setTimeout(() => {
              setVisible(false);
              // نُرسل إشعارًا لإدخال الرسالة
              setBankMessageText('');
              Alert.prompt('إدخال رسالة البنك', 'انسخ الرسالة من رسالة البنك والصقها هنا', (text) => {
                if (text) void handleCreateExpenseFromBankMessage(text);
              });
            }, 100);
          }} style={[styles.starter, { backgroundColor: c.surface, borderColor: c.accent, alignSelf: 'center' }]}><TText style={{ color: c.accent, fontSize: 11, fontWeight: '700' }}>سجّل مصروف من رسالة بنك</TText></Pressable>
          <Button title="ربط مزود الذكاء" secondary onPress={() => { setVisible(false); router.push('/(tabs)/settings'); }}/></View> : messages.map((message, index) => <React.Fragment key={`${index}-${message.role}`}><View style={[styles.bubble, { alignSelf: message.role === 'user' ? 'flex-start' : 'flex-end', backgroundColor: message.role === 'user' ? c.accent : c.surface, borderColor: message.role === 'user' ? c.accent : c.line }]}><TText style={{ color: message.role === 'user' ? '#fff' : c.ink, fontSize: 13, lineHeight: 21 }}>{message.content}</TText></View>{message.action ? <View style={[styles.actionCard, { backgroundColor: c.surface, borderColor: c.accent }]}><TText style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>{message.action.type === 'note' ? `ملاحظة: ${message.action.title}` : `${message.action.direction === 'income' ? 'دخل' : 'مصروف'}: ${message.action.name} · ${message.action.amount} ${settings.currency}`}</TText>{message.action.type === 'note' ? <TText numberOfLines={3} style={{ color: c.muted, fontSize: 11 }}>{message.action.body}</TText> : null}<View style={styles.actionButtons}><Button title={message.saved ? 'تم الحفظ' : 'تأكيد وحفظ'} disabled={message.saved} onPress={() => void confirmAction(index)} style={{ flex: 1, minHeight: 39 }}/><Button title="إلغاء" secondary onPress={() => setMessages((items) => items.map((row, rowIndex) => rowIndex === index ? { ...row, action: undefined } : row))} style={{ minHeight: 39 }}/></View></View> : null}</React.Fragment>)}
            {busy ? <TText style={{ color: c.muted, fontSize: 12, padding: 6 }}>المساعد يكتب...</TText> : null}
          </ScrollView>
          <View style={[styles.composer, { backgroundColor: c.surface, borderColor: c.line }]}><TextInput value={input} onChangeText={setInput} multiline maxLength={1500} placeholder="اكتب سؤالك..." placeholderTextColor={c.muted} style={[styles.field, { color: c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left' }]} onSubmitEditing={() => void send()} returnKeyType="send"/><Pressable accessibilityRole="button" disabled={busy || !input.trim()} onPress={() => void send()} style={[styles.send, { backgroundColor: c.accent, opacity: busy || !input.trim() ? .45 : 1 }]}><Send size={17} color="white"/></Pressable></View>
          <TText style={{ color: c.muted, fontSize: 9, lineHeight: 15, textAlign: 'center', paddingTop: 7 }}>عند الإرسال فقط، تُرسل للمزوّد البيانات المرتبطة بسؤالك. لا يرسل التطبيق بياناتك المالية أو ملاحظاتك إذا لم يحتجها السؤال.</TText>
        </View>
      </KeyboardAvoidingView></View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({ fab: { position: 'absolute', zIndex: 20, right: 17, bottom: 88, width: 58, height: 58, borderRadius: 21, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#143c2f', shadowOpacity: .28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }, fabDot: { position: 'absolute', top: 11, right: 11, width: 7, height: 7, borderRadius: 4, backgroundColor: '#e9c27c', borderWidth: 1, borderColor: '#fff' }, scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0c1d1788' }, sheet: { width: '100%', maxHeight: '90%' }, card: { height: '88%', minHeight: 430, borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 17, paddingTop: 17, paddingBottom: 12, gap: 10 }, header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#dce5dc' }, logo: { width: 43, height: 43, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, close: { width: 37, height: 37, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, messages: { flexGrow: 1, justifyContent: 'flex-end', gap: 10, paddingVertical: 9 }, welcome: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12 }, welcomeMark: { width: 55, height: 55, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, starters: { width: '100%', gap: 7, marginVertical: 5 }, starter: { borderWidth: 1, minHeight: 39, borderRadius: 13, justifyContent: 'center', paddingHorizontal: 12 }, bubble: { maxWidth: '89%', borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10 }, actionCard: { alignSelf: 'flex-end', width: '90%', borderWidth: 1, borderRadius: 15, padding: 12, gap: 8 }, actionButtons: { flexDirection: 'row', gap: 8 }, composer: { minHeight: 51, maxHeight: 120, borderWidth: 1, borderRadius: 17, padding: 6, flexDirection: 'row', alignItems: 'flex-end', gap: 7 }, field: { flex: 1, minHeight: 38, maxHeight: 105, paddingHorizontal: 9, paddingVertical: 8, fontSize: 13 }, send: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' } });
