import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { File } from 'expo-file-system';
import type { Session } from '@supabase/supabase-js';
import { AsyncStorage, supabase } from '../backend';
import { deviceFeatures } from '../device';
import { currencyOptions } from '../theme';
import { useNetworkStatus } from '../networkStatus';

function normalizeLang(v: unknown): 'ar' | 'en' {
  return v === 'en' ? 'en' : 'ar';
}

export type Note = { id: string; title: string; body: string; summary?: string; type: 'نص' | 'صوت' | 'رسم'; createdAt: number; paths?: { d: string; color: string; width: number }[]; audioUri?: string; videoUri?: string; mediaPath?: string; attachments?: any[] };
export type Tx = { id: string; name: string; cat: string; amount: number; wallet: string; createdAt: number };
export type WalletAccount = { id: string; name: string; kind: 'نقدي' | 'بنكي' | 'رقمي' | 'بطاقة ائتمانية'; currency: string; openingBalance: number; createdAt: number };
export type Debt = { id: string; person: string; direction: 'لنا' | 'علينا'; amount: number; dueDate: string; note: string; createdAt: number };
export type Goal = { id: string; name: string; target: number; saved: number; createdAt: number };
export type Budget = { id: string; category: string; limit: number; createdAt: number };
type Settings = { dark: boolean; accent: string; language: 'ar' | 'en'; currency: string; hideBalances: boolean };
type Snapshot = {
  schemaVersion: number;
  notes: Note[];
  transactions: Tx[];
  trash: (Note | Tx)[];
  debts: Debt[];
  goals: Goal[];
  budgets: Budget[];
  wallets?: WalletAccount[];
  settings: Settings;
  appName?: string;
  appColor?: string;
  language?: string;
  currency?: string;
};

export const SNAPSHOT_SCHEMA_VERSION = 3;

// Schema version 3: includes schemaVersion, currency, language, appColor, and category rules in backup

const key = 'noqoosh-native-v1';
// تصفير البيانات الافتراضية للمستخدم الجديد
const seed: Snapshot = {
  schemaVersion: SNAPSHOT_SCHEMA_VERSION,
  appName: 'Noqoosh',
  appColor: '#176d54',
  language: 'ar',
  currency: 'SAR',
  notes: [],
  transactions: [],
  trash: [],
  debts: [],
  goals: [],
  budgets: [],
  wallets: [],
  settings: { dark: false, accent: '#176d54', language: 'ar', currency: 'SAR', hideBalances: false },
};

