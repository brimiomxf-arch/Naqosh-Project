import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Download, ImagePlus, Printer, ReceiptText, Trash2 } from 'lucide-react-native';
import { BackButton, Button, Label, Page, Panel, TText, useColors, useNotice } from '../components/ui';
import { useApp } from '../providers/AppProvider';
import { formatMoney, en } from '../theme';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, settings } = useApp(); const item = transactions.find((row) => row.id === id); const c = useColors(); const { notify, dialog } = useNotice();
  const [busy, setBusy] = useState(false); const [attachment, setAttachment] = useState<string | null>(null);
  useEffect(() => { if (id) AsyncStorage.getItem(`nuqosh.receipt.image.${id}`).then(setAttachment).catch(() => {}); }, [id]);
  const attachImage = async () => { try { const result = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true }); if (!result.canceled && result.assets[0]) { setAttachment(result.assets[0].uri); await AsyncStorage.setItem(`nuqosh.receipt.image.${id}`, result.assets[0].uri); } } catch { notify('تعذر إرفاق الصورة', 'حاول اختيار الصورة مرة أخرى.'); } };
  const removeImage = async () => { setAttachment(null); await AsyncStorage.removeItem(`nuqosh.receipt.image.${id}`).catch(() => {}); };
  if (!item) return <Page title="الإيصال" right={<BackButton/>}><Panel><Label>لم يتم العثور على الحركة</Label><TText style={{ color: c.muted }}>قد تكون حُذفت أو لم تعد متاحة.</TText></Panel>{dialog}</Page>;
  const date = new Intl.DateTimeFormat(settings.language === 'ar' ? 'ar-SA' : 'en-US', { dateStyle: 'long', timeStyle: 'short' }).format(item.createdAt);
  const category = settings.language === 'en' ? en[item.cat] || item.cat : item.cat;
  const receiptNumber = `NQ-${item.id.slice(-8).toUpperCase()}`;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:Arial,sans-serif;color:#173f34;background:#fff;padding:28px;max-width:620px;margin:auto}.brand{text-align:center;padding:20px;border-bottom:1px dashed #b9c9bd}.logo{font-size:26px;font-weight:800;color:#176d54}.muted{color:#6d8076;font-size:13px}.amount{font-size:32px;font-weight:800;text-align:center;padding:28px 8px;color:#176d54}.line{display:flex;justify-content:space-between;gap:20px;padding:15px 4px;border-bottom:1px solid #e4ebe4}.label{color:#71837a}.value{font-weight:700;text-align:left}.photo{display:block;max-width:100%;max-height:440px;object-fit:contain;margin:24px auto}.foot{text-align:center;color:#75877d;font-size:11px;margin-top:26px}</style></head><body><div class="brand"><div class="logo">نقوش</div><div class="muted">إيصال حركة مالية</div></div><div class="amount">${item.amount > 0 ? '+' : '−'}${escapeHtml(formatMoney(Math.abs(item.amount), settings.currency, settings.language))}</div><div class="line"><span class="label">نوع الحركة</span><span class="value">${item.amount > 0 ? 'دخل' : 'مصروف'}</span></div><div class="line"><span class="label">البيان</span><span class="value">${escapeHtml(item.name)}</span></div><div class="line"><span class="label">الفئة</span><span class="value">${escapeHtml(category)}</span></div><div class="line"><span class="label">المحفظة</span><span class="value">${escapeHtml(item.wallet)}</span></div><div class="line"><span class="label">التاريخ</span><span class="value">${escapeHtml(date)}</span></div><div class="line"><span class="label">رقم الإيصال</span><span class="value">${receiptNumber}</span></div>${attachment ? `<img class="photo" src="${escapeHtml(attachment)}"/>` : ''}<div class="foot">إيصال شخصي توضيحي من تطبيق نقوش · ليس فاتورة ضريبية</div></body></html>`;
  const print = async () => { setBusy(true); try { await Print.printAsync({ html }); } catch { notify('تعذرت الطباعة', 'تحقق من خدمة الطباعة في جهازك ثم حاول مجددًا.'); } finally { setBusy(false); } };
  const savePdf = async () => { setBusy(true); try { const file = await Print.printToFileAsync({ html }); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: 'إيصال نقوش PDF' }); else notify('تم تجهيز PDF', file.uri); } catch { notify('تعذر تجهيز PDF', 'حاول مرة أخرى.'); } finally { setBusy(false); } };
  return <Page title="إيصال الحركة" subtitle={receiptNumber} right={<BackButton/>}>
    <Panel style={styles.receipt}><View style={[styles.logo, { backgroundColor: c.soft }]}><ReceiptText size={22} color={c.accent}/><View><TText style={{ color: c.accent, fontSize: 19, fontWeight: '800' }}>نقوش</TText><TText style={{ color: c.muted, fontSize: 10 }}>إيصال شخصي توضيحي</TText></View></View><View style={[styles.amountBox, { backgroundColor: c.soft }]}><TText style={{ color: item.amount > 0 ? '#23815d' : c.ink, fontSize: 27, fontWeight: '800', textAlign: 'center' }}>{item.amount > 0 ? '+' : '−'}{settings.hideBalances ? '••••' : formatMoney(Math.abs(item.amount), settings.currency, settings.language)}</TText><TText style={{ color: c.muted, textAlign: 'center', fontSize: 11 }}>{item.amount > 0 ? 'دخل' : 'مصروف'}</TText></View>{[["البيان", item.name], ["الفئة", category], ["المحفظة", item.wallet], ["التاريخ", date], ["رقم الإيصال", receiptNumber]].map(([label, value]) => <View key={label} style={[styles.row, { borderBottomColor: c.line }]}><TText style={{ color: c.muted, fontSize: 12 }}>{label}</TText><TText style={{ color: c.ink, fontSize: 12, fontWeight: '700', flexShrink: 1, textAlign: 'left' }}>{value}</TText></View>)}<TText style={{ color: c.muted, fontSize: 9, lineHeight: 15, textAlign: 'center', marginTop: 10 }}>إيصال شخصي توضيحي، لا يُعد فاتورة ضريبية معتمدة.</TText></Panel>
    <Button title={attachment ? 'تغيير صورة الإيصال' : 'إرفاق صورة الفاتورة أو الإيصال'} secondary icon={<ImagePlus size={17} color={c.ink}/>} onPress={attachImage}/>
    {attachment ? <Panel style={{ gap: 9 }}><Image source={{ uri: attachment }} style={styles.attachment}/><Button title="إزالة الصورة" secondary icon={<Trash2 size={15} color={c.ink}/>} onPress={removeImage}/></Panel> : null}
    <View style={styles.actions}><Button title={busy ? 'جارٍ التجهيز...' : 'طباعة'} disabled={busy} icon={<Printer size={16} color="white"/>} onPress={print} style={{ flex: 1 }}/><Button title="حفظ / مشاركة PDF" disabled={busy} secondary icon={<Download size={16} color={c.ink}/>} onPress={savePdf} style={{ flex: 1 }}/></View>
    {dialog}
  </Page>;
}

const styles = StyleSheet.create({ receipt: { padding: 21, gap: 0 }, logo: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 17 }, amountBox: { borderRadius: 16, padding: 18, gap: 6, marginBottom: 12 }, row: { minHeight: 49, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 15, borderBottomWidth: StyleSheet.hairlineWidth }, actions: { flexDirection: 'row', gap: 9 }, attachment: { width: '100%', height: 260, borderRadius: 14, resizeMode: 'contain' } });
