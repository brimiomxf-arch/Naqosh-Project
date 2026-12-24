import React, { useState, useEffect, useCallback } from 'react';
import { Pressable, StyleSheet, TextInput, View, ScrollView, Dimensions, Animated, Easing, Image } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { Path, Svg } from 'react-native-svg';
import { BackButton, Button, Label, Page, Panel, useColors, TText, useNotice } from '../components/ui';
import { useApp, type Note } from '../providers/AppProvider';
import { palettes } from '../theme';
import { persistLocalMedia } from '../media';
import { askProvider, transcribeWithProvider } from '../ai';
import { readAiProviderConfig } from '../aiKey';
import { Camera, Mic, Pause, Sparkles, Trash2, Image as ImageIcon, FileText, Video } from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function EditorScreen() {
  const { id, type: requestedType } = useLocalSearchParams<{ id?: string; type?: string }>();
  const { notes, saveNote, settings } = useApp();
  const c = useColors();
  const { notify, dialog } = useNotice();
  const existing = notes.find((item) => item.id === id);

  const [title, setTitle] = useState(existing?.title || '');
  const [body, setBody] = useState(existing?.body || '');
  const [summary, setSummary] = useState(existing?.summary || '');
  const [aiBusy, setAiBusy] = useState(false);
  const initialType = (existing?.type || requestedType || 'نص') as Note['type'];
  const [type, setType] = useState<Note['type']>(initialType);
  const [attachments, setAttachments] = useState<any[]>(existing?.attachments || []);
  const [videoUri, setVideoUri] = useState(existing?.videoUri || '');
  const videoPlayer = useVideoPlayer(videoUri || null);
  const [audioUri, setAudioUri] = useState(existing?.audioUri || '');
  const [saving, setSaving] = useState(false);
  const [recordingAnim] = useState(new Animated.Value(1));

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document' });
  const recStatus = useAudioRecorderState(recorder);
  const selectedAudio = audioUri || existing?.audioUri || '';

  const startRecordingAnimation = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(recordingAnim, { toValue: 1.2, duration: 500, useNativeDriver: true }),
        Animated.timing(recordingAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  }, [recordingAnim]);

  const stopRecordingAnimation = useCallback(() => {
    recordingAnim.stopAnimation();
    Animated.timing(recordingAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [recordingAnim]);

  const startVoice = async () => {
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted) {
      notify('إذن الميكروفون مطلوب', 'فعّل إذن الميكروفون في إعدادات الجهاز لتسجيل الملاحظة.');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      startRecordingAnimation();
    } catch {
      notify('تعذر بدء التسجيل', 'تحقق من إذن الميكروفون ثم حاول مرة أخرى.');
    }
  };

  const stopVoice = async () => {
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (recorder.uri) setAudioUri(recorder.uri);
      stopRecordingAnimation();
    } catch {
      notify('تعذر إيقاف التسجيل');
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsMultipleSelection: true,
    });
    if (!result.canceled) {
      const newAttachments = [...attachments, ...result.assets.map(a => ({ uri: a.uri, type: 'image' }))];
      setAttachments(newAttachments);
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 0.7,
    });
    if (!result.canceled) {
      setVideoUri(result.assets[0].uri);
    }
  };

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
    if (!result.canceled) {
      const newAttachments = [...attachments, { uri: result.assets[0].uri, name: result.assets[0].name, type: 'file' }];
      setAttachments(newAttachments);
    }
  };

  const removeAttachment = (index: number) => {
    const newAttachments = [...attachments];
    newAttachments.splice(index, 1);
    setAttachments(newAttachments);
  };

  const submit = async () => {
    if (!title.trim()) {
      notify('اكتب عنوانًا', 'أضف عنوانًا قبل حفظ الملاحظة.');
      return;
    }
    setSaving(true);
    try {
      await saveNote({
        id: existing?.id,
        title: title.trim(),
        body,
        summary: summary || undefined,
        type,
        audioUri: selectedAudio || recorder.uri || undefined,
        videoUri: videoUri || undefined,
        attachments,
      });
      router.back();
    } catch (error) {
      notify('تعذر حفظ الملاحظة', error instanceof Error ? error.message : 'تحقق من اتصالك ثم حاول مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page title={existing ? 'تحرير الملاحظة' : 'ملاحظة جديدة'} subtitle="احفظ فكرتك في مساحتك." right={<BackButton />}>
      <ScrollView style={{ flex: 1 }}>
        <Panel style={{ gap: 12 }}>
          <Label>عنوان الملاحظة</Label>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="فكرة عابرة، لا تخليها تروح..."
            placeholderTextColor={c.muted}
            style={[styles.input, { color: c.ink, borderColor: c.line, textAlign: 'right' }]}
          />

          <Label>المرفقات</Label>
          <View style={styles.attachmentButtons}>
            <Pressable onPress={pickImage} style={[styles.attachBtn, { backgroundColor: c.soft }]}>
              <ImageIcon size={20} color={c.accent} />
              <TText style={{ fontSize: 10, color: c.ink }}>صورة</TText>
            </Pressable>
            <Pressable onPress={pickVideo} style={[styles.attachBtn, { backgroundColor: c.soft }]}>
              <Video size={20} color={c.accent} />
              <TText style={{ fontSize: 10, color: c.ink }}>فيديو</TText>
            </Pressable>
            <Pressable onPress={pickFile} style={[styles.attachBtn, { backgroundColor: c.soft }]}>
              <FileText size={20} color={c.accent} />
              <TText style={{ fontSize: 10, color: c.ink }}>ملف</TText>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.attachmentsList}>
            {attachments.map((item, index) => (
              <View key={index} style={styles.attachmentItem}>
                {item.type === 'image' ? (
                  <Image source={{ uri: item.uri }} style={styles.attachmentThumb} />
                ) : (
                  <View style={[styles.attachmentThumb, { backgroundColor: c.line, justifyContent: 'center', alignItems: 'center' }]}>
                    <FileText size={24} color={c.muted} />
                    <TText numberOfLines={1} style={{ fontSize: 8, paddingHorizontal: 4 }}>{item.name || 'ملف'}</TText>
                  </View>
                )}
                <Pressable onPress={() => removeAttachment(index)} style={styles.removeAttach}>
                  <Trash2 size={12} color="white" />
                </Pressable>
              </View>
            ))}
          </ScrollView>

          {videoUri ? (
            <View style={{ gap: 7 }}>
              <VideoView player={videoPlayer} nativeControls style={styles.video}/>
              <Button title="إزالة الفيديو" secondary icon={<Trash2 size={15} color={c.ink}/>} onPress={() => setVideoUri('')}/>
            </View>
          ) : null}

          <View style={styles.typeRow}>
            {(['نص', 'صوت', 'رسم'] as const).map((value) => (
              <Pressable
                key={value}
                onPress={() => setType(value)}
                style={[styles.type, { backgroundColor: type === value ? c.soft : c.bg, borderColor: type === value ? c.accent : c.line }]}
              >
                <TText style={{ color: type === value ? c.accent : c.muted, fontSize: 11, fontWeight: '700' }}>{value}</TText>
              </Pressable>
            ))}
          </View>

          {type === 'صوت' ? (
            <View style={styles.voiceContainer}>
              <Animated.View style={[styles.micBtn, { transform: [{ scale: recordingAnim }], backgroundColor: recStatus.isRecording ? '#fdecea' : c.soft }]}>
                <Pressable onPress={recStatus.isRecording ? stopVoice : startVoice}>
                  <Mic size={32} color={recStatus.isRecording ? '#bd5148' : c.accent} />
                </Pressable>
              </Animated.View>
              <TText style={{ color: c.muted, fontSize: 12, marginTop: 8 }}>
                {recStatus.isRecording ? `جاري التسجيل... ${Math.floor(recStatus.durationMillis / 1000)} ثانية` : selectedAudio ? 'التسجيل جاهز' : 'اضغط للبدء'}
              </TText>
            </View>
          ) : null}

          <Label>المحتوى</Label>
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            textAlignVertical="top"
            placeholder="اكتب أفكارك هنا..."
            placeholderTextColor={c.muted}
            style={[styles.body, { color: c.ink, borderColor: c.line, textAlign: 'right', minHeight: 150 }]}
          />

          <Button
            title={saving ? 'جارٍ الحفظ...' : 'حفظ الملاحظة'}
            disabled={saving}
            onPress={submit}
            style={{ marginTop: 12 }}
          />
        </Panel>
      </ScrollView>
      {dialog}
    </Page>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15 },
  body: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14 },
  typeRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginVertical: 8 },
  type: { padding: 8, borderWidth: 1, borderRadius: 8, minWidth: 80, alignItems: 'center' },
  attachmentButtons: { flexDirection: 'row', gap: 10, marginBottom: 5 },
  attachBtn: { flex: 1, height: 50, borderRadius: 10, justifyContent: 'center', alignItems: 'center', gap: 4 },
  attachmentsList: { flexDirection: 'row', marginVertical: 5 },
  attachmentItem: { marginRight: 10, width: 80, height: 80, borderRadius: 10, overflow: 'hidden' },
  attachmentThumb: { width: 80, height: 80 },
  removeAttach: { position: 'absolute', top: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 10, padding: 4 },
  video: { width: '100%', height: 200, borderRadius: 10 },
  voiceContainer: { alignItems: 'center', marginVertical: 15 },
  micBtn: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', elevation: 3 },
});
