import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { LogIn, LogOut, ShieldCheck, UserPlus } from 'lucide-react-native';
import { BackButton, Button, Label, Page, Panel, useColors, TText, useNotice } from '../components/ui';
import { useApp } from '../providers/AppProvider';
import { supabase } from '../backend';

export default function AccountScreen() {
  const c = useColors();
  const { session, sync, signIn, signUp, signOut } = useApp();
  const { notify, dialog } = useNotice();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [displayName, setDisplayName] = useState(String(session?.user.user_metadata?.display_name || ''));
  const [savingProfile, setSavingProfile] = useState(false);

  const resetPassword = async () => {
    if (!email.trim()) {
      notify('أدخل البريد الإلكتروني', 'نحتاج بريدك لإرسال رابط إعادة التعيين.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: 'noqoosh://reset-password',
    });
    setBusy(false);
    if (error) {
      notify('خطأ في إرسال الرابط', error.message);
    } else {
      notify('تم إرسال الرابط', 'تفقد بريدك الإلكتروني (بما في ذلك الرسائل المزعجة) لإعادة تعيين كلمة المرور.');
      setResetMode(false);
    }
  };

  const submit = async () => {
    if (resetMode) {
      await resetPassword();
      return;
    }
    if (!email.trim() || password.length < 8) {
      notify('تحقق من البيانات', 'اكتب بريدك وكلمة مرور من ٨ أحرف على الأقل.');
      return;
    }
    setBusy(true);
    const message = mode === 'signin' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (message) {
      notify(mode === 'signup' ? 'تحقق من بريدك' : 'تعذر تسجيل الدخول', message);
    } else {
      router.back();
    }
  };

  const logout = async () => {
    try {
      await signOut();
      router.back();
    } catch {
      notify('تعذر تسجيل الخروج');
    }
  };

  const saveProfile = async () => {
    const name = displayName.trim();
    if (!name) {
      notify('أدخل اسمًا للملف الشخصي');
      return;
    }
    setSavingProfile(true);
    const { error } = await supabase.auth.updateUser({ data: { display_name: name } });
    setSavingProfile(false);
    notify(error ? 'تعذر حفظ الاسم' : 'تم تحديث الملف الشخصي', error?.message);
  };

  return (
    <Page title={session ? 'الملف الشخصي' : resetMode ? 'إعادة تعيين كلمة المرور' : mode === 'signup' ? 'إنشاء حساب' : 'تسجيل الدخول'} subtitle="بياناتك وملاحظاتك تبقى معك على أجهزتك." right={<BackButton/>}>
      {session ? (
        <Panel style={styles.panel}>
          <View style={[styles.avatar, { backgroundColor: c.soft }]}>
            <ShieldCheck size={23} color={c.accent}/>
          </View>
          <Label style={{ fontSize: 16 }}>{session.user.email}</Label>
          <TText style={{ color: c.muted, fontSize: 11 }}>
            {sync === 'saved' ? 'ملاحظاتك وحركاتك متزامنة' : sync === 'error' ? 'تحقق من تشغيل إعداد قاعدة البيانات' : 'جارٍ مزامنة بيانات حسابك'}
          </TText>
          <Label>الاسم المعروض</Label>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="اسمك"
            placeholderTextColor={c.muted}
            style={[styles.input, { width: '100%', color: c.ink, borderColor: c.line, textAlign: 'right' }]}
            maxLength={50}
          />
          <Button title={savingProfile ? 'جارٍ الحفظ...' : 'حفظ الملف الشخصي'} disabled={savingProfile} onPress={saveProfile}/>
          <Button title="تسجيل الخروج" secondary icon={<LogOut size={16} color={c.ink}/>} onPress={logout} style={{ marginTop: 4, marginBottom: 4, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: 'transparent', borderWidth: 1, borderColor: c.line, borderRadius: 8, width: '100%' }} />
        </Panel>
      ) : (
        <Panel style={styles.form}>
          <TText style={{ color: c.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' }}>
            {resetMode ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لتغيير كلمة المرور.' : 'أنشئ حسابًا لحفظ ملاحظاتك وحركاتك سحابيًا. تبقى بياناتك محمية بحسابك.'}
          </TText>
          <Label>البريد الإلكتروني</Label>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            placeholder="name@example.com"
            placeholderTextColor={c.muted}
            style={[styles.input, { color: c.ink, borderColor: c.line }]}
            textContentType="emailAddress"
          />
          {!resetMode && (
            <>
              <Label>كلمة المرور</Label>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="٨ أحرف على الأقل"
                placeholderTextColor={c.muted}
                style={[styles.input, { color: c.ink, borderColor: c.line }]}
                textContentType={mode === 'signup' ? 'newPassword' : 'password'}
              />
            </>
          )}
          <Button
            title={busy ? 'جارٍ التحقق...' : resetMode ? 'إرسال رابط التعيين' : mode === 'signup' ? 'إنشاء حساب' : 'تسجيل الدخول'}
            disabled={busy}
            icon={resetMode ? undefined : mode === 'signup' ? <UserPlus size={17} color="white"/> : <LogIn size={17} color="white"/>}
            onPress={submit}
          />
          {!resetMode && mode === 'signin' && (
            <Pressable onPress={() => setResetMode(true)} style={{ alignItems: 'center', marginVertical: 4 }}>
              <TText style={{ color: c.muted, fontSize: 12 }}>نسيت كلمة المرور؟</TText>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              if (resetMode) {
                setResetMode(false);
              } else {
                setMode(mode === 'signup' ? 'signin' : 'signup');
              }
            }}
            style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <TText style={{ color: c.accent, fontWeight: '700', fontSize: 12 }}>
              {resetMode ? 'العودة لتسجيل الدخول' : mode === 'signup' ? 'لديك حساب؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابًا'}
            </TText>
          </Pressable>
        </Panel>
      )}
      {dialog}
    </Page>
  );
}

const styles = StyleSheet.create({
  panel: { alignItems: 'center', paddingVertical: 24, gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  form: { gap: 12, padding: 18 },
  input: { minHeight: 46, borderRadius: 11, borderWidth: 1, paddingHorizontal: 12, fontSize: 13, textAlign: 'left' }
});
