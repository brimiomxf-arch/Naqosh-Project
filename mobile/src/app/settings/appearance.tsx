import React from 'react';
import { View, StyleSheet, Switch, ScrollView } from 'react-native';
import { Check, Languages, EyeOff, Palette } from 'lucide-react-native';
import { Page, Panel, Button, Label, useColors, TText } from '../../components/ui';
import { useApp } from '../../providers/AppProvider';
import { palettes } from '../../theme';

interface OptionProps {
  title: string;
  selected: boolean;
  onPress: () => void;
}

function Option({ title, selected, onPress }: OptionProps) {
  const c = useColors();
  return (
    <Button
      title={title}
      secondary
      selected={selected}
      onPress={onPress}
      style={{ flex: 1, minHeight: 36 }}
    />
  );
}

export default function AppearanceSettings() {
  const c = useColors();
  const { settings, setSettings } = useApp();

  return (
    <Page title="المظهر" subtitle="تخصيص مظهر التطبيق">
      <ScrollView contentContainerStyle={{ gap: 16, padding: 8 }}>
        {/* حالة السماوة */}
        <Panel style={styles.section}>
          <View style={styles.row}>
            <Label>المظهر</Label>
            <Switch
              value={settings.dark}
              onValueChange={(dark) => setSettings({ dark })}
              trackColor={{ false: '#cfd9d0', true: c.accent }}
            />
          </View>
          <View style={styles.description}>
            <TText style={{ color: c.muted, fontSize: 13 }}>
              {settings.dark ? 'مظهر داكن للاستخدام الليلي' : 'مظهر فاتح للاستخدام النهاري'}
            </TText>
          </View>
        </Panel>

        {/* إخفاء الأرصدة */}
        <Panel style={styles.section}>
          <View style={styles.row}>
            <Label>إخفاء الأرصدة</Label>
            <Switch
              value={settings.hideBalances}
              onValueChange={(hideBalances) => setSettings({ hideBalances })}
              trackColor={{ false: '#cfd9d0', true: c.accent }}
            />
          </View>
          <View style={styles.description}>
            <TText style={{ color: c.muted, fontSize: 13 }}>
              إخفاء المبالغ في الرئيسية والحركات والتقارير
            </TText>
          </View>
        </Panel>

        {/* لون التطبيق */}
        <Panel style={styles.section}>
          <Label>لون التطبيق</Label>
          <View style={styles.swatches}>
            {palettes.map((color) => (
              <Button
                key={color}
                title=""
                secondary
                selected={settings.accent === color}
                onPress={() => setSettings({ accent: color })}
                style={[styles.swatch, { backgroundColor: color }]}
              />
            ))}
          </View>
        </Panel>

        {/* اللغة */}
        <Panel style={styles.section}>
          <Label>اللغة</Label>
          <View style={styles.options}>
            <Option
              title="العربية"
              selected={settings.language === 'ar'}
              onPress={() => setSettings({ language: 'ar' })}
            />
            <Option
              title="English"
              selected={settings.language === 'en'}
              onPress={() => setSettings({ language: 'en' })}
            />
          </View>
        </Panel>

        {/* العملة */}
        <Panel style={styles.section}>
          <Label>العملة</Label>
          <TText style={{ color: c.muted, fontSize: 13, marginBottom: 8 }}>
            الأسعار المرجعية من البنك المركزي السعودي
          </TText>
          <View style={styles.currencyGrid}>
            {[
              { code: 'SAR', label: 'ر.س' },
              { code: 'USD', label: '$' },
              { code: 'EUR', label: '€' },
              { code: 'GBP', label: '£' },
              { code: 'JPY', label: '¥' },
            ].map((item) => (
              <Button
                key={item.code}
                title={item.label}
                secondary
                selected={settings.currency === item.code}
                onPress={() => setSettings({ currency: item.code })}
                style={{ flex: 1, minHeight: 36 }}
              />
            ))}
          </View>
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
    justifyContent: 'space-between',
  },
  description: {
    marginTop: 4,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  options: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
});