import { type ComponentProps, type MouseEventHandler, type ReactNode } from 'react';
import { cn, getSmartTextDirection } from '@/lib/utils';
import { Button } from './ui/button';
import { ProjectTitleInput } from './ProjectTitleInput';

type ProjectListItemProps = {
  title: string;
  color?: string;
  icon?: string;
  active?: boolean;
  showActiveBackground?: boolean;
  onSelect?: MouseEventHandler<HTMLButtonElement>;
  titleInput?: Omit<ComponentProps<'input'>, 'value' | 'dir' | 'type'>;
  children?: ReactNode;
};

export function ProjectListItem({ title, color, icon, active = false, showActiveBackground = true, onSelect, titleInput, children }: ProjectListItemProps) {
  void icon;
  const content = <>
    {/* icon && <span>{icon}</span> */}
    {titleInput
      ? <ProjectTitleInput {...titleInput} value={title} dir={getSmartTextDirection(title)} />
      : <span className="p-1 px-2 truncate">{title}</span>}
  </>;

  return (
    <div dir={getSmartTextDirection(title)} className={cn(
      "relative flex",
      // "border-b border-border/30 last:border-b-0",
    )}>
      {color && <div className="w-1 shrink-0" style={{ backgroundColor: color || "transparent" }} /> || <div className="w-0 shrink-0" />}
      <Button
        asChild={!onSelect}
        size="project"
        className={cn("shadow-none p-0 text-base flex-1 min-w-0 justify-start",
          onSelect && "hover:bg-secondary/50",
          active && showActiveBackground && "bg-secondary from-blue-400 dark:from-blue-900"
        )}
        variant={active ? "project_active" : "project_inactive"}
        onClick={onSelect}
      >
        {onSelect ? content : <div>{content}</div>}
      </Button>
      {children}
    </div>
  );
}
