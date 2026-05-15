import * as React from 'react';

function cn(...classes: Array<string | undefined | false | null>) {
  return classes.filter(Boolean).join(' ');
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'destructive' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
};

export function Button({ className, variant = 'default', size = 'default', ...props }: ButtonProps) {
  const variantClass =
    variant === 'destructive'
      ? 'bg-red-600 text-white hover:bg-red-700'
      : variant === 'outline'
        ? 'border border-slate-600 bg-transparent text-slate-100 hover:bg-slate-800'
        : variant === 'ghost'
          ? 'bg-transparent text-slate-200 hover:bg-slate-800/80'
          : 'bg-blue-600 text-white hover:bg-blue-700';
  const sizeClass =
    size === 'lg' ? 'h-11 px-8' : size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 py-2';

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variantClass,
        sizeClass,
        className
      )}
      {...props}
    />
  );
}
