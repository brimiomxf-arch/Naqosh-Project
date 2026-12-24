import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic, NotebookPen, Pencil, Play, Pause } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Path, Svg } from 'react-native-svg';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useApp, type Note } from '../providers/AppProvider';
import { formatLocalDate } from '../providers/AppProvider';
import { t, useColors } from './ui';

export function NoteCard({ note, onSelect, selected, onPress }: { note: Note; onSelect?: (id: string) => void; selected?: boolean; onPress?: () => void }) {
  const c = useColors(); const router = useRouter(); const { settings } = useApp();
  const Icon = note.type === 'صوت' ? Mic : note.type === 'رسم' ? Pencil : NotebookPen;
  return <Pressable onPress={() => onPress ? onPress() : router.push({ pathname: '/note/[id]', params: { id: note.id } })} onLongPress={() => onSelect?.(note.id)} delayLongPress={330} style={({ pressed }) => [styles.card, { backgroundColor: c.surface, borderColor: selected ? c.accent : c.line, borderWidth: selected ? 2 : 1, opacity: pressed ? .9 : 1 }]}>
    <View style={styles.meta}><View style={[styles.typeIcon, { backgroundColor: c.soft }]}><Icon size={15} color={c.accent}/></View><Text style={[styles.kind, { color: c.muted }]}>{t(note.type, settings.language)} · {formatLocalDate(note.createdAt, settings.language)}</Text>{selected ? <Text style={{ marginStart:'auto', color:c.accent, fontWeight:'800' }}>✓</Text> : null}</View>
    <Text numberOfLines={2} style={[styles.title, { color: c.ink, textAlign: settings.language === 'ar' ? 'right' : 'left' }]}>{note.title}</Text>
    {note.body ? <Text numberOfLines={3} style={[styles.body, { color: c.muted, textAlign: settings.language === 'ar' ? 'right' : 'left' }]}>{note.body}</Text> : null}
    {note.summary ? <View style={[styles.summary, { backgroundColor:c.soft }]}><Text style={{ color:c.accent, fontSize:10, fontWeight:'700', textAlign:settings.language === 'ar'?'right':'left' }}>ملخص ذكي</Text><Text numberOfLines={4} style={[styles.body,{color:c.ink,textAlign:settings.language==='ar'?'right':'left'}]}>{note.summary}</Text></View> : null}
    {note.type === 'رسم' && note.paths?.length ? <Svg width="100%" height={92} viewBox="0 0 340 110" style={styles.drawing}>{note.paths.map((path, i) => <Path key={i} d={path.d} stroke={path.color} strokeWidth={path.width} strokeLinecap="round" strokeLinejoin="round" fill="none"/>)}</Svg> : null}
    {note.type === 'صوت' && note.audioUri ? <VoiceControl note={note}/> : null}
    {note.videoUri ? <VideoAttachment uri={note.videoUri}/> : null}
  </Pressable>;
}

function VideoAttachment({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} nativeControls style={styles.video}/>;
}

function VoiceControl({ note }: { note: Note }) {
  const c = useColors(); const { session } = useApp(); const [source, setSource] = useState<string | null>(note.audioUri || null);
  const player = useAudioPlayer(source); const status = useAudioPlayerStatus(player);
  useEffect(() => { let live = true; if (!note.audioUri && note.mediaPath && session?.user.id) { import('../backend').then(({ supabase }) => supabase.storage.from('noqoosh-media').createSignedUrl(note.mediaPath!, 3600)).then(({ data }) => { if (live && data?.signedUrl) { setSource(data.signedUrl); player.replace(data.signedUrl); } }).catch(() => {}); } return () => { live = false; }; }, [note.audioUri, note.mediaPath, session?.user.id, player]);
  return <Pressable onPress={() => status.playing ? player.pause() : player.play()} style={[styles.audio, { backgroundColor: c.soft }]}><View style={[styles.play, { backgroundColor: c.accent }]}>{status.playing ? <Pause size={14} color="white" fill="white"/> : <Play size={14} color="white" fill="white"/>}</View><View style={styles.wave}>{Array.from({ length: 19 }, (_, i) => <View key={i} style={{ width: 3, height: 8 + ((i * 17) % 19), borderRadius: 2, backgroundColor: i < 11 ? c.accent : c.muted, opacity: .75 }}/>)}</View><Text style={{ color: c.muted, fontSize: 10 }}>{status.duration ? `${Math.floor(status.duration / 60)}:${String(Math.floor(status.duration % 60)).padStart(2, '0')}` : 'صوت'}</Text></Pressable>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 17, borderCurve: 'continuous', padding: 15, gap: 9 }, meta: { flexDirection: 'row', alignItems: 'center', gap: 7 }, typeIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, kind: { fontSize: 10 }, title: { fontSize: 15, fontWeight: '700', lineHeight: 22 }, body: { fontSize: 12, lineHeight: 20 }, summary: { borderRadius: 12, padding: 11, gap: 4 }, drawing: { borderRadius: 9, backgroundColor: '#fbfcfa', overflow: 'hidden' }, video: { width: '100%', height: 190, borderRadius: 12, overflow: 'hidden' }, audio: { minHeight: 43, borderRadius: 12, padding: 7, flexDirection: 'row', alignItems: 'center', gap: 9 }, play: { width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, wave: { flex: 1, height: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' } });
