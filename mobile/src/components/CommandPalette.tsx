import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pressable, StyleSheet, View, TextInput, FlatList, Modal, Animated, Platform } from 'react-native';
import { Search, X, ChevronRight, Zap, BookOpen, Wallet, Target, CreditCard, Settings, Plus, Mic, Receipt, Clock, TrendingUp, HelpCircle } from 'lucide-react-native';
import { useColors, TText, Button } from './ui';
import { t } from './ui';
import { router } from 'expo-router';
import { useApp } from '../providers/AppProvider';

type CommandItem = {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  category: string;
  keywords: string[];
  action: () => void;
  shortcut?: string;
};

export function CommandPalette() {
  const { settings, transactions, notes } = useApp();
  const c = useColors();
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [items, setItems] = useState<CommandItem[]>([]);
  const inputRef = useRef<TextInput>(null);
  const listRef = useRef<FlatList<CommandItem>>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Build command items
  useEffect(() => {
    const income = transactions.filter((x) => x.amount > 0 && x.cat !== 'تحويل').reduce((a, x) => a + x.amount, 0);
    const expense = transactions.filter((x) => x.amount < 0 && x.cat !== 'تحويل').reduce((a, x) => a + Math.abs(x.amount), 0);
    const balance = transactions.reduce((a, x) => a + x.amount, 0);

    const baseItems: CommandItem[] = [
      // Navigation
      {
        id: 'new-note',
        title: t('ملاحظة جديدة', settings.language),
        description: t('أنشئ ملاحظة نصية', settings.language),
        icon: <BookOpen size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['note', 'ملاحظة', 'جديد', 'new'],
        action: () => router.push('/editor')
      },
      {
        id: 'voice-note',
        title: t('ملاحظة صوتية', settings.language),
        description: t('سجّل صوتًا جديدًا', settings.language),
        icon: <Mic size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['voice', 'صوت', 'تسجيل', 'record'],
        action: () => router.push({ pathname: '/editor', params: { type: 'صوت' } })
      },
      {
        id: 'drawing-note',
        title: t('رسم يدوي', settings.language),
        description: t('ارسم بخط اليد', settings.language),
        icon: <Plus size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['draw', 'رسم', 'خط', 'hand'],
        action: () => router.push({ pathname: '/editor', params: { type: 'رسم' } })
      },
      {
        id: 'scan-receipt',
        title: t('مسح فاتورة', settings.language),
        description: t('حلل المبلغ من الفاتورة', settings.language),
        icon: <Receipt size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['scan', 'مسح', 'فاتورة', 'receipt', 'ocr'],
        action: () => router.push('/scanner' as any)
      },
      {
        id: 'quick-expense',
        title: t('قيد سريع', settings.language),
        description: t('أضف مصروفًا بسرعة', settings.language),
        icon: <Zap size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['quick', 'سريع', 'قيد', 'expense'],
        action: () => router.push('/quick-expense' as any)
      },
      {
        id: 'record-income',
        title: t('تسجيل دخل', settings.language),
        description: t('أضف دخلاً جديداً', settings.language),
        icon: <TrendingUp size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['income', 'دخل', 'راتب', 'salary'],
        action: () => router.push('/income')
      },
      {
        id: 'view-transactions',
        title: t('عرض الحركات', settings.language),
        description: t('كل المصروفات والدخل', settings.language),
        icon: <Wallet size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['transactions', 'حركات', 'مصروفات', 'تاريخ'],
        action: () => router.push('/wallets')
      },
      {
        id: 'view-notes',
        title: t('كل الملاحظات', settings.language),
        description: t('تصفح جميع ملاحظاتك', settings.language),
        icon: <BookOpen size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['notes', 'ملاحظات', 'كل', 'all'],
        action: () => router.push('/notes')
      },
      {
        id: 'goals',
        title: t('أهداف الادخار', settings.language),
        description: t('إدارة أهدافك المالية', settings.language),
        icon: <Target size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['goals', 'أهداف', 'ادخار', 'savings'],
        action: () => router.push('/goals' as any)
      },
      {
        id: 'debts',
        title: t('الديون والمستحقات', settings.language),
        description: t('تتبع ما لك وما عليك', settings.language),
        icon: <CreditCard size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['debts', 'ديون', 'مستحقات', 'loans'],
        action: () => router.push('/debts' as any)
      },
      {
        id: 'settings',
        title: t('الإعدادات', settings.language),
        description: t('تخصيص التطبيق', settings.language),
        icon: <Settings size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['settings', 'إعدادات', 'تخصيص', 'config'],
        action: () => router.push('/(tabs)/settings')
      },
      {
        id: 'help',
        title: t('المساعدة', settings.language),
        description: t('دليل الاستخدام', settings.language),
        icon: <HelpCircle size={20} color={c.accent}/>,
        category: t('التنقل', settings.language),
        keywords: ['help', 'مساعدة', 'دليل', 'guide'],
        action: () => router.push('/help' as any)
      },

      // Quick actions with data
      {
        id: 'financial-health',
        title: t('مؤشر الصحة المالية', settings.language),
        description: `${t('الرصيد', settings.language)}: ${settings.hideBalances ? '••••' : balance} | ${t('الدخل', settings.language)}: ${settings.hideBalances ? '••••' : income} | ${t('المصروفات', settings.language)}: ${settings.hideBalances ? '••••' : expense}`,
        icon: <TrendingUp size={20} color={c.accent}/>,
        category: t('المالية', settings.language),
        keywords: ['health', 'صحة', 'مؤشر', 'مالي', 'financial'],
        action: () => { /* stays open for simulation */ }
      },
    ];

    setItems(baseItems);
  }, [transactions, notes, settings]);

  // Filter items based on query
  const filteredItems = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: any) => {
    if (e.nativeEvent.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
    } else if (e.nativeEvent.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.nativeEvent.key === 'Enter' && filteredItems[selectedIndex]) {
      filteredItems[selectedIndex].action();
      closePalette();
    } else if (e.nativeEvent.key === 'Escape') {
      closePalette();
    }
  }, [filteredItems, selectedIndex]);

  const openPalette = useCallback(() => {
    setVisible(true);
    setQuery('');
    setSelectedIndex(0);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    // Use setTimeout to ensure focus happens after the TextInput is rendered
    setTimeout(() => {
      if (Platform.OS === 'android') {
        // Android fallback - TextInput is auto-focused via autoFocus prop
      } else {
        (inputRef as any)?.current?.focus();
      }
    }, 100);
  }, [fadeAnim, slideAnim]);

  const closePalette = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 50, duration: 150, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setVisible(false);
    });
  }, [fadeAnim, slideAnim]);

  // Handle hardware back button on Android
  useEffect(() => {
    const subscription = Platform.select({
      default: require('react-native').BackHandler.addEventListener('hardwareBackPress', () => {
        if (visible) {
          closePalette();
          return true;
        }
        return false;
      }),
      android: require('react-native').BackHandler.addEventListener('hardwareBackPress', () => {
        if (visible) {
          closePalette();
          return true;
        }
        return false;
      })
    });
    return () => {
      subscription.remove();
    };
  }, [visible, closePalette]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closePalette}>
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Pressable onPress={closePalette} style={styles.backdrop} />
        <Animated.View style={[styles.container, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.searchBar}>
            <View style={styles.searchIconWrapper}>
              <Search size={20} color={c.muted} />
            </View>
            <TextInput
              ref={inputRef as any}
              value={query}
              onChangeText={setQuery}
              placeholder={t('ابحث عن أمر...', settings.language)}
              placeholderTextColor={c.muted}
              style={styles.searchInput}
              onKeyPress={handleKeyDown}
              autoFocus
              maxLength={100}
            />
            {query && (
              <Pressable onPress={() => setQuery('')} style={styles.clearBtn} accessibilityLabel={t('مسح البحث', settings.language)}>
                <X size={18} color={c.muted} />
              </Pressable>
            )}
          </View>

          {filteredItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Search size={32} color={c.muted} />
              <TText style={{ color: c.muted, fontSize: 14, marginTop: 8, textAlign: 'center' }}>
                {t('لا توجد نتائج لـ', settings.language)} "{query}"
              </TText>
              <TText style={{ color: c.muted, fontSize: 11, marginTop: 4, textAlign: 'center' }}>
                {t('جرب كلمات مفتاحية أخرى', settings.language)}
              </TText>
            </View>
          ) : (
            <FlatList
              ref={listRef as any}
              data={filteredItems}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() => { item.action(); closePalette(); }}
                  style={({ pressed }) => [
                    styles.item,
                    { backgroundColor: pressed ? c.soft : index === selectedIndex ? c.soft : c.surface, borderColor: c.line }
                  ]}
                >
                  <View style={styles.itemIconWrapper}>{item.icon}</View>
                  <View style={styles.itemContent}>
                    <TText style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>{item.title}</TText>
                    <TText style={{ color: c.muted, fontSize: 11, marginTop: 1 }}>{item.description}</TText>
                  </View>
                  <View style={styles.itemMeta}>
                    <TText style={{ color: c.muted, fontSize: 10 }}>{item.category}</TText>
                  </View>
                </Pressable>
              )}
              ListHeaderComponent={<View style={styles.listHeader}><TText style={{ color: c.muted, fontSize: 10, fontWeight: '700' }}>{t('النتائج', settings.language)} ({filteredItems.length})</TText></View>}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}

          <View style={styles.hint}>
            <TText style={{ color: c.muted, fontSize: 10 }}>
              {t('↑↓ للتنقل، Enter للتنفيذ، Escape للإغلاق', settings.language)}
            </TText>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const { absoluteFill } = StyleSheet;

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  backdrop: { ...absoluteFill, backgroundColor: '#0c1d1788' },
  container: {
    marginTop: 80,
    marginHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'white',
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    overflow: 'hidden',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e8eee8',
  },
  searchIconWrapper: { width: 24, alignItems: 'center' },
  searchInput: { flex: 1, fontSize: 16, color: '#0f1a12', paddingVertical: 8 },
  clearBtn: { padding: 4 },
  listHeader: { paddingHorizontal: 16, paddingVertical: 8 },
  listContent: { paddingBottom: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f0f4f0',
  },
  itemIconWrapper: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#f0f9f0', alignItems: 'center', justifyContent: 'center' },
  itemContent: { flex: 1, minWidth: 0 },
  itemMeta: { paddingHorizontal: 8 },
  emptyState: { padding: 40, alignItems: 'center' },
  hint: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e8eee8', backgroundColor: '#fafbfa' },
});