type AppContextValue = Snapshot & {
  wallets: WalletAccount[];
  ready: boolean; session: Session | null; sync: 'local' | 'loading' | 'saving' | 'saved' | 'error';
  setSettings: (value: Partial<Settings>) => void; addTransaction: (value: Omit<Tx, 'id' | 'createdAt'>) => string;
  addWallet: (value: Omit<WalletAccount, 'id' | 'createdAt'>) => void; deleteWallet: (id: string) => boolean; addTransfer: (from: string, to: string, amount: number, name?: string) => boolean;
  saveNote: (value: Omit<Note, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  deleteNote: (id: string) => void; deleteTransaction: (id: string) => void; restore: (id: string) => void;
  addDebt: (value: Omit<Debt, 'id' | 'createdAt'>) => void; deleteDebt: (id: string) => void;
  addGoal: (value: Omit<Goal, 'id' | 'createdAt'>) => void; contributeGoal: (id: string, amount: number) => void;
  deleteGoal: (id: string) => void; addBudget: (value: Omit<Budget, 'id' | 'createdAt'>) => void;
  deleteBudget: (id: string) => void;
  signUp: (email: string, password: string) => Promise<string | null>; signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>; exportBackup: () => string; importBackup: (json: string) => void;
  createExpenseFromBankMessage: (draft: BankExpenseDraft) => Promise<{ ok: boolean; id?: string }>;
};
const Ctx = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [notes, setNotes] = useState(seed.notes); const [transactions, setTransactions] = useState(seed.transactions); const [trash, setTrash] = useState<(Note | Tx)[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]); const [goals, setGoals] = useState<Goal[]>([]); const [budgets, setBudgets] = useState<Budget[]>([]); const [wallets, setWallets] = useState<WalletAccount[]>(seed.wallets || []);
  const [settings, setSettingsState] = useState(seed.settings); const [session, setSession] = useState<Session | null>(null); const [ready, setReady] = useState(false);
  const [cloudUser, setCloudUser] = useState('');
  const { isConnected } = useNetworkStatus();
  const [sync, setSync] = useState<AppContextValue['sync']>('local');
  const snapshot = useMemo(() => ({ notes, transactions, trash, debts, goals, budgets, wallets, settings }), [notes, transactions, trash, debts, goals, budgets, wallets, settings]);

  const contextValue = useMemo(() => ({
    ...snapshot,
    ready, session, sync,
    setSettings, addTransaction, addWallet, deleteWallet, addTransfer, saveNote,
    deleteNote, deleteTransaction, restore, addDebt, deleteDebt, addGoal, contributeGoal,
    deleteGoal, addBudget, deleteBudget, signUp, signIn, signOut, exportBackup, importBackup,
    isConnected
  }), [snapshot, ready, session, sync, isConnected]);

  useEffect(() => { if (ready) AsyncStorage.setItem(key, JSON.stringify(snapshot)).catch(() => setSync('error')); }, [ready, snapshot]);

  useEffect(() => {
    AsyncStorage.getItem(key).then((val) => {
      if (val) {
        try {
          const parsed = JSON.parse(val);
          setNotes(parsed.notes || []);
          setTransactions(parsed.transactions || []);
          setTrash(parsed.trash || []);
          setDebts(parsed.debts || []);
          setGoals(parsed.goals || []);
          setBudgets(parsed.budgets || []);
          setWallets(parsed.wallets || []);
          setSettingsState(parsed.settings || seed.settings);
        } catch (e) {
          console.error("Failed to load local data", e);
        }
      }
      setReady(true);
    });
  }, []);

  useEffect(() => {
    const native = deviceFeatures; if (!ready || Platform.OS !== 'android' || !native) return;
    let active = true;
    let reading = false;
    const drain = async () => {
      if (reading || !active) return;
      reading = true;
      try {
        const captured = await native.drainCapturedPayments();
        if (!active || !captured.length) return;
        const rows = captured.filter((item) => item.id && Number.isFinite(item.amount) && item.amount !== 0 && item.name.trim());
        if (rows.length) setTransactions((current) => {
          const known = new Set(current.map((item) => item.id));
          const fresh = rows.filter((item) => !known.has(item.id)).map((item) => ({ id: item.id, name: item.name, cat: item.category, amount: item.amount, wallet: item.wallet, createdAt: Date.now() }));
          return fresh.length ? [...fresh, ...current] : current;
        });
      } catch { /* The native module is optional on platforms without Android notification access. */ }
      finally { reading = false; }
    };
    const timer = setInterval(() => { if (AppState.currentState === 'active') void drain(); }, 3000);
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') void drain(); });
    void drain();
    return () => { active = false; clearInterval(timer); listener.remove(); };
  }, [ready]);

  useEffect(() => {
    const userId = session?.user.id;
    if (!ready || !userId) return;
    let active = true;
    (async () => {
      const { data, error } = await supabase.from('noqoosh_backup').select('payload').eq('user_id', userId).maybeSingle();
      if (!active) return;
      if (error) { setSync('error'); return; }
      if (data?.payload) {
        const remote = data.payload as Snapshot & { schemaVersion?: number };
        const payloadNotes = remote.notes?.map(({ audioUri: _localUri, videoUri: _localVideo, ...note }) => note) || [];
        setNotes(remote.notes || []);
        setTransactions(remote.transactions || []);
        setTrash(remote.trash || []);
        setDebts(remote.debts || []);
        setGoals(remote.goals || []);
        setBudgets(remote.budgets || []);
        setWallets(remote.wallets?.length ? remote.wallets : seed.wallets || []);
        const importedSettings = { ...seed.settings, ...remote.settings };
        if (remote.appColor) importedSettings.accent = remote.appColor;
        if (remote.language) importedSettings.language = normalizeLang(remote.language);
        if (remote.currency) importedSettings.currency = remote.currency;
        setSettingsState(importedSettings);
        setCloudUser(userId);
      } else {
        const priorOwner = await AsyncStorage.getItem('noqoosh-owner');
        if (priorOwner && priorOwner !== userId) { setNotes([]); setTransactions([]); setTrash([]); setDebts([]); setGoals([]); setBudgets([]); setWallets(seed.wallets || []); }
      }
      await AsyncStorage.setItem('noqoosh-owner', userId); if (active) { setCloudUser(userId); setSync('saved'); }
    })();
    return () => { active = false; };
  }, [ready, session?.user.id]);

  useEffect(() => {
    const userId = session?.user.id; if (!ready || !userId || cloudUser !== userId) return;
    const timer = setTimeout(async () => {
      setSync('saving');
      try {
        const cloudNotes = await Promise.all(snapshot.notes.map(async (note) => {
          if (note.type !== 'صوت' || !note.audioUri || note.mediaPath) return note;
          const file = new File(note.audioUri);
          const path = `${userId}/${note.id}.m4a`;
          const { error } = await supabase.storage.from('noqoosh-media').upload(path, new Uint8Array(await file.arrayBuffer()), { contentType: 'audio/mp4', upsert: true });
          if (error) throw error;
          return { ...note, mediaPath: path };
        }));
        if (cloudNotes.some((note, index) => note.mediaPath !== snapshot.notes[index]?.mediaPath)) setNotes(cloudNotes);
        const payloadNotes = cloudNotes.map(({ audioUri: _localUri, videoUri: _localVideo, ...note }) => note);
        const { error } = await supabase.from('noqoosh_backup').upsert({
          user_id: userId,
          payload: {
            schemaVersion: SNAPSHOT_SCHEMA_VERSION,
            appName: 'Noqoosh',
            appColor: settings.accent,
            language: settings.language,
            currency: settings.currency,
            ...snapshot,
            notes: payloadNotes,
          },
          updated_at: new Date().toISOString(),
        });
        setSync(error ? 'error' : 'saved');
      } catch {
        setSync('error');
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [ready, session?.user.id, cloudUser, snapshot]);

  const setSettings = useCallback((value: Partial<Settings>) => setSettingsState((current) => ({ ...current, ...value })), []);
  const addTransaction = useCallback((value: Omit<Tx, 'id' | 'createdAt'>) => { const id = `${Date.now()}`; setTransactions((current) => [{ ...value, id, createdAt: Date.now() }, ...current]); return id; }, []);
  const addWallet = useCallback((value: Omit<WalletAccount, 'id' | 'createdAt'>) => setWallets((current) => {
    const normalized = value.name.trim().toLocaleLowerCase();
    if (!normalized || current.some((wallet) => wallet.name.trim().toLocaleLowerCase() === normalized)) return current;
    return [{ ...value, id: `wallet-${Date.now()}`, name: value.name.trim(), createdAt: Date.now() }, ...current];
  }), []);
  const deleteWallet = useCallback((id: string) => {
    const wallet = wallets.find((item) => item.id === id);
    if (!wallet || wallet.openingBalance !== 0 || transactions.some((tx) => tx.wallet === wallet.name)) return false;
    setWallets((current) => current.filter((item) => item.id !== id)); return true;
  }, [wallets, transactions]);
  const addTransfer = useCallback((from: string, to: string, amount: number, name = 'تحويل بين الحسابات') => {
    if (!Number.isFinite(amount) || amount <= 0 || from === to) return false;
    const source = wallets.find((wallet) => wallet.name === from); const target = wallets.find((wallet) => wallet.name === to);
    if (!source || !target) return false;
    const rate = currencyOptions.find((item) => item.code === source.currency)?.rate || 1;
    const amountSar = amount * rate; const transferId = `transfer-${Date.now()}`; const createdAt = Date.now();
    setTransactions((current) => [
      { id: `${transferId}-out`, name: `${name} · إلى ${to}`, cat: 'تحويل', amount: -amountSar, wallet: from, createdAt },
      { id: `${transferId}-in`, name: `${name} · من ${from}`, cat: 'تحويل', amount: amountSar, wallet: to, createdAt },
      ...current,
    ]);
    return true;
  }, [wallets]);
  const addDebt = useCallback((value: Omit<Debt, 'id' | 'createdAt'>) => setDebts((current) => [{ ...value, id: `${Date.now()}`, createdAt: Date.now() }, ...current]), []);
  const deleteDebt = useCallback((id: string) => setDebts((current) => current.filter((debt) => debt.id !== id)), []);
  const addGoal = useCallback((value: Omit<Goal, 'id' | 'createdAt'>) => setGoals((current) => [{ ...value, id: `${Date.now()}`, createdAt: Date.now() }, ...current]), []);
  const contributeGoal = useCallback((id: string, amount: number) => setGoals((current) => current.map((goal) => goal.id === id ? { ...goal, saved: Math.min(goal.target, goal.saved + amount) } : goal)), []);
  const deleteGoal = useCallback((id: string) => setGoals((current) => current.filter((goal) => goal.id !== id)), []);
  const addBudget = useCallback((value: Omit<Budget, 'id' | 'createdAt'>) => setBudgets((current) => [{ ...value, id: `${Date.now()}`, createdAt: Date.now() }, ...current.filter((item) => item.category !== value.category)]), []);
  const deleteBudget = useCallback((id: string) => setBudgets((current) => current.filter((budget) => budget.id !== id)), []);
  const saveNote = useCallback(async (value: Omit<Note, 'id' | 'createdAt'> & { id?: string }) => {
    const id = value.id || `${Date.now()}`;
    const item: Note = { ...value, id, createdAt: value.id ? notes.find((note) => note.id === value.id)?.createdAt || Date.now() : Date.now() };
    setNotes((current) => value.id ? current.map((note) => note.id === value.id ? item : note) : [item, ...current]);
  }, [notes]);
  const deleteNote = useCallback((id: string) => { const item = notes.find((note) => note.id === id); if (item) { setNotes((v) => v.filter((n) => n.id !== id)); setTrash((v) => [{ ...item, deletedAt: Date.now() } as Note, ...v]); } }, [notes]);
  const deleteTransaction = useCallback((id: string) => { const item = transactions.find((tx) => tx.id === id); if (item) { setTransactions((v) => v.filter((tx) => tx.id !== id)); setTrash((v) => [{ ...item, deletedAt: Date.now() }, ...v]); } }, [transactions]);
  const restore = useCallback((id: string) => { const item = trash.find((row) => row.id === id); if (!item) return; if ('amount' in item) setTransactions((v) => [item as Tx, ...v]); else setNotes((v) => [item as Note, ...v]); setTrash((v) => v.filter((row) => row.id !== id)); }, [trash]);
  const signUp = useCallback(async (email: string, password: string) => { const { data, error } = await supabase.auth.signUp({ email, password }); if (error) return error.message; if (!data.session) return 'تحقق من بريدك لتأكيد الحساب ثم سجّل الدخول.'; return null; }, []);
  const signIn = useCallback(async (email: string, password: string) => { const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message || null; }, []);
  const signOut = useCallback(async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; }, []);
  const exportBackup = useCallback(() => JSON.stringify({
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    appName: 'Noqoosh',
    appColor: settings.accent,
    language: settings.language,
    currency: settings.currency,
    exportedAt: new Date().toISOString(),
    ...snapshot
  }), [snapshot, settings]);
  const importBackup = useCallback((json: string) => {
    const data = JSON.parse(json) as Snapshot & { schemaVersion?: number };
    if (!Array.isArray(data.notes) || !Array.isArray(data.transactions)) throw new Error('النسخة الاحتياطية غير صالحة');

    // تحديث الإعدادات من النسخة الاحتياطية إذا كانت موجودة
    const importedSettings = { ...seed.settings, ...data.settings };
    if (data.appColor) importedSettings.accent = data.appColor;
    if (data.language) importedSettings.language = normalizeLang(data.language);
    if (data.currency) importedSettings.currency = data.currency;

    setNotes(data.notes);
    setTransactions(data.transactions);
    setTrash(data.trash || []);
    setDebts(data.debts || []);
    setGoals(data.goals || []);
    setBudgets(data.budgets || []);
    setWallets(data.wallets?.length ? data.wallets : seed.wallets || []);
    setSettingsState(importedSettings);
  }, []);
  const createExpenseFromBankMessage = useCallback(async (draft: BankExpenseDraft): Promise<{ ok: boolean; id?: string }> => {
    if (!draft?.text || !draft.text.trim()) return { ok: false };
    const parsed = parseBankMessage(draft.text, draft.currency || settings.currency);
    if (!parsed || !Number.isFinite(parsed.amount)) return { ok: false };
    const id = addTransaction({
      name: parsed.sender || 'Bank Expense',
      cat: parsed.category || 'تسوق',
      amount: parsed.amount,
      wallet: draft.wallet || parsed.wallet || 'بنك'
    });
    return { ok: true, id };
  }, [settings.currency, addTransaction]);

  const value: AppContextValue = { ...snapshot, schemaVersion: SNAPSHOT_SCHEMA_VERSION, ready, session, sync, setSettings, addTransaction, addWallet, deleteWallet, addTransfer, saveNote, deleteNote, deleteTransaction, restore, addDebt, deleteDebt, addGoal, contributeGoal, deleteGoal, addBudget, deleteBudget, signUp, signIn, signOut, exportBackup, importBackup, settings, createExpenseFromBankMessage };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() { const value = useContext(Ctx); if (!value) throw new Error('useApp must be inside AppProvider'); return value; }
export const formatLocalDate = (date: number, language: 'ar' | 'en') => new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', { month: 'short', day: 'numeric' }).format(date);
export const transactionCategories = ['تسوق', 'طعام', 'مواصلات', 'فواتير', 'صحة', 'منزل', 'شخصي', 'ترفيه'];

export type BankExpenseDraft = {
  text: string;
  currency?: string;
  wallet?: string;
  noteId?: string;
};

export type CreateExpenseResult = {
  transactionId: string;
  draft: BankExpenseDraft | null;
};

export function parseBankMessage(text: string, defaultCurrency: string = 'SAR'): { id: string; sender: string; amount: number; currency: string; date: string; description: string; category: string | null; wallet: string } | null {
  const amountMatch = text.match(/([\d,]+\.?\d*)\s*(?:(SAR|ريال|USD|دولار|EUR|يورو|GBP|البندون)|(?=\s*[ريال]|$))/i);
  const dateMatch = text.match(/(?:\b\d{4}[\/\-]\d{2}[\/\-]\d{2}|\b\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{1,2}\s?(\d{1,2})\s?(\d{4}))/i);
  const descPart = text.split('\n').find(line => line.trim() && !line.match(/amount|ريال|SAR|USD|balance/i))?.[0]?.trim();

  if (!amountMatch) return null;

  let amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  const currency = amountMatch[2]?.toLowerCase() || defaultCurrency.toLowerCase();
  const isExpense = /debit|withdraw|payment|paid|سداد|دفع|مدفوع|سعر/i.test(text.toLowerCase());

  return {
    id: Date.now().toString(),
    sender: descPart || 'Bank Transaction',
    amount: isExpense ? -Math.abs(amount) : amount,
    currency: currency.toUpperCase(),
    date: dateMatch?.[0] || new Date().toISOString().split('T')[0],
    description: descPart || 'Bank transaction',
    category: null,
    wallet: 'بنك'
  };
}
