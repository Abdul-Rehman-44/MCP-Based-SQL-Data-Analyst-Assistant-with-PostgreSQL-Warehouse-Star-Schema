import * as React from 'react';

function cn(...classes: Array<string | undefined | false | null>) {
  return classes.filter(Boolean).join(' ');
}

export function Alert({ className, variant = 'default', ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: 'default' | 'destructive' }) {
  const variantClass = variant === 'destructive'
    ? 'border-red-600/40 bg-red-950 text-red-200'
    : 'border-slate-800 bg-slate-950 text-slate-100';

  return <div className={cn('relative w-full rounded-lg border p-4', variantClass, className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm leading-relaxed', className)} {...props} />;
}
