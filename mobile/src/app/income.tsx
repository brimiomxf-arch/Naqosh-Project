import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { TrendingUp } from 'lucide-react-native';
import { BackButton, Button, Label, Page, Panel, TText, useColors, useNotice } from '../components/ui';
import { useApp } from '../providers/AppProvider';
import { currencyOptions } from '../theme';

export default function IncomeScreen() {
  const c = useColors();
  const { settings, addTransaction } = useApp();
  const { notify, dialog } = useNotice();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [wallet, setWallet] = useState('الراجحي');
  const save = () => {
    const value = Number(amount.replace(',', '.'));
    if (!name.trim() || !Number.isFinite(value) || value <= 0) {
      notify('أكمل البيانات', 'اكتب مصدر الدخل ومبلغًا أكبر من صفر.');
      return;
    }
    const rate = currencyOptions.find((item) => item.code === settings.currency)?.rate || 1;
    addTransaction({ name: name.trim(), cat: 'دخل', amount: value * rate, wallet });
    router.back();
  };

  return <Page title="تسجيل دخل" subtitle="أضف راتبًا أو أي مبلغ دخل إلى حسابك." right={<BackButton/>}>
    <Panel style={styles.panel}>
      <View style={[styles.hero, { backgroundColor: c.soft }]}><TrendingUp size={25} color={c.accent}/><TText style={{ color: c.ink, fontSize: 13, fontWeight: '700' }}>الدخل يُضاف إلى رصيدك مباشرة</TText></View>
      <Label>مصدر الدخل</Label>
      <TextInput value={name} onChangeText={setName} placeholder="راتب، عمل إضافي..." placeholderTextColor={c.muted} style={[styles.input, { color: c.ink, borderColor: c.line, textAlign: settings.language === 'ar' ? 'right' : 'left' }]} returnKeyType="next" maxLength={70}/>
      <Label>المبلغ · {settings.currency}</Label>
      <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={c.muted} style={[styles.input, styles.amount, { color: c.ink, borderColor: c.line }]} />
      <Label>أودعه في</Label>
      <View style={styles.wallets}>{['الراجحي', 'نقدي', 'STC Pay', 'برق'].map((item) => <Button key={item} title={item} secondary={wallet !== item} onPress={() => setWallet(item)} style={{ flex: 1, minHeight: 40, paddingHorizontal: 8 }}/>)}</View>
      <Button title="حفظ الدخل" onPress={save} icon={<TrendingUp size={17} color="white"/>}/>
    </Panel>
    {dialog}
  </Page>;
}

const styles = StyleSheet.create({ panel: { gap: 12 }, hero: { minHeight: 58, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 }, amount: { textAlign: 'center', fontSize: 20, fontWeight: '700' }, wallets: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 } });
