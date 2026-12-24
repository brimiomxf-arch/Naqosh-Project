import React, { useState, useRef, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View, Modal, ScrollView, KeyboardAvoidingView, Platform, TextInput, Animated } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Lightbulb, Plus, Mic, Pencil, UserRound, TrendingUp, Eye, EyeOff, Trash2, FileText, Calendar, AlertCircle, Receipt, DollarSign, Lock, Send, Sparkles, Bot, X, Copy, Check, Search, ChevronRight, Zap, BookOpen, Wallet, Target, CreditCard, Settings, HelpCircle, Command } from 'lucide-react-native';
import { Page, Panel, Label, Busy, t, useColors, TText, Button } from '../../components/ui';
import { TransactionRow } from '../../components/TransactionRow';
import { useApp } from '../../providers/AppProvider';
import { formatMoney } from '../../theme';
import { FloatingAssistant } from '../../components/FloatingAssistant';
import { CommandPalette } from '../../components/CommandPalette';

type QuickAction = {
  title: string;
  icon: React.ReactNode;
  color: string;
  onPress: () => void;
  description?: string;
};

export default function HomeScreen() {
  const { notes, transactions, settings, setSettings, ready, sync, addTransaction } = useApp();
  const c = useColors();
  const [plusMenuVisible, setPlusMenuVisible] = useState(false);
  const [financialHealthInput, setFinancialHealthInput] = useState('');
  const [predictedIncome, setPredictedIncome] = useState(0);
  const [showFinancialHealthSim, setShowFinancialHealthSim] = useState(false);
  const plusButtonRef = useRef<any>(null);

  if (!ready) return <Busy/>;

  const expense = transactions.filter((x) => x.amount < 0 && x.cat !== 'تحويل').reduce((a, x) => a + Math.abs(x.amount), 0);
  const income = transactions.filter((x) => x.amount > 0 && x.cat !== 'تحويل').reduce((a, x) => a + x.amount, 0);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const monthTransactions = transactions.filter((x) => x.createdAt >= monthStart.getTime() && x.cat !== 'تحويل');
  const monthExpense = monthTransactions.filter((x) => x.amount < 0).reduce((a, x) => a + Math.abs(x.amount), 0);
  const monthIncome = monthTransactions.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0);
  const balance = transactions.reduce((a, x) => a + x.amount, 0);
  const latestIncome = transactions.filter((x) => x.amount > 0).reduce<typeof transactions[number] | null>((latest, item) => !latest || item.createdAt > latest.createdAt ? item : latest, null);
  const cycleItems = latestIncome ? transactions.filter((x) => x.createdAt >= latestIncome.createdAt) : [];
  const cycleBalance = cycleItems.reduce((sum, item) => sum + item.amount, 0);
  const today = new Date();
  const incomeDate = latestIncome ? new Date(latestIncome.createdAt) : null;
  let cycleDaysLeft = 0;
  if (incomeDate) {
    let nextIncome = new Date(today.getFullYear(), today.getMonth(), Math.min(incomeDate.getDate(), new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()));
    if (nextIncome.getTime() <= today.getTime()) nextIncome = new Date(today.getFullYear(), today.getMonth() + 1, Math.min(incomeDate.getDate(), new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate()));
    cycleDaysLeft = Math.max(1, Math.ceil((nextIncome.getTime() - today.getTime()) / 86400000));
  }
  const dailyAllowance = incomeDate ? Math.max(0, cycleBalance) / cycleDaysLeft : 0;
  const cycleSpent = Math.abs(cycleItems.filter((x) => x.amount < 0 && x.cat !== 'تحويل').reduce((sum, x) => sum + x.amount, 0));
  const cycleUse = latestIncome ? Math.min(1, cycleSpent / Math.max(latestIncome.amount, 1)) : 0;

  // Financial health simulation
  const simulatedCycleUse = predictedIncome > 0 ? Math.min(1, cycleSpent / Math.max(predictedIncome, 1)) : cycleUse;
  const simulatedDailyAllowance = predictedIncome > 0 && cycleDaysLeft > 0 ? Math.max(0, predictedIncome - cycleSpent) / cycleDaysLeft : dailyAllowance;
  const simulatedStatus = simulatedCycleUse > 0.9 ? t('تحذير', settings.language) : simulatedCycleUse > 0.7 ? t('انتباه', settings.language) : t('ممتاز', settings.language);
  const simulatedColor = simulatedCycleUse > 0.9 ? '#ba7055' : simulatedCycleUse > 0.7 ? '#bd9655' : c.accent;

  // Quick actions for the popup menu (Voice Note, Scan Receipt, Quick Note)
  const quickActions: QuickAction[] = [
    {
      title: t('ملاحظة صوتية', settings.language),
      icon: <Mic size={20} color={c.accent}/>,
      color: '#e8eff6',
      description: t('سجّل صوتًا جديدًا', settings.language),
      onPress: () => {
        setPlusMenuVisible(false);
        router.push({ pathname: '/editor', params: { type: 'صوت' } });
      }
    },
    {
      title: t('مسح فاتورة', settings.language),
      icon: <Receipt size={20} color={c.accent}/>,
      color: '#f0f9ff',
      description: t('حلل المبلغ من الفاتورة', settings.language),
      onPress: () => {
        setPlusMenuVisible(false);
        router.push({ pathname: '/scanner' } as any);
      }
    },
    {
      title: t('قيد سريع', settings.language),
      icon: <Lock size={20} color={c.accent}/>,
      color: '#f5f3ff',
      description: t('أضف مصروفًا بسرعة', settings.language),
      onPress: () => {
        setPlusMenuVisible(false);
        router.push({ pathname: '/quick-expense' } as any);
      }
    }
  ];

  return <Page title={t('مساحتك، بطريقتك', settings.language)} subtitle={t('أفكارك وأموالك في مكان واحد. خذ نفسًا وابدأ.', settings.language)} right={<Pressable onPress={() => router.push('/account')} style={[styles.account, { backgroundColor: c.surface, borderColor: c.line }]}><UserRound size={19} color={c.accent}/></Pressable>}>
    <Panel style={[styles.balance, { backgroundColor: c.accent, borderColor: c.accent }]}><View style={styles.balanceTop}><View style={styles.balanceLabelRow}><TText style={styles.balanceLabel}>{t('إجمالي رصيدك', settings.language)}</TText><Pressable accessibilityRole="button" accessibilityLabel={settings.hideBalances ? 'إظهار الأرصدة' : 'إخفاء الأرصدة'} onPress={() => setSettings({ hideBalances: !settings.hideBalances })} hitSlop={10}><>{settings.hideBalances ? <Eye size={17} color="#d6e7dd"/> : <EyeOff size={17} color="#d6e7dd"/>}</></Pressable></View><TText style={styles.sync}>{settings.language === 'ar' ? ({ local: 'محفوظ على الجهاز', loading: 'جارٍ المزامنة', saving: 'جارٌ الحفظ', saved: 'متزامن', error: 'تعذرت المزامنة' } as const)[sync] : ({ local: 'On this device', loading: 'Syncing', saving: 'Saving', saved: 'Synced', error: 'Sync issue' } as const)[sync]}</TText></View><TText selectable style={styles.balanceValue}>{settings.hideBalances ? '••••••' : formatMoney(balance, settings.currency, settings.language)}</TText><View style={styles.balanceFoot}><TText style={styles.balanceSub}>{t('إجمالي الدخل', settings.language)}  {settings.hideBalances ? '••••' : formatMoney(income, settings.currency, settings.language)}</TText><TText style={styles.balanceSub}>{t('إجمالي المصروفات', settings.language)}  {settings.hideBalances ? '••••' : formatMoney(expense, settings.currency, settings.language)}</TText></View></Panel>

    {/* مؤشر الصحة المالية مع محاكاة "ماذا لو؟" */}
    <Panel style={{ gap: 10, borderColor: c.line }}>
      <View style={styles.section}>
        <View>
          <Label>{t('مؤشر الصحة المالية', settings.language)}</Label>
          <TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>
            {latestIncome ? `${t('مصروف الدورة', settings.language)} ${formatMoney(cycleSpent, settings.currency, settings.language)} من ${t('الحد الأقصى', settings.language)} ${formatMoney(latestIncome.amount, settings.currency, settings.language)}` : t('سجّل دخلًا لرؤية مؤشر الصحة', settings.language)}
          </TText>
        </View>
        <View style={[styles.healthIndicator, { backgroundColor: simulatedColor }]}>
          <TText style={{ color: '#fff', fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {simulatedStatus}
          </TText>
        </View>
      </View>
      <View style={{ height: 8, borderRadius: 5, overflow: 'hidden', backgroundColor: c.soft }}>
        <View style={{ width: `${Math.round(simulatedCycleUse * 100)}%`, height: 8, borderRadius: 5, backgroundColor: simulatedColor }}/>
      </View>
      <View style={styles.balanceFoot}>
        <TText style={{ color: c.muted, fontSize: 10 }}>{t('المصروف اليومي المقترح', settings.language)} {settings.hideBalances ? '••••' : formatMoney(simulatedDailyAllowance, settings.currency, settings.language)}</TText>
      </View>

      {/* محاكاة "ماذا لو؟" - حقل إدخال الدخل المتوقع */}
      <View style={styles.simulationCard}>
        <View style={styles.simHeader}>
          <Sparkles size={16} color={c.accent} />
          <TText style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>{t('محاكاة: ماذا لو؟', settings.language)}</TText>
          <TText style={{ color: c.muted, fontSize: 10 }}>{t('أدخل دخلًا متوقعًا لرؤية الأثر', settings.language)}</TText>
        </View>
        <View style={styles.simInputRow}>
          <View style={styles.simInputWrapper}>
            <TText style={styles.simCurrency}>{settings.currency}</TText>
            <TextInput
              value={financialHealthInput}
              onChangeText={(text) => {
                const num = parseFloat(text.replace(/[^0-9.]/g, '')) || 0;
                setFinancialHealthInput(text);
                setPredictedIncome(num);
              }}
              placeholder={t('مثال: 5000', settings.language)}
              placeholderTextColor={c.muted}
              keyboardType="numeric"
              style={styles.simInput}
              maxLength={12}
            />
          </View>
          {predictedIncome > 0 && (
            <View style={styles.simResult}>
              <TText style={{ color: simulatedColor, fontSize: 12, fontWeight: '700' }}>
                {t('الصحة المالية:', settings.language)} {simulatedStatus}
              </TText>
              <TText style={{ color: c.muted, fontSize: 10 }}>
                {t('مصروف يومي:', settings.language)} {formatMoney(simulatedDailyAllowance, settings.currency, settings.language)}
              </TText>
            </View>
          )}
        </View>
        {predictedIncome > 0 && (
          <View style={styles.simProgress}>
            <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: c.soft }}>
              <View style={{ width: `${Math.round(simulatedCycleUse * 100)}%`, height: 6, borderRadius: 3, backgroundColor: simulatedColor }}/>
            </View>
            <TText style={{ color: c.muted, fontSize: 9, marginTop: 4, textAlign: 'right' }}>
              {t('نسبة الاستهلاك: ', settings.language)}{Math.round(simulatedCycleUse * 100)}%
            </TText>
          </View>
        )}
      </View>
    </Panel>

    <View style={styles.metrics}><Panel style={styles.metric}><View style={[styles.metricIcon, { backgroundColor: c.soft }]}><ArrowDownRight size={17} color={c.accent}/></View><Label muted>{t('إجمالي المصروفات', settings.language)}</Label><TText style={[styles.metricValue, { color: c.ink }]}>{settings.hideBalances ? '••••' : formatMoney(monthExpense, settings.currency, settings.language)}</TText><TText style={{ fontSize: 10, color: c.muted }}>{settings.language === 'en' ? 'This month' : 'هذا الشهر'}</TText></Panel><Panel style={styles.metric}><View style={[styles.metricIcon, { backgroundColor: '#e5f1e9' }]}><ArrowUpRight size={17} color="#26815f"/></View><Label muted>{t('إجمالي الدخل', settings.language)}</Label><TText style={[styles.metricValue, { color: c.ink }]}>{settings.hideBalances ? '••••' : formatMoney(monthIncome, settings.currency, settings.language)}</TText><TText style={{ fontSize: 10, color: c.muted }}>{settings.language === 'en' ? 'This month' : 'هذا الشهر'}</TText></Panel></View>

    {/* زر الـ + مع قائمة الضغط المطوّل */}
    <View style={styles.quickActionsContainer}>
      <Pressable
        ref={plusButtonRef}
        accessibilityRole="button"
        accessibilityLabel={t('إضافة سريعة', settings.language)}
        onPress={() => setPlusMenuVisible(true)}
        onLongPress={() => setPlusMenuVisible(true)}
        style={({ pressed }) => [styles.fab, { backgroundColor: c.accent, opacity: pressed ? .85 : 1 }]}
      >
        <Plus size={24} color="white"/>
        <View style={styles.fabDot}/>
      </Pressable>

      {/* قائمة الضغط المطوّلة */}
      <Modal
        visible={plusMenuVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPlusMenuVisible(false)}
      >
        <Pressable onPress={() => setPlusMenuVisible(false)} style={styles.modalOverlay}/>
        <View style={styles.popupMenu}>
          {quickActions.map((action, index) => (
            <Pressable
              key={index}
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.popupItem,
                { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? .85 : 1 }
              ]}
            >
              <View style={[styles.popupIcon, { backgroundColor: action.color }]}>
                {action.icon}
              </View>
              <View style={{ flex: 1 }}>
                <TText style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>{action.title}</TText>
                <TText style={{ color: c.muted, fontSize: 11 }}>{action.description}</TText>
              </View>
            </Pressable>
          ))}
        </View>
      </Modal>
    </View>

    {/* أزرار السرعة السابقة */}
    <View style={styles.quick}><Quick title={t('تسجيل دخل', settings.language)} icon={<TrendingUp size={18} color={c.accent}/>} color="#e5f1e9" onPress={() => router.push('/income')}/><Quick title={t('ملاحظة جديدة', settings.language)} icon={<Plus size={18} color={c.accent}/>} color={c.soft} onPress={() => router.push('/editor')}/><Quick title={t('تسجيل صوت', settings.language)} icon={<Mic size={18} color={c.accent}/>} color="#e8eff6" onPress={() => router.push({ pathname: '/editor', params: { type: 'صوت' } })}/><Quick title={t('خط يدوي', settings.language)} icon={<Pencil size={18} color={c.accent}/>} color="#f1ecdf" onPress={() => router.push({ pathname: '/editor', params: { type: 'رسم' } })}/></View>

    <Panel><View style={styles.section}><View><Label>{t('آخر الحركات', settings.language)}</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>تابع مصروفاتك ودخلك</TText></View><Pressable onPress={() => router.navigate('/wallets')}><TText style={{ color: c.accent, fontSize: 11, fontWeight: '700' }}>{t('عرض الكل', settings.language)}  ‹</TText></Pressable></View>{transactions.slice(0, 4).map((item) => <TransactionRow key={item.id} item={item}/>)}</Panel>

    <Panel style={{ backgroundColor: c.soft, borderColor: c.soft }}><View style={styles.section}><View style={[styles.metricIcon, { backgroundColor: c.surface }]}><Lightbulb size={17} color={c.accent}/></View><Pressable onPress={() => router.navigate('/notes')}><TText style={{ color: c.accent, fontSize: 11, fontWeight: '700' }}>كل الملاحظات  ‹</TText></Pressable></View><TText style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{notes[0]?.title || t('فكرتك القادمة تبدأ هنا', settings.language)}</TText><TText style={{ color: c.muted, fontSize: 12, lineHeight: 19 }}>{notes[0]?.body || t('دوّن فكرة صغيرة واحتفظ بها.', settings.language)}</TText></Panel>

    {/* مكونات العائمة - مساعد الذكاء الاصطناعي + شريط الأوامر */}
    <FloatingAssistant />
    <CommandPalette />
  </Page>;
}

