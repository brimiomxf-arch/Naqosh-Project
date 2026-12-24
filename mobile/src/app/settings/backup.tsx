import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Download, Upload, AlertCircle, Check, Database, Calendar, FileText } from 'lucide-react-native';
import { Page, Panel, Button, TText, Label, useColors, useNotice } from '../../components/ui';
import { useApp } from '../../providers/AppProvider';
import { Paths, writeAsStringAsync, readAsStringAsync } from 'expo-file-system';
import Constants from 'expo-constants';

const SNAPSHOT_VERSION = 3; // schemaVersion = 3

interface Snapshot {
  schemaVersion: number;
  appName: string;
  appVersion: string;
  language: 'ar' | 'en';
  accentColor: string;
  currency: string;
  categories: {
    income: string[];
    expense: string[];
  };
  notes: any[];
  transactions: any[];
  trash: any[];
  debts: any[];
  goals: any[];
  budgets: any[];
  settings: {
    dark: boolean;
    hideBalances: boolean;
  };
  exportedAt: string;
}

function getCacheUri(): string {
  return (Paths as any).cache?.uri ?? (require('expo-file-system') as any).cacheDirectory;
}

export default function BackupSettings() {
  const c = useColors();
  const { exportBackup, importBackup, trash, notes, transactions } = useApp();
  const { notify, dialog } = useNotice();

  const handleExport = async () => {
    try {
      const filename = `noqoosh-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const uri = getCacheUri() + filename;

      // بناء الـ Snapshot مع الكافة البيانات المطلوبة
      const snapshot: Snapshot = {
        schemaVersion: SNAPSHOT_VERSION,
        appName: 'Noqoosh',
        appVersion: Constants.expoConfig?.version || '1.0.0',
        language: 'ar',
        accentColor: '#176d54', // اللون الافتراضي
        currency: 'SAR',
        categories: {
          income: ['راتب', 'عمل إضافي', 'إيداع'],
          expense: ['تسوق', 'طعام', 'مواصلات', 'فواتير', 'صحة', 'منزل', 'شخصي', 'ترفيه'],
        },
        notes: notes || [],
        transactions: transactions || [],
        trash: trash || [],
        debts: [],
        goals: [],
        budgets: [],
        settings: {
          dark: false,
          hideBalances: false,
        },
        exportedAt: new Date().toISOString(),
      };

      await writeAsStringAsync(uri, JSON.stringify(snapshot, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'نسخة احتياطية Noqoosh',
        });
      } else {
        notify('تم التصدير', `حفظ الملف في: ${uri}`);
      }
    } catch (error) {
      notify('خطأ في التصدير', 'حاول مرة أخرى');
    }
  };

  const handleImport = async () => {
    try {
      const pick = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (pick.canceled) return;

      const text = await readAsStringAsync(pick.assets[0].uri);
      const data = JSON.parse(text) as Snapshot;

      // التحقق من صحة النسخة الاحتياطية
      if (!Array.isArray(data.transactions) || !Array.isArray(data.notes)) {
        notify('خطأ', 'النسخة الاحتياطية غير صالحة');
        return;
      }

      // استيراد البيانات
      importBackup(text);

      // تنبيه عن سلة المهملات
      if (data.trash && data.trash.length > 0) {
        const items = data.trash.length;
        notify(`تحذير: ${items} عنصر في سلة المهملات`, 'فقط الحركات والملاحظات يمكن استعادتها من هذه النسخة.');
      }

      notify('تم الاسترداد', 'تم استيراد الملاحظات والحركات');
    } catch (error) {
      notify('خطأ في الاسترداد', 'الملف غير صالح أو لا يمكن قراءته');
    }
  };

  const backupData = exportBackup();
  const stats = {
    notes: (notes || []).length,
    transactions: (transactions || []).length,
    trash: trash?.length || 0,
  };

  return (
    <Page title="النسخ الاحتياطي" subtitle="صدّر بياناتك أو استرد نسخة سابقة">
      <ScrollView contentContainerStyle={{ gap: 16, padding: 8 }}>
        {/* إحصائيات البيانات */}
        <Panel style={styles.section}>
          <Label>إحصائيات البيانات</Label>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Database size={16} color={c.accent} />
              <TText style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>{stats.notes}</TText>
              <TText style={{ color: c.muted, fontSize: 11 }}>ملاحظات</TText>
            </View>
            <View style={styles.statItem}>
              <FileText size={16} color={c.accent} />
              <TText style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>{stats.transactions}</TText>
              <TText style={{ color: c.muted, fontSize: 11 }}>حركات</TText>
            </View>
            <View style={styles.statItem}>
              <AlertCircle size={16} color={c.accent} />
              <TText style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>{stats.trash}</TText>
              <TText style={{ color: c.muted, fontSize: 11 }}>في سلة المهملات</TText>
            </View>
          </View>
        </Panel>

        {/* معلومات النسخة */}
        <Panel style={styles.section}>
          <View style={styles.row}>
            <Label>schemaVersion</Label>
            <TText style={{ color: c.muted, fontSize: 13 }}>{SNAPSHOT_VERSION}</TText>
          </View>
          <View style={styles.row}>
            <Label>اللغة</Label>
            <TText style={{ color: c.muted, fontSize: 13 }}> العربية (حالية)</TText>
          </View>
          <View style={styles.row}>
            <Label>العملة</Label>
            <TText style={{ color: c.muted, fontSize: 13 }}>ر.س (SAR)</TText>
          </View>
          <View style={styles.row}>
            <Label>لون التطبيق</Label>
            <View style={[styles.colorBox, { backgroundColor: '#176d54' }]} />
          </View>
          <View style={styles.row}>
            <Label>الفئات</Label>
            <TText style={{ color: c.muted, fontSize: 13 }}>8 فئات محددة</TText>
          </View>
        </Panel>

        {/* أزرار التصدير والاستيراد */}
        <Panel style={styles.section}>
          <Button
            title="تصدير النسخة الاحتياطية"
            secondary
            icon={<Download size={15} color={c.ink} />}
            onPress={handleExport}
            style={{ width: '100%', height: 48 }}
          />

          <Button
            title="استرداد النسخة الاحتياطية"
            secondary
            icon={<Upload size={15} color={c.ink} />}
            onPress={handleImport}
            style={{ width: '100%', height: 48, marginTop: 8 }}
          />
        </Panel>

        {/* تحذير سلة المهملات */}
        {stats.trash > 0 && (
          <Panel style={styles.section}>
            <View style={styles.warningRow}>
              <Calendar size={16} color={c.accent} />
              <TText style={{ color: c.muted, fontSize: 13, marginLeft: 8 }}>
                عند استيراد النسخة الاحتياطية، سلة المهملات ستحتفظ بالروابط المشككة ({stats.trash} عنصر)
              </TText>
            </View>
            <TText style={{ color: c.muted, fontSize: 12, marginTop: 4, lineHeight: 16 }}>
              سيتم مراجعة التأثير على التقارير قبل الحذف النهائي. حركات غير موجودة أو ملاحظات محذوفة لن تُعرض في التقارير.
            </TText>
          </Panel>
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorBox: {
    width: 20,
    height: 20,
    borderRadius: 4,
  },
});