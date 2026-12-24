import { AlertCircle, Cloud, Database, RefreshCw, RotateCcw, ShieldAlert, Upload, Wifi } from 'lucide-react-native';
import type { ReactNode, ComponentType } from 'react';

// Helper to wrap Lucide icons as React components with consistent styling
export function WithIcon(
  Icon: ComponentType<{ size?: number; color?: string }>
): ComponentType<{ size?: number; color?: string }> {
  const WrappedIcon: React.FC<{ size?: number; color?: string }> = ({
    size = 18,
    color = '#666',
  }) => {
    return <Icon size={size} color={color} />;
  };
  return WrappedIcon;
}

export type ErrorCode = 'ERR-001' | 'ERR-002' | 'ERR-003' | 'ERR-004' | 'ERR-005' | 'ERR-006';

export interface ActionButtonProps {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'secondary' | 'danger';
  icon?: ReactNode;
}

export interface TroubleshootingCard {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  actionLabel: string;
  onAction: () => void;
  status?: 'info' | 'warning' | 'error' | 'success' | 'critical';
  action?: ActionButtonProps[];
  solution?: string;
}

// Create icon wrapper instances
const WifiIcon = WithIcon(Wifi);
const AlertCircleIcon = WithIcon(AlertCircle);
const CloudIcon = WithIcon(Cloud);
const ShieldIcon = WithIcon(ShieldAlert);
const RefreshCwIcon = WithIcon(RefreshCw);
const RotateCcwIcon = WithIcon(RotateCcw);
const DatabaseIcon = WithIcon(Database);
const UploadIcon = WithIcon(Upload);

export const errorDictionary: Record<ErrorCode, TroubleshootingCard> = {
  'ERR-001': {
    id: 'ERR-001',
    title: 'لا يوجد اتصال بالإنترنت',
    description: 'الاتصال بالإنترنت مطلوب للمزامنة والمزامنة التلقائية.',
    icon: <WifiIcon size={24} color="#3B82F6" />,
    actionLabel: 'إعادة المحاولة',
    onAction: () => console.log('Retry connection'),
    solution: 'تأكد من تفعيل الواي فاي أو بيانات الهاتف وحاول مجددًا.',
    status: 'warning',
    action: [{ label: 'إعادة المحاولة', onPress: () => console.log('Retry connection'), tone: 'primary', icon: <RefreshCwIcon size={18} color="#3B82F6" /> }]
  },
  'ERR-002': {
    id: 'ERR-002',
    title: 'مفتاح الذكاء الاصطناعي غير صالح',
    description: 'المفتاح غير صالح أو منتهي الصلاحية.',
    icon: <AlertCircleIcon size={24} color="#EF4444" />,
    actionLabel: 'تحديث المفتاح',
    onAction: () => console.log('Navigate to settings'),
    solution: 'تحقق من المفتاح في الإعدادات وتأكد من أنه لم ينتهِ أو تم إيقافه.',
    status: 'error',
    action: [{ label: 'الإعدادات', onPress: () => console.log('Navigate to settings'), tone: 'primary', icon: <RotateCcwIcon size={18} color="#3B82F6" /> }]
  },
  'ERR-003': {
    id: 'ERR-003',
    title: 'تعذر الاتصال بخادم المزود',
    description: 'اختيارك من المزودين غير متوفر حالياً.',
    icon: <CloudIcon size={24} color="#60A5FA" />,
    actionLabel: 'تغيير المزود',
    onAction: () => console.log('Switch provider'),
    solution: 'قد يكون هناك ضغط على الخدمة، انتظر قليلاً أو جرب مزودًا آخر.',
    status: 'warning',
    action: [{ label: 'تغيير المزود', onPress: () => console.log('Switch provider'), tone: 'secondary', icon: <RefreshCwIcon size={18} color="#60A5FA" /> }]
  },
  'ERR-004': {
    id: 'ERR-004',
    title: 'خطأ غير معرون',
    description: 'حدث خطأ غير متوقع في التطبيق.',
    icon: <ShieldIcon size={24} color="#DC2626" />,
    actionLabel: 'إعادة التشغيل',
    onAction: () => console.log('Restart app'),
    solution: 'أعد تشغيل التطبيق. إذا استمرت المشكلة، تواصل مع المطور Munib noor (QWE).',
    status: 'error',
    action: [{ label: 'إعادة التشغيل', onPress: () => console.log('Restart app'), tone: 'danger', icon: <RotateCcwIcon size={18} color="#DC2626" /> }]
  },
  'ERR-005': {
    id: 'ERR-005',
    title: 'فشل في مزامنة البيانات',
    description: 'لم يتم حفظ التغييرات على السحابة.',
    icon: <AlertCircleIcon size={24} color="#F87171" />,
    actionLabel: 'المزامنة اليدوية',
    onAction: () => console.log('Manual sync'),
    solution: 'تحقق من اتصالك بالإنترنت وجرب المزامنة يدوياً من الإعدادات.',
    status: 'warning',
    action: [{ label: 'المزامنة اليدوية', onPress: () => console.log('Manual sync'), tone: 'primary', icon: <RefreshCwIcon size={18} color="#F87171" /> }]
  },
  'ERR-006': {
    id: 'ERR-006',
    title: 'مشكلة في قاعدة البيانات المحلية',
    description: 'قاعدة البيانات تواجه مشكلة في التخزين.',
    icon: <DatabaseIcon size={24} color="#6B7280" />,
    actionLabel: 'استرجاع نسخة احتياطية',
    onAction: () => console.log('Restore backup'),
    solution: 'قد تحتاج إلى استيراد نسخة احتياطية أو إعادة تثبيت التطبيق.',
    status: 'critical',
    action: [{ label: 'استرجاع نسخة احتياطية', onPress: () => console.log('Restore backup'), tone: 'danger', icon: <UploadIcon size={18} color="#6B7280" /> }]
  }
};