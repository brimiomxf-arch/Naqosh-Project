import { NativeModules, Platform } from 'react-native';

export type CapturedPayment = { id: string; name: string; category: string; amount: number; wallet: string };
type NoqooshDeviceApi = {
  hasNotificationAccess: () => Promise<boolean>;
  openNotificationSettings: () => Promise<boolean>;
  setPaymentCaptureEnabled: (enabled: boolean) => void;
  isPaymentCaptureEnabled: () => Promise<boolean>;
  drainCapturedPayments: () => Promise<CapturedPayment[]>;
  recognizeReceipt: (uri: string) => Promise<string>;
};

export const deviceFeatures = NativeModules.NoqooshDevice as NoqooshDeviceApi | undefined;
export const supportsLocalDeviceFeatures = Platform.OS === 'android' && Boolean(deviceFeatures);

