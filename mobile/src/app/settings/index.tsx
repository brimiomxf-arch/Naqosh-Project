import React from 'react';
import { View, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { UserRound, Moon, EyeOff, Download, Languages, Sparkles, Shield, Bug, RefreshCw } from 'lucide-react-native';
import { Page, Panel, Button, TText, useColors, useNotice, t } from '../../components/ui';
import { useApp } from '../../providers/AppProvider';
import { currencyOptions } from '../../theme';

interface SettingsItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  route: string;
  requiredAuth?: boolean;
}

export default function SettingsScreen() {
  const c = useColors();
  const { settings, session, exportBackup, importBackup, trash } = useApp();
  const { notify } = useNotice();

  const settingsItems: SettingsItem[] = [
    {
      id: 'account',
      title: session?.user.email || (session ? 'الحساب' : 'إنشاء حساب'),
      description: session ? 'حسابك المحلّي' : 'انشئ حسابًا للمزامنة السحابية',
      icon: <UserRound size={18} color={c.accent} />,
      route: '/account',
    },
    !session && {
      id: 'create-account',
      title: 'إنشاء حساب',
      description: 'ابدأ المزامنة عبر السحابة',
      icon: <UserRound size={18} color={c.accent} />,
      route: '/account',
    },
    {
      id: 'appearance',
      title: 'المظهر',
      description: settings.dark ? 'مظهر داكن' : 'مظهر فاتح',
      icon: <Moon size={18} color={c.accent} />,
      route: '/settings/appearance',
    },
    {
      id: 'hide-balances',
      title: 'إخفاء الأرصدة',
      description: 'إخفاء المبالغ في الرئيسية والحركات',
      icon: <EyeOff size={18} color={c.accent} />,
      route: '/settings/appearance', // مدمجة مع المظهر
    },
    {
      id: 'ai-setup',
      title: 'المساعد الذكي العائم',
      description: 'تفعيل الذكاء الاصطناعي للمساعدة',
      icon: <Sparkles size={18} color={c.accent} />,
      route: '/settings/ai-setup',
    },
    {
      id: 'backup',
      title: 'النسخ الاحتياطي',
      description: 'صدّر أو استرجع بياناتك',
      icon: <Download size={18} color={c.accent} />,
      route: '/settings/backup',
    },
    {
      id: 'currency',
      title: 'العملة',
      description: settings.currency,
      icon: <TText style={{ color: c.accent, fontWeight: '800', fontSize: 14 }}>ر.س</TText>,
      route: '/settings/appearance',
    },
    {
      id: 'language',
      title: 'اللغة',
      description: settings.language === 'ar' ? 'العربية' : 'English',
      icon: <Languages size={18} color={c.accent} />,
      route: '/settings/appearance',
    },
    {
      id: 'color',
      title: 'لون التطبيق',
      description: 'لون مميز حسب التفضيل',
      icon: <View style={{ width: 20, height: 20, borderRadius: 4, backgroundColor: settings.accent }} />,
      route: '/settings/appearance',
    },
    {
      id: 'trash',
      title: 'سلة المهملات',
      description: `${trash.length} عنصر`,
      icon: <Shield size={18} color={c.accent} />,
      route: '/settings/trash',
    },
    {
      id: 'troubleshooting',
      title: 'مركز الشؤون الإصلاحية',
      description: 'حلول سريعة للمشكلات الشائعة',
      icon: <Bug size={18} color={c.accent} />,
      route: '/settings/advanced',
    },
    {
      id: 'updates',
      title: 'تحديث التطبيق',
      description: 'تحقق من التحديثات الأخيرة',
      icon: <RefreshCw size={18} color={c.accent} />,
      route: '/settings/advanced',
    },
  ].filter(Boolean) as SettingsItem[];

  return (
    <Page title="الإعدادات" subtitle="اختر المظهر واللغة والعملة التي تناسبك.">
      <FlashList
        data={settingsItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Panel style={styles.panel}>
            <Button
              title={item.title}
              secondary
              onPress={() => router.push(item.route as never)}
              style={{ minHeight: 38 }}
            />
          </Panel>
        )}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: 8,
  },
});