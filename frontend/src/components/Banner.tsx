import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { ReactNode } from 'react';

type BannerVariant = 'success' | 'error' | 'info';

const styles: Record<BannerVariant, string> = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  error:
    'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200',
};

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

export function Banner({
  variant = 'info',
  children,
}: {
  variant?: BannerVariant;
  children: ReactNode;
}) {
  const Icon = icons[variant];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${styles[variant]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
