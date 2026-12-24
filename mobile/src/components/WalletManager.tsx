import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ArrowLeftRight, Banknote, CreditCard, Plus, Smartphone, Trash2, Wallet as WalletIcon, X } from 'lucide-react-native';
import { Button, Label, Panel, TText, useColors, useNotice } from './ui';
import { useApp, type WalletAccount } from '../providers/AppProvider';
import { currencyOptions, formatMoney } from '../theme';

const kinds: WalletAccount['kind'][] = ['نقدي', 'بنكي', 'رقمي', 'بطاقة ائتمانية'];
const typeIcon = (kind: WalletAccount['kind'], color: string) => kind === 'نقدي' ? <Banknote size={18} color={color}/> : kind === 'بنكي' ? <WalletIcon size={18} color={color}/> : kind === 'رقمي' ? <Smartphone size={18} color={color}/> : <CreditCard size={18} color={color}/>;

export function WalletManager() {
  const { wallets, transactions, settings, addWallet, deleteWallet, addTransfer } = useApp();
  const c = useColors(); const { notify, dialog } = useNotice();
  const [mode, setMode] = useState<'wallet' | 'transfer' | null>(null);
  const [name, setName] = useState(''); const [kind, setKind] = useState<WalletAccount['kind']>('نقدي'); const [currency, setCurrency] = useState(settings.currency);
  const [openingAmount, setOpeningAmount] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [transferAmount, setTransferAmount] = useState('');
  const accountBalances = useMemo(() => wallets.map((wallet) => ({ wallet, balance: wallet.openingBalance + transactions.filter((tx) => tx.wallet === wallet.name).reduce((sum, tx) => sum + tx.amount, 0) })), [wallets, transactions]);
  const close = () => { setMode(null); setName(''); setOpeningAmount(''); setTransferAmount(''); };
  const saveWallet = () => {
    if (!name.trim()) { notify('اكتب اسم الحساب', 'اختر اسمًا واضحًا للمحفظة أو الحساب.'); return; }
    if (wallets.some((wallet) => wallet.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())) { notify('الاسم مستخدم', 'اختر اسمًا مختلفًا لهذا الحساب.'); return; }
    const amount = Number(openingAmount.replace(',', '.')) || 0; const rate = currencyOptions.find((item) => item.code === currency)?.rate || 1;
    if (amount < 0) { notify('الرصيد غير صالح', 'أدخل صفرًا أو مبلغًا موجبًا.'); return; }
    addWallet({ name: name.trim(), kind, currency, openingBalance: amount * rate }); close();
  };
  const saveTransfer = () => {
    const amount = Number(transferAmount.replace(',', '.'));
    if (!from || !to || from === to || !Number.isFinite(amount) || amount <= 0) { notify('راجع بيانات التحويل', 'اختر حسابين مختلفين وأدخل مبلغًا صحيحًا.'); return; }
    if (!addTransfer(from, to, amount)) { notify('تعذر التحويل', 'تحقق من الحسابين والمبلغ وحاول مرة أخرى.'); return; }
    close(); notify('تم تسجيل التحويل', 'نُقل المبلغ بين الحسابين دون احتسابه كدخل أو مصروف.');
  };
  const deleteOne = (wallet: WalletAccount) => {
    if (!deleteWallet(wallet.id)) notify('لا يمكن حذف الحساب', 'احذف حركاته أولًا أو اتركه في القائمة حتى تبقى سجلاتك المالية سليمة.');
  };
  const currentFrom = wallets.find((wallet) => wallet.name === from);
  return <>
    <Panel style={{ gap: 11 }}>
      <View style={styles.heading}><View style={{ flex: 1 }}><Label>حساباتك ومحافظك</Label><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>أرصدة مستقلة وتحويلات داخلية</TText></View><Pressable accessibilityRole="button" accessibilityLabel="إضافة حساب" onPress={() => setMode('wallet')} style={[styles.iconButton, { backgroundColor: c.soft }]}><Plus size={19} color={c.accent}/></Pressable></View>
      <View style={styles.actions}><Button title="إضافة حساب" onPress={() => setMode('wallet')} icon={<Plus size={15} color="white"/>} style={{ flex: 1, minHeight: 41 }}/><Button title="تحويل بين الحسابات" onPress={() => { setFrom(wallets[0]?.name || ''); setTo(wallets[1]?.name || ''); setMode('transfer'); }} secondary icon={<ArrowLeftRight size={15} color={c.ink}/>} style={{ flex: 1, minHeight: 41 }}/></View>
      {accountBalances.map(({ wallet, balance }) => <View key={wallet.id} style={[styles.accountRow, { borderColor: c.line, backgroundColor: c.bg }]}><View style={[styles.accountIcon, { backgroundColor: c.soft }]}>{typeIcon(wallet.kind, c.accent)}</View><View style={{ flex: 1 }}><TText style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>{wallet.name}</TText><TText style={{ color: c.muted, fontSize: 10, marginTop: 2 }}>{wallet.kind} · {wallet.currency}</TText></View><View style={{ alignItems: 'flex-end', gap: 3 }}><TText style={{ color: c.ink, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{settings.hideBalances ? '••••' : formatMoney(balance, wallet.currency, settings.language)}</TText><Pressable accessibilityRole="button" accessibilityLabel={`حذف ${wallet.name}`} hitSlop={8} onPress={() => deleteOne(wallet)} style={{ padding: 3 }}><Trash2 size={13} color={c.muted}/></Pressable></View></View>)}
    </Panel>
    <Modal visible={mode !== null} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
      <View style={styles.scrim}><Pressable style={StyleSheet.absoluteFill} onPress={close}/><KeyboardAvoidingView style={styles.sheet} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}><View style={[styles.sheetCard, { backgroundColor: c.surface }]}>
        <View style={styles.sheetHead}><View><TText style={{ color: c.ink, fontSize: 18, fontWeight: '800' }}>{mode === 'wallet' ? 'إضافة حساب أو محفظة' : 'تحويل بين الحسابات'}</TText><TText style={{ color: c.muted, fontSize: 10, marginTop: 3 }}>{mode === 'wallet' ? 'كل حساب يحتفظ برصيده وعملته' : 'التحويل الداخلي لا يدخل ضمن الدخل والمصروف'}</TText></View><Pressable accessibilityRole="button" onPress={close} style={[styles.iconButton, { backgroundColor: c.soft }]}><X size={18} color={c.ink}/></Pressable></View>
        {mode === 'wallet' ? <>
          <Label>اسم الحساب</Label><TextInput value={name} onChangeText={setName} maxLength={40} placeholder="مثال: حساب السفر" placeholderTextColor={c.muted} style={[styles.input, { color: c.ink, borderColor: c.line, textAlign: 'right' }]}/>
          <Label>نوع الحساب</Label><View style={styles.chips}>{kinds.map((value) => <Pressable key={value} onPress={() => setKind(value)} style={[styles.chip, { backgroundColor: kind === value ? c.accent : c.soft, borderColor: kind === value ? c.accent : c.line }]}><TText style={{ color: kind === value ? '#fff' : c.ink, fontSize: 10, fontWeight: '700' }}>{value}</TText></Pressable>)}</View>
          <Label>عملة الحساب</Label><View style={styles.chips}>{currencyOptions.map((item) => <Pressable key={item.code} onPress={() => setCurrency(item.code)} style={[styles.chip, { backgroundColor: currency === item.code ? c.accent : c.soft, borderColor: currency === item.code ? c.accent : c.line }]}><TText style={{ color: currency === item.code ? '#fff' : c.ink, fontSize: 10 }}>{item.code}</TText></Pressable>)}</View>
          <Label>الرصيد الافتتاحي · {currency}</Label><TextInput value={openingAmount} onChangeText={setOpeningAmount} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={c.muted} style={[styles.input, { color: c.ink, borderColor: c.line, textAlign: 'center' }]}/>
          <Button title="حفظ الحساب" onPress={saveWallet}/>
        </> : <>
          <Label>من حساب</Label><View style={styles.chips}>{wallets.map((wallet) => <Pressable key={wallet.id} onPress={() => { setFrom(wallet.name); if (wallet.name === to) setTo(wallets.find((item) => item.name !== wallet.name)?.name || ''); }} style={[styles.chip, { backgroundColor: from === wallet.name ? c.accent : c.soft, borderColor: from === wallet.name ? c.accent : c.line }]}><TText style={{ color: from === wallet.name ? '#fff' : c.ink, fontSize: 10 }}>{wallet.name}</TText></Pressable>)}</View>
          <Label>إلى حساب</Label><View style={styles.chips}>{wallets.map((wallet) => <Pressable key={wallet.id} onPress={() => setTo(wallet.name)} style={[styles.chip, { backgroundColor: to === wallet.name ? c.accent : c.soft, borderColor: to === wallet.name ? c.accent : c.line }]}><TText style={{ color: to === wallet.name ? '#fff' : c.ink, fontSize: 10 }}>{wallet.name}</TText></Pressable>)}</View>
          <Label>المبلغ · {currentFrom?.currency || settings.currency}</Label><TextInput value={transferAmount} onChangeText={setTransferAmount} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={c.muted} style={[styles.input, { color: c.ink, borderColor: c.line, textAlign: 'center' }]}/>
          <Button title="تأكيد التحويل" onPress={saveTransfer} icon={<ArrowLeftRight size={16} color="white"/>}/>
        </>}
      </View></ScrollView></KeyboardAvoidingView></View>
    </Modal>
    {dialog}
  </>;
}

const styles = StyleSheet.create({ heading: { flexDirection: 'row', alignItems: 'center', gap: 9 }, actions: { flexDirection: 'row', gap: 7 }, accountRow: { minHeight: 62, borderWidth: 1, borderRadius: 15, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }, accountIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, iconButton: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#102a2380' }, sheet: { maxHeight: '90%' }, sheetCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 19, paddingBottom: 30, gap: 10 }, sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }, input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 13 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, chip: { minHeight: 31, borderWidth: 1, borderRadius: 16, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' } });
