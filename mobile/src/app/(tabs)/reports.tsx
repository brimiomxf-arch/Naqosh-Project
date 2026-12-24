import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { BarChart3, ArrowDownRight, ArrowUpRight, Lightbulb, Target, AlertCircle } from 'lucide-react-native';
import { router } from 'expo-router';
import { Button, Page, Panel, Label, useColors, TText } from '../../components/ui';
import { useApp, transactionCategories } from '../../providers/AppProvider';
import { formatMoney, en } from '../../theme';
import { useTheme } from '../../components/ThemeAnimationProvider';

const periods = ['أسبوعي', 'شهري', 'سنوي'];
export default function ReportsScreen() {
  const { transactions, settings } = useApp(); const c = useColors(); const [period, setPeriod] = useState('شهري');
  const { getThemeDiagnostics, motionReduced } = useTheme();
  const periodStart = useMemo(() => {
    const now = new Date();
    if (period === 'أسبوعي') { const start = new Date(now); start.setDate(start.getDate() - 6); start.setHours(0, 0, 0, 0); return start.getTime(); }
    if (period === 'سنوي') return new Date(now.getFullYear(), 0, 1).getTime();
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }, [period]);
  const periodTransactions = useMemo(() => transactions.filter((x) => x.createdAt >= periodStart && x.cat !== 'تحويل'), [transactions, periodStart]);
  const income = periodTransactions.filter((x) => x.amount > 0).reduce((a, x) => a + x.amount, 0); const expense = periodTransactions.filter((x) => x.amount < 0).reduce((a, x) => a + Math.abs(x.amount), 0);
  const byCategory = useMemo(() => transactionCategories.map((cat) => ({ cat, amount: periodTransactions.filter((x) => x.cat === cat && x.amount < 0).reduce((a, x) => a + Math.abs(x.amount), 0) })).filter((x) => x.amount > 0).sort((a, b) => b.amount - a.amount), [periodTransactions]);
  const max = Math.max(...byCategory.map((x) => x.amount), 1);
  return <Page title="التقارير" subtitle="افهم مصروفاتك وخطط للشهر القادم." right={<Button title="التخطيط المالي" secondary icon={<Target size={16} color={c.accent}/>} onPress={() => router.push('/planning')} style={{ minHeight: 42, paddingHorizontal: 11 }}/> }>
    <View style={styles.periods}>{periods.map((value) => <Pressable key={value} onPress={() => setPeriod(value)} style={[styles.period, { backgroundColor: period === value ? c.accent : c.surface, borderColor: period === value ? c.accent : c.line }]}><TText style={{ color: period === value ? '#fff' : c.muted, fontWeight: '600', fontSize: 11 }}>{settings.language === 'en' ? en[value] : value}</TText></Pressable>)}</View>
    <View style={styles.cards}><Metric icon={<ArrowDownRight size={17} color={c.accent}/>} label="إجمالي المصروفات" value={settings.hideBalances ? '••••' : formatMoney(expense, settings.currency, settings.language)} color={c}/><Metric icon={<ArrowUpRight size={17} color="#23815d"/>} label="إجمالي الدخل" value={settings.hideBalances ? '••••' : formatMoney(income, settings.currency, settings.language)} color={c}/></View>
    <Panel><View style={styles.head}><BarChart3 size={18} color={c.accent}/><View style={{ flex: 1 }}><Label>مصروفاتك حسب الفئة</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>نظرة {settings.language === 'en' ? en[period] : period} على حركاتك</TText></View><TText style={{ color: c.ink, fontSize: 11, fontWeight: '700' }}>{settings.hideBalances ? '••••' : formatMoney(expense, settings.currency, settings.language)}</TText></View>{byCategory.length ? byCategory.map(({ cat, amount }) => <View key={cat} style={styles.barRow}><View style={styles.barLabel}><TText style={{ color: c.ink, fontSize: 11 }}>{settings.language === 'en' ? en[cat] || cat : cat}</TText><TText style={{ color: c.muted, fontSize: 10 }}>{settings.hideBalances ? '••••' : formatMoney(amount, settings.currency, settings.language)}</TText></View><View style={[styles.track, { backgroundColor: c.soft }]}><View style={[styles.fill, { backgroundColor: c.accent, width: `${Math.max(5, amount / max * 100)}%` }]}/></View></View>) : <TText style={{ color: c.muted, fontSize: 11, textAlign: 'center', paddingVertical: 24 }}>سجّل مصروفًا لتظهر تفاصيله هنا.</TText>}</Panel>
    <Panel style={{ backgroundColor: c.soft, borderColor: c.soft }}><View style={styles.head}><Lightbulb color={c.accent} size={19}/><Label>ملخص مساحتك</Label></View><TText style={{ color: c.ink, fontSize: 12, lineHeight: 20 }}>{expense ? `سجّلت ${periodTransactions.filter((x) => x.amount < 0).length} مصروفات ${settings.language === 'en' ? `this ${en[period]?.toLowerCase() || 'period'}` : `خلال ${period}`} بإجمالي ${formatMoney(expense, settings.currency, settings.language)}. راجع الفئات الأعلى لتخطط بهدوء.` : 'ابدأ بإضافة الدخل والمصروفات، وستظهر لك صورة أوضح لعاداتك.'}</TText></Panel>
    <Panel style={{ backgroundColor: '#fff5e6', borderColor: '#fbbf24' }}><View style={styles.head}><AlertCircle color="#f59e0b" size={19}/><Label>تشخيص الثيم</Label></View><TText style={{ color: c.ink, fontSize: 12, lineHeight: 20 }}>{`الثيم الحالي: ${motionReduced ? 'وضع هادئ' : 'نشط'} | حركة مُقلَّدة: ${motionReduced ? 'نعم' : 'لا'}`}</TText></Panel>
  </Page>;
}
function Metric({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: ReturnType<typeof useColors> }) { return <Panel style={{ flex: 1, padding: 13 }}><View style={[styles.metricIcon, { backgroundColor: color.soft }]}>{icon}</View><Label muted>{label}</Label><TText style={{ color: color.ink, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{value}</TText></Panel>; }
const styles = StyleSheet.create({ periods: { flexDirection: 'row', gap: 7, backgroundColor: '#e9eee7', padding: 4, borderRadius: 12, alignSelf: 'flex-start' }, period: { minHeight: 34, minWidth: 72, paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, cards: { flexDirection: 'row', gap: 10 }, metricIcon: { width: 33, height: 33, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }, head: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 8 }, barRow: { gap: 6, paddingVertical: 8 }, barLabel: { flexDirection: 'row', justifyContent: 'space-between' }, track: { height: 8, borderRadius: 5, overflow: 'hidden' }, fill: { height: '100%', borderRadius: 5 } });
