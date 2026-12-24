import React from 'react';
import { View, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { RotateCcw, Trash2, AlertCircle, Calendar, Tag, MessageSquare } from 'lucide-react-native';
import { Page, Panel, Button, TText, Label, useColors, useNotice } from '../../components/ui';
import { useApp, type Note, type Tx } from '../../providers/AppProvider';

type TrashItem = {
  id: string;
  type: 'note' | 'transaction';
  title: string;
  deletedAt: number;
  data: Note | Tx;
};

export default function TrashSettings() {
  const c = useColors();
  const { notify } = useNotice();
  const { trash, restore, deleteTransaction, deleteNote } = useApp();

  // تحويل سلة المهملات إلى تنسيق موحد
  const trashItems: TrashItem[] = React.useMemo(() => {
    return (trash || []).map((item: any) => ({
      id: item.id,
      type: 'amount' in item ? 'transaction' : 'note',
      title: 'title' in item ? item.title : item.name,
      deletedAt: item.deletedAt || Date.now(),
      data: item,
    }));
  }, [trash]);

  const handleRestore = (id: string) => {
    const item = trashItems.find((i) => i.id === id);
    if (!item) return;

    Alert.alert(
      'استعادة العنصر؟',
      `هل أنت متأكد من استعادة "${item.title}"؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'استعادة', style: 'default', onPress: () => restore(id) },
      ]
    );
  };

  const handleDeletePermanently = (id: string, title: string) => {
    Alert.alert(
      'حذف نهائي',
      `هل أنت متأكد من حذف "${title}" نهائيًا؟ لا يمكن استعادته أبداً.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: () => {
            // إبحار العنصر من السلة
            const item = trashItems.find((i) => i.id === id);
            if (item?.type === 'transaction') {
              deleteTransaction(id);
            } else {
              deleteNote(id);
            }
            notify('تم الحذف النهائي', 'تم حذف العنصر من السلة');
          },
        },
      ]
    );
  };

  const getTotalDeletedValue = () => {
    let total = 0;
    (trash || []).forEach((item: any) => {
      if ('amount' in item) {
        total += Math.abs(item.amount);
      }
    });
    return total;
  };

  const getDeletedByCategory = () => {
    const categories: Record<string, number> = {};
    (trash || []).forEach((item: any) => {
      if ('cat' in item) {
        categories[item.cat] = (categories[item.cat] || 0) + Math.abs(item.amount);
      }
    });
    return categories;
  };

  const handleExportTrash = () => {
    try {
      const trashBackup = JSON.stringify({
        version: 1,
        exportedAt: new Date().toISOString(),
        trash: trash || [],
        notes: [],
        transactions: [],
      });
      notify('تم تحضير سلة المهملات', 'شارك الملف الآن');
    } catch (error) {
      notify('خطأ', 'حاول مرة أخرى');
    }
  };

  const categories = getDeletedByCategory();
  const totalValue = getTotalDeletedValue();

  return (
    <Page title="سلة المهملات" subtitle="استعادة العناصر أو احذفها نهائيًا">
      <ScrollView contentContainerStyle={{ gap: 16, padding: 8 }}>
        {/* تحذير الروابط المشككة */}
        <Panel style={styles.section}>
          <View style={styles.warningRow}>
            <AlertCircle size={18} color={c.accent} />
            <TText style={{ color: c.muted, fontSize: 13, marginLeft: 8 }}>
              تحذير: قبل الحذف النهائي
            </TText>
          </View>
          <TText style={{ color: c.muted, fontSize: 12, lineHeight: 16, marginTop: 6 }}>
            عند استيراد النسخة الاحتياطية، سلة المهملات ستحتفظ بالروابط المشككة. فحص التقارير قبل الحذف النهائي.
            حركات غير موجودة أو ملاحظات محذوفة لن تظهر في التقارير.
          </TText>
        </Panel>

        {/* إحصائيات سلة المهملات */}
        <Panel style={styles.section}>
          <Label>إحصائيات السلة</Label>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <TText style={{ color: c.ink, fontSize: 18, fontWeight: '700' }}>{trashItems.length}</TText>
              <TText style={{ color: c.muted, fontSize: 11 }}>عنصر</TText>
            </View>
            <View style={styles.statItem}>
              <TText style={{ color: c.ink, fontSize: 18, fontWeight: '700' }}>{totalValue.toFixed(0)}</TText>
              <TText style={{ color: c.muted, fontSize: 11 }}>قيمة مجموعية (ر.س)</TText>
            </View>
          </View>

          {Object.keys(categories).length > 0 && (
            <>
              <Label style={{ marginTop: 12 }}>حسب الفئة</Label>
              <View style={styles.categoryList}>
                {Object.entries(categories).map(([cat, amount]) => (
                  <View key={cat} style={styles.categoryRow}>
                    <TText style={{ color: c.muted, fontSize: 11 }}>{cat}</TText>
                    <TText style={{ color: c.ink, fontSize: 11 }}>-{amount.toFixed(0)} ر.س</TText>
                  </View>
                ))}
              </View>
            </>
          )}
        </Panel>

        {/* قائمة العناصر في السلة */}
        <Panel style={styles.section}>
          <Label>العناصر في السلة</Label>
          {trashItems.length === 0 ? (
            <TText style={{ textAlign: 'center', color: c.muted, paddingVertical: 30 }}>
              سلة المهملات فارغة
            </TText>
          ) : (
            <FlashList
              data={trashItems}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.trashItem}>
                  <View style={styles.trashItemInfo}>
                    {item.type === 'transaction' ? (
                      <>
                        <Tag size={14} color={c.accent} />
                        <TText numberOfLines={1} style={{ color: c.ink, fontSize: 12, marginLeft: 6 }}>
                          {item.title}
                        </TText>
                        <TText style={{ color: c.muted, fontSize: 10, marginLeft: 'auto' }}>
                          {(item.data as Tx).cat}
                        </TText>
                        <TText style={{ color: c.ink, fontSize: 12, marginLeft: 'auto', fontWeight: '600' }}>
                          -{Math.abs((item.data as Tx).amount).toFixed(2)} ر.س
                        </TText>
                      </>
                    ) : (
                      <>
                        <MessageSquare size={14} color={c.accent} />
                        <TText numberOfLines={1} style={{ color: c.ink, fontSize: 12, marginLeft: 6 }}>
                          {item.title}
                        </TText>
                      </>
                    )}
                  </View>
                  <View style={styles.trashItemActions}>
                    <Pressable onPress={() => handleRestore(item.id)}>
                      <RotateCcw size={16} color={c.accent} />
                    </Pressable>
                    <Pressable onPress={() => handleDeletePermanently(item.id, item.title)}>
                      <Trash2 size={16} color={c.muted} />
                    </Pressable>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <TText style={{ textAlign: 'center', color: c.muted, paddingVertical: 20 }}>
                  لا توجد عناصر في السلة
                </TText>
              }
            />
          )}
        </Panel>

        {/* أزرار إجراءات السلة */}
        <Panel style={styles.section}>
          <View style={styles.buttonsRow}>
            <Button
              title="استعادة الكل"
              secondary
              icon={<RotateCcw size={15} color={c.ink} />}
              onPress={() => {
                const remaining = trashItems.length;
                if (remaining === 0) return;
                Alert.alert(
                  'استعادة كل العناصر؟',
                  `سيتم استعادة ${remaining} عنصر من السلة.`,
                  [
                    { text: 'إلغاء', style: 'cancel' },
                    { text: 'استعادة الكل', style: 'default', onPress: () => {
                      trashItems.forEach((item) => restore(item.id));
                      notify('تم الاستعادة', 'استرد الأنشطة جميعها');
                    }},
                  ]
                );
              }}
              style={{ flex: 1 }}
            />
            <Button
              title="تصدير السلة"
              secondary
              icon={<Calendar size={15} color={c.ink} />}
              onPress={handleExportTrash}
              style={{ flex: 1 }}
            />
          </View>
          <View style={styles.buttonsRow}>
            <Button
              title="مسح الكل نهائيًا"
              secondary
              icon={<Trash2 size={15} color={c.muted} />}
              onPress={() => {
                if (trashItems.length === 0) return;
                Alert.alert(
                  'مسح الكل نهائيًا؟',
                  `هذا سيؤدي إلى حذف جميع ${trashItems.length} عنصر نهائيًا بدون استعادة.`,
                  [
                    { text: 'إلغاء', style: 'cancel' },
                    { text: 'مسح الكل', style: 'destructive', onPress: () => {
                      trashItems.forEach((item) => {
                        if (item.type === 'transaction') {
                          deleteTransaction(item.id);
                        } else {
                          deleteNote(item.id);
                        }
                      });
                      notify('تم المسح النهائي', 'تم مسح جميع العناصر');
                    }},
                  ]
                );
              }}
              style={{ flex: 1 }}
            />
            <Button
              title="إغلاق"
              secondary
              onPress={() => {
                // إغلاق الصفحة عبر الراوتر
              }}
              style={{ flex: 1 }}
            />
          </View>
        </Panel>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  categoryList: {
    marginTop: 8,
    gap: 6,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5ece4',
  },
  trashItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5ece4',
  },
  trashItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  trashItemActions: {
    flexDirection: 'row',
    gap: 12,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
});