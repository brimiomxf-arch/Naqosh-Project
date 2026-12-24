import { Stack } from 'expo-router';
import { useColors } from '../../components/ui';

export default function SettingsLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: 'الإعدادات',
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.ink,
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: 'الإعدادات' }}
      />
      <Stack.Screen
        name="appearance"
        options={{ title: 'المظهر' }}
      />
      <Stack.Screen
        name="backup"
        options={{ title: 'النسخ الاحتياطي' }}
      />
      <Stack.Screen
        name="ai-setup"
        options={{ title: 'إعدادات الذكاء الاصطناعي' }}
      />
      <Stack.Screen
        name="trash"
        options={{ title: 'سلة المهملات' }}
      />
      <Stack.Screen
        name="advanced"
        options={{ title: 'متقدم' }}
      />
    </Stack>
  );
}