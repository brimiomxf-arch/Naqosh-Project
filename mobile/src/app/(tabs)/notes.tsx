import React, { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Copy, Pencil, Plus, Search, Share2, X } from 'lucide-react-native';
import { Button, Empty, Page, useColors, TText } from '../../components/ui';
import { NoteCard } from '../../components/NoteCard';
import { useApp } from '../../providers/AppProvider';
import { en } from '../../theme';

const filters = ['الكل', 'نص', 'صوت', 'رسم'];
export default function NotesScreen() {
  const { notes, settings } = useApp(); const c = useColors(); const [query, setQuery] = useState(''); const [filter, setFilter] = useState('الكل'); const [selected, setSelected] = useState<string[]>([]);
  const data = useMemo(() => notes.filter((note) => (filter === 'الكل' || note.type === filter) && `${note.title} ${note.body} ${note.summary || ''}`.toLowerCase().includes(query.toLowerCase())), [notes, filter, query]);
  const toggleSelected = (id: string) => setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const selectedNotes = notes.filter((note) => selected.includes(note.id));
  const textToExport = selectedNotes.map((note) => `${note.title}\n${note.body}${note.summary ? `\nالملخص: ${note.summary}` : ''}`).join('\n\n──────────\n\n');
  const copySelected = async () => { try { await Clipboard.setStringAsync(textToExport); setSelected([]); } catch { await Share.share({ message: textToExport }); } };
  const shareSelected = async () => { await Share.share({ message: textToExport }); };
  const editSelected = () => { const note = selectedNotes[0]; if (note) { setSelected([]); router.push({ pathname: '/editor', params: { id: note.id } }); } };
  return <Page title={selected.length ? `تم تحديد ${selected.length} ملاحظة` : 'نقوش'} subtitle={selected.length ? 'اختر إجراءً للملاحظات المحددة' : 'اضغط لعرض الملاحظة، أو اضغط مطولًا لتحديدها.'} right={selected.length ? <Pressable onPress={() => setSelected([])} style={[styles.iconButton,{backgroundColor:c.surface,borderColor:c.line}]}><X size={18} color={c.ink}/></Pressable> : <Button title="ملاحظة جديدة" onPress={() => router.push('/editor')} icon={<Plus size={16} color="white"/>} style={{ minHeight: 42, paddingHorizontal: 11 }}/> }>
    {selected.length ? <View style={[styles.actions,{backgroundColor:c.surface,borderColor:c.line}]}><Pressable onPress={shareSelected} style={styles.action}><Share2 size={18} color={c.accent}/><TText style={{color:c.ink,fontSize:10}}>مشاركة</TText></Pressable><Pressable onPress={() => void copySelected()} style={styles.action}><Copy size={18} color={c.accent}/><TText style={{color:c.ink,fontSize:10}}>نسخ</TText></Pressable>{selected.length === 1 ? <Pressable onPress={editSelected} style={styles.action}><Pencil size={18} color={c.accent}/><TText style={{color:c.ink,fontSize:10}}>تعديل</TText></Pressable> : null}</View> : null}
    <View style={[styles.search,{backgroundColor:c.surface,borderColor:c.line}]}><Search size={17} color={c.muted}/><TextInput value={query} onChangeText={setQuery} placeholder={settings.language === 'ar' ? 'ابحث في ملاحظاتك...' : 'Search notes...'} placeholderTextColor={c.muted} style={[styles.input,{color:c.ink,textAlign:settings.language === 'ar'?'right':'left'}]} returnKeyType="search"/><Pressable hitSlop={8} onPress={() => setQuery('')}><X size={16} color={c.muted}/></Pressable></View>
    <View style={styles.filters}>{filters.map((item) => { const active = filter === item; return <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filter,{backgroundColor:active?c.accent:c.surface,borderColor:active?c.accent:c.line}]}><TText style={{color:active?'#fff':c.muted,fontSize:11,fontWeight:'600'}}>{settings.language === 'en' ? en[item] : item}</TText></Pressable>; })}</View>
    {data.length ? <View style={{gap:11}}>{data.map((item) => <NoteCard key={item.id} note={item} selected={selected.includes(item.id)} onSelect={toggleSelected} onPress={() => selected.length ? toggleSelected(item.id) : router.push({pathname:'/note/[id]',params:{id:item.id}})}/>)}</View> : <Empty title="مساحتك جاهزة" text="اكتب أول فكرة تحب تحتفظ فيها." action="ملاحظة جديدة" onPress={() => router.push('/editor')}/>}
  </Page>;
}
const styles = StyleSheet.create({ search:{minHeight:46,borderRadius:13,borderWidth:1,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:12},input:{flex:1,minHeight:42,fontSize:12},filters:{flexDirection:'row',gap:7,marginVertical:2},filter:{minHeight:34,minWidth:48,paddingHorizontal:13,borderWidth:1,borderRadius:18,alignItems:'center',justifyContent:'center'},actions:{minHeight:68,borderRadius:16,borderWidth:1,flexDirection:'row',alignItems:'center',justifyContent:'space-around'},action:{minWidth:70,alignItems:'center',justifyContent:'center',gap:5},iconButton:{width:42,height:42,borderRadius:13,borderWidth:1,alignItems:'center',justifyContent:'center'}});
