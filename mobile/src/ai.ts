import type { AIProvider } from './aiKey';
import { File } from 'expo-file-system';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

async function readError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: { message?: string }; message?: string };
  if (!response.ok) throw new Error(body.error?.message || body.message || `تعذر الاتصال بمزود الذكاء الاصطناعي (${response.status}).`);
  return body;
}

export async function askProvider(provider: AIProvider, key: string, system: string, history: ChatMessage[]) {
  if (provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4.1-mini', max_tokens: 700, messages: [{ role: 'system', content: system }, ...history.slice(-10).map((item) => ({ role: item.role, content: item.content }))] }) });
    const body = await readError(response) as { choices?: { message?: { content?: string } }[] };
    return body.choices?.[0]?.message?.content?.trim() || 'لم يصل رد من المساعد.';
  }
  if (provider === 'claude') {
    const response = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 700, system, messages: history.slice(-10).map((item) => ({ role: item.role === 'assistant' ? 'assistant' : 'user', content: item.content })) }) });
    const body = await readError(response) as { content?: { type: string; text?: string }[] };
    return body.content?.find((part) => part.type === 'text')?.text?.trim() || 'لم يصل رد من المساعد.';
  }
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: history.slice(-10).map((item) => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: item.content }] })), generationConfig: { maxOutputTokens: 700 } }) });
  const body = await readError(response) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return body.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim() || 'لم يصل رد من المساعد.';
}

export async function transcribeWithProvider(provider: AIProvider, key: string, uri: string) {
  if (provider === 'openai') {
    const form = new FormData();
    form.append('file', { uri, name: 'voice-note.m4a', type: 'audio/mp4' } as unknown as Blob);
    form.append('model', 'gpt-4o-mini-transcribe');
    form.append('language', 'ar');
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form });
    const body = await readError(response) as { text?: string };
    return body.text?.trim() || '';
  }
  if (provider === 'gemini') {
    const data = await new File(uri).base64();
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'فرّغ التسجيل الصوتي إلى نص حرفي باللغة العربية، دون تلخيص أو إضافة.' }, { inlineData: { mimeType: 'audio/mp4', data } }] }], generationConfig: { maxOutputTokens: 1200 } }) });
    const body = await readError(response) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return body.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim() || '';
  }
  throw new Error('التفريغ الصوتي متاح حاليًا مع OpenAI أو Google Gemini. يمكنك التحدث ثم تبديل المزود لاحقًا.');
}
