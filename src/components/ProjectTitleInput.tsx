import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function ProjectTitleInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type="text"
      className={cn(
        'min-w-0 flex-1 p-1 px-2 border-0 border-b border-muted-foreground/50 bg-transparent text-inherit outline-none',
        'focus-visible:border-primary ring-none focus-visible:ring-none',
        'placeholder:text-muted-foreground placeholder:font-normal',
        className
      )}
      {...props}
    />
  );
}
