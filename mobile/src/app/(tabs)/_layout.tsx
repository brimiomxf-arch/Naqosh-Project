import { Tabs } from 'expo-router';
import { Home, ChartNoAxesCombined, WalletCards, NotebookPen, SlidersHorizontal } from 'lucide-react-native';
import { useColors } from '../../components/ui';
import { useApp } from '../../providers/AppProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const icons = { index: Home, notes: NotebookPen, wallets: WalletCards, reports: ChartNoAxesCombined, settings: SlidersHorizontal };
const arTitles = { index: 'الرئيسية', notes: 'ملاحظاتي', wallets: 'المحافظ', reports: 'التقارير', settings: 'الإعدادات' };
const enTitles = { index: 'Home', notes: 'Notes', wallets: 'Wallets', reports: 'Reports', settings: 'Settings' };

export default function TabLayout() {
  const c = useColors(); const { settings } = useApp(); const insets = useSafeAreaInsets();
  return <Tabs screenOptions={({ route }) => {
    const name = route.name as keyof typeof icons; const Icon = icons[name];
    return { headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted,
      tabBarStyle: { height: 66 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 7), backgroundColor: c.surface, borderTopColor: c.line },
      tabBarShowLabel: true,
      tabBarLabelStyle: { fontSize: 10, lineHeight: 14, fontWeight: '600', marginBottom: 1 },
      tabBarLabel: settings.language === 'ar' ? arTitles[name] : enTitles[name],
      tabBarIcon: ({ color, size, focused }) => <Icon color={color} size={size} strokeWidth={focused ? 2.5 : 1.8}/> };
  }}>
    <Tabs.Screen name="index"/><Tabs.Screen name="notes"/><Tabs.Screen name="wallets"/><Tabs.Screen name="reports"/><Tabs.Screen name="settings"/>
  </Tabs>;
}