// زر السرعة
function Quick({ title, icon, color, onPress }: { title: string; icon: React.ReactNode; color: string; onPress: () => void }) {
  const c = useColors();
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.quickItem, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? .85 : 1 }]}><View style={[styles.quickIcon, { backgroundColor: color }]}>{icon}</View><TText style={{ color: c.ink, fontSize: 11, fontWeight: '700' }}>{title}</TText></Pressable>;
}

const styles = StyleSheet.create({
  account: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  balance: { padding: 19, gap: 6 },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balanceLabel: { color: '#d8e9de', fontSize: 12 },
  sync: { color: '#c6e0d1', fontSize: 9 },
  balanceValue: { fontSize: 29, color: '#fff', fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 6 },
  balanceFoot: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 8 },
  balanceSub: { color: '#d6e7dd', fontSize: 9 },
  metrics: { flexDirection: 'row', gap: 10 },
  metric: { flex: 1, padding: 13, gap: 4 },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  metricValue: { fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickItem: { flexGrow: 1, flexBasis: '22%', minWidth: 70, minHeight: 78, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 4 },
  quickIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  section: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  // أزرار السرعة - زر الـ + مع قائمة منبثقة
  quickActionsContainer: { position: 'absolute', bottom: 88, right: 17, flexDirection: 'row', alignItems: 'flex-end' },
  fab: {
    width: 58, height: 58, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
    elevation: 8, shadowColor: '#143c2f', shadowOpacity: .28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
    zIndex: 20
  },
  fabDot: {
    position: 'absolute', top: 11, right: 11, width: 7, height: 7, borderRadius: 4,
    backgroundColor: '#e9c27c', borderWidth: 1, borderColor: '#fff'
  },
  modalOverlay: {
    flex: 1, backgroundColor: '#00000044', justifyContent: 'center', alignItems: 'center'
  },
  popupMenu: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 12,
    minWidth: 220,
    maxWidth: 280,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: .3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 }
  },
  popupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4
  },
  popupIcon: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center'
  },
  healthIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-end'
  },
  // محاكاة "ماذا لو؟"
  simulationCard: {
    backgroundColor: '#fafbfa',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e8eee8',
    marginTop: 8
  },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10
  },
  simInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap'
  },
  simInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e8eee8',
    paddingHorizontal: 12,
    flex: 1,
    minWidth: 140
  },
  simCurrency: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8
  },
  simInput: {
    flex: 1,
    fontSize: 15,
    color: '#0f1a12',
    paddingVertical: 10,
    paddingRight: 8
  },
  simResult: {
    backgroundColor: '#f0f9f0',
    borderRadius: 10,
    padding: 10,
    minWidth: 140,
    flex: 1
  },
  simProgress: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e8eee8'
  }
});