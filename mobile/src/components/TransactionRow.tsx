import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownLeft, Coffee, Car, Receipt, ShoppingBag, Trash2 } from 'lucide-react-native';
import { useApp, type Tx } from '../providers/AppProvider';
import { formatMoney, en } from '../theme';
import { useColors, TText } from './ui';

const categoryIcon: Record<string, typeof Coffee> = { طعام: Coffee, مواصلات: Car, فواتير: Receipt, تسوق: ShoppingBag };
export function TransactionRow({ item, onDelete }: { item: Tx; onDelete?: () => void }) {
  const c = useColors(); const { settings } = useApp(); const Icon = item.amount > 0 ? ArrowDownLeft : categoryIcon[item.cat] || ShoppingBag;
  const cat = settings.language === 'en' ? en[item.cat] || item.cat : item.cat;
  return <Pressable accessibilityRole="button" accessibilityLabel={`تفاصيل ${item.name}`} onPress={() => router.push({ pathname: '/transaction', params: { id: item.id } })} style={({ pressed }) => [styles.row, { borderBottomColor: c.line, opacity: pressed ? .78 : 1 }]}><View style={[styles.icon, { backgroundColor: c.soft }]}><Icon size={17} color={item.amount > 0 ? '#23815d' : c.accent}/></View><View style={styles.name}><TText numberOfLines={1} style={[styles.primary, { color: c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left' }]}>{item.name}</TText><TText style={[styles.secondary, { color: c.muted }]}>{cat} · {item.wallet}</TText></View><TText style={[styles.amount, { color: item.amount > 0 ? '#25835f' : c.ink }]}>{settings.hideBalances ? '••••' : `${item.amount > 0 ? '+' : '−'}${formatMoney(item.amount, settings.currency, settings.language)}`}</TText>{onDelete ? <Pressable accessibilityLabel="حذف الحركة" hitSlop={10} onPress={(event) => { event.stopPropagation(); onDelete(); }} style={styles.del}><Trash2 size={16} color="#a76459"/></Pressable> : null}</Pressable>;
}
const styles = StyleSheet.create({ row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 }, icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, name: { flex: 1, minWidth: 0, gap: 3 }, primary: { fontSize: 12, fontWeight: '700' }, secondary: { fontSize: 10 }, amount: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }, del: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' } });
