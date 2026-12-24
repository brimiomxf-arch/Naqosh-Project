import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type AIProvider = 'openai' | 'claude' | 'gemini';
export type AIProviderConfig = { provider: AIProvider; key: string };
const aiKeyStorageName = 'noqoosh-ai-provider-key-v1';
const getStored = (key: string) => Platform.OS === 'web' ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key);
const setStored = (key: string, value: string) => Platform.OS === 'web' ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value);
const deleteStored = (key: string) => Platform.OS === 'web' ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key);

/** Provider credentials stay in the device Keychain/Keystore and never enter backups or cloud sync. */
export async function readAiProviderConfig(): Promise<AIProviderConfig> {
  const stored = await getStored(aiKeyStorageName);
  if (!stored) return { provider: 'openai', key: '' };
  try {
    const parsed = JSON.parse(stored) as Partial<AIProviderConfig>;
    if (parsed && typeof parsed.key === 'string') return { provider: parsed.provider || 'openai', key: parsed.key };
  } catch { /* Migrate an older plain API key. */ }
  return { provider: 'openai', key: stored };
}

export async function readAiProviderKey() { return (await readAiProviderConfig()).key; }
export async function saveAiProviderKey(key: string, provider: AIProvider = 'openai') {
  return setStored(aiKeyStorageName, JSON.stringify({ key: key.trim(), provider }));
}
export const removeAiProviderKey = () => deleteStored(aiKeyStorageName);
