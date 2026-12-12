import { ListOfItemsContainer } from '@/components/ListOfItems';
import { useAppLogic } from "@/store/appLogic";
import { Button } from './ui/button';
import { List, CirclePlus, FolderOpen, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { ProjectEditorModal } from './ProjectEditorModal';
import { Json } from '@/lib/supabase/database.types';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
import { useEffect, useState } from 'react';

function getProjectMeta(meta: Json | null): { icon: string, color: string } {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return { icon: "", color: "" };
  }
  const obj = meta as Record<string, Json>;
  const icon = typeof obj.icon === "string" ? obj.icon : "";
  const color = typeof obj.color === "string" ? obj.color : "";
  return { icon, color };
}

export function ProjectsPage() {
  const [selectorOpen, onSelectorOpenChange] = useState(false);
  const requestProjectChange = useAppLogic((state) => state.requestProjectChange);
  const eventProjectPageClicked = useAppLogic((state) => state.eventProjectPageClicked);
  const requestCreateNewProjectModal = useAppLogic((state) => state.requestCreateNewProjectModal);
  const requestEditProjectModal = useAppLogic((state) => state.requestEditProjectModal);
  const requestRestoreProjectFromTrash = useAppLogic((state) => state.requestRestoreProjectFromTrash);
  const requestDeleteProjectPermanently = useAppLogic((state) => state.requestDeleteProjectPermanently);
  const requestProjectSidebarViewChange = useAppLogic((state) => state.requestProjectSidebarViewChange);
  const items = useAppLogic((state) => state.projectItems);
  const projects = useAppLogic((state) => state.projects);
  const trashedProjects = useAppLogic((state) => state.trashedProjects);
  const projectSidebarView = useAppLogic((state) => state.projectSidebarView);
  const activeProjectUuid = useAppLogic((state) => state.activeProjectUuid);
  const editingNewItem = useAppLogic((state) => state.editingNewItem);
  const editingExistingItem = useAppLogic((state) => state.editingExistingItem);
  const toggleDebugInfo = useAppLogic((s) => s.toggleDebugInfo);
  const projectTitle = projectSidebarView === 'trash'
    ? 'Trash'
    : projects.find((project) => project.uuid === activeProjectUuid)?.title || 'Select a Project/List';

  useEffect(() => {
    if (!selectorOpen) return;
    const desktop = window.matchMedia('(min-width: 640px)');
    const closeOnDesktop = () => { if (desktop.matches) onSelectorOpenChange(false); };
    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [selectorOpen, onSelectorOpenChange]);

  const projectList = <>
    {projects.map((p) => {
      const meta = getProjectMeta(p.meta);
      const isActive = activeProjectUuid === p.uuid;
      const variant = activeProjectUuid === p.uuid ? "project_active" : "project_inactive";
      return (
        <div
          key={p.uuid}
          className={cn("relative flex border-b border-border/30 last:border-b-0",
            "hover:bg-linear-to-r from-secondary",
            isActive && `bg-linear-to-r from-blue-400 dark:from-blue-900`
          )}
        >
          <div
            className="w-1 shrink-0"
            style={{ backgroundColor: meta.color || "transparent" }}
          />
          <Button
            size="project"
            className="text-base flex-1 min-w-0 justify-start"
            variant={variant}
            onClick={(event) => {
              event.stopPropagation();
              requestProjectChange(p.uuid);
              const state = useAppLogic.getState();
              if (state.activeProjectUuid === p.uuid && state.projectSidebarView === 'active') onSelectorOpenChange(false);
            }}>
            {meta.icon && <span>{meta.icon}</span>}
            {/*
                  meta.color && (
                  <span
                    className="inline-block size-2.5 rounded-full border border-border/60"
                    style={{ backgroundColor: meta.color }}
                  />
                )*/}
            <span className="truncate">{p.title}</span>
          </Button>
          {toggleDebugInfo && <div dir="ltr"
            className={cn("flex absolute right-0 top-0 text-xxs px-1 border-1 border-border")}>
            {/*<span className={cn("right-0 top-0 rounded-md", "text-pink-600")}>{p.ordering}</span>*/}
            &nbsp;
            <span className={cn(
              p.syncedAt && "text-green-500" || "text-orange-500",
              "font-semibold",

            )} >{p.ordering}</span>
          </div>}
        </div>
      );
    })}
    <div className="text-sm mt-auto font-normal p-2 flex flex-col gap-2 border-t">
      <Button
        className="w-full" variant="outline"
        onClick={(event) => {
          event.stopPropagation();
          requestCreateNewProjectModal();
          if (useAppLogic.getState().modalView === 'ProjectEditor') onSelectorOpenChange(false);
        }}>
        <CirclePlus />Project/List
      </Button>
      <Button
        className="w-full"
        variant={projectSidebarView === 'trash' ? "secondary" : "outline"}
        onClick={(event) => {
          event.stopPropagation();
          const nextView = projectSidebarView === 'trash' ? 'active' : 'trash';
          requestProjectSidebarViewChange(nextView);
          if (useAppLogic.getState().projectSidebarView === nextView) onSelectorOpenChange(false);
        }}
      >
        <Trash2 />Trash ({trashedProjects.length})
      </Button>
    </div>
  </>;

  return (
    <div className="flex flex-row justify-self-stretch h-full">
      {/* The desktop project sidebar and mobile selector share the same actions. */}
      <div className="hidden sm:flex flex-1 p-0 pb-2 min-w-32 max-w-48 flex-col gap-0 border-e font-normal text-sm overflow-y-auto"
        onClick={() => {
          console.log("project list-page click...");
          eventProjectPageClicked();
        }}
      >
        {projectList}
      </div>
      <Sheet open={selectorOpen} onOpenChange={onSelectorOpenChange}>
        <SheetContent
          side="left"
          className="w-full max-w-none gap-0 p-0"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (useAppLogic.getState().modalView === 'ProjectEditor') return;
            const trigger = document.getElementById('mobile-project-selector-trigger');
            if (trigger && window.matchMedia('(max-width: 639px)').matches) {
              event.preventDefault();
              trigger.focus();
            }
          }}
        >
          <SheetHeader className="border-b pr-12">
            <SheetTitle>Projects</SheetTitle>
          </SheetHeader>
          <div className="flex flex-1 min-h-0 flex-col overflow-y-auto pb-2 text-sm font-normal" onClick={eventProjectPageClicked}>
            {projectList}
          </div>
        </SheetContent>
      </Sheet>
      {/* the right project content */}
      <div className="flex-3 p-4 w-1 overflow-y-auto">
        <div
          className="flex flex-col w-full min-h-full flex-1 gap-2 items-center"
          onClick={(event) => {
            event.stopPropagation();
            console.log("project main-page click...");
            eventProjectPageClicked();
          }}
        >
          <div className={cn("sticky top-0 z-10 bg-background w-full max-w-full @sm:max-w-md @md:max-w-xl flex gap-2 p-2 items-center", (projectSidebarView !== 'active' || !activeProjectUuid) && "sm:hidden")}>
            <div className="w-9 shrink-0" aria-hidden="true" />
            <Button
              id="mobile-project-selector-trigger"
              variant="secondary"
              className="flex flex-1 justify-between min-w-0 gap-2 text-lg font-semibold sm:hidden"
              onClick={(event) => {
                event.stopPropagation();
                if (useAppLogic.getState().easyCheckForCancelingUnchangedEditingItemOrWiggle()) onSelectorOpenChange(true);
              }}
              aria-label={`Select project, current view: ${projectTitle}`}
              aria-haspopup="dialog"
              aria-expanded={selectorOpen}
            >
              <List className='' />
              <span className="truncate">{projectTitle}</span>
              <span className=''>&nbsp;</span>
            </Button>
            <h2 className="hidden sm:block flex-1 min-w-0 truncate text-center text-lg font-semibold">{projectTitle}</h2>
            {projectSidebarView === 'active' && activeProjectUuid ? (
              <Button
                size="icon"
                variant="ghost"
                className=''
                aria-label="Edit project"
                title="Edit project"
                onClick={(event) => {
                  event.stopPropagation();
                  requestEditProjectModal(activeProjectUuid);
                }}
              >
                <Pencil className="size-4" />
              </Button>
            ) : <div className="w-9 shrink-0" aria-hidden="true" />}
          </div>
          {/* container for list of items */}
          {projectSidebarView === 'active' && activeProjectUuid && <>
            <ListOfItemsContainer className="" items={items} newEdit={editingNewItem} existingEdit={editingExistingItem} modifiable category='project' />
          </>}
          {projectSidebarView === 'active' && !activeProjectUuid &&
            <p className="m-auto text-muted-foreground">Select a Project/List</p>}
          {projectSidebarView === 'trash' &&
            <div className="w-full max-w-2xl mx-auto flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">Trash ({trashedProjects.length})</p>
              {trashedProjects.length === 0 &&
                <div className="border rounded-md p-4 text-sm text-muted-foreground">Trash is empty.</div>}
              {trashedProjects.map((p) => (
                <div key={p.uuid} className="border rounded-md p-3 flex items-center gap-2">
                  <FolderOpen className="size-4 text-muted-foreground" />
                  <span className="truncate flex-1">{p.title}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      requestRestoreProjectFromTrash(p.uuid);
                    }}
                  >
                    <RotateCcw className="size-4" />Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      const confirmed = window.confirm(`Delete "${p.title}" permanently? This will also remove its items.`);
                      if (!confirmed) return;
                      requestDeleteProjectPermanently(p.uuid);
                    }}
                  >
                    <Trash2 className="size-4" />Delete
                  </Button>
                </div>
              ))}
            </div>}
        </div>

      </div>
      <ProjectEditorModal />
    </div >

  );
}
