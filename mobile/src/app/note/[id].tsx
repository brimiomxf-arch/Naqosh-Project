import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, Pencil, Share2 } from 'lucide-react-native';
import { BackButton, Button, Empty, Page, useColors, TText } from '../../components/ui';
import { NoteCard } from '../../components/NoteCard';
import { useApp } from '../../providers/AppProvider';

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{id:string}>(); const { notes } = useApp(); const c = useColors(); const note = notes.find((item) => item.id === id);
  if (!note) return <Page title="الملاحظة" right={<BackButton/>}><Empty title="الملاحظة غير موجودة" text="ربما تم حذفها." action="العودة للملاحظات" onPress={() => router.replace('/(tabs)/notes')}/></Page>;
  const content = `${note.title}\n\n${note.body}${note.summary ? `\n\nالملخص الذكي\n${note.summary}` : ''}`;
  return <Page title="عرض الملاحظة" right={<BackButton/>}>
    <View style={{gap:14}}><NoteCard note={note} onPress={() => {}}/>
      <View style={{flexDirection:'row',gap:9}}><Button title="مشاركة" secondary icon={<Share2 size={16} color={c.ink}/>} onPress={() => void Share.share({message:content})} style={{flex:1}}/><Button title="نسخ" secondary icon={<Copy size={16} color={c.ink}/>} onPress={() => void Clipboard.setStringAsync(content)} style={{flex:1}}/></View>
      <Button title="تعديل الملاحظة" icon={<Pencil size={16} color="white"/>} onPress={() => router.push({pathname:'/editor',params:{id:note.id}})}/>
      {note.summary ? <TText style={{color:c.muted,fontSize:10,textAlign:'center'}}>يمكنك تعديل النص والملخص من زر تعديل الملاحظة.</TText>:null}
    </View>
  </Page>;
}
