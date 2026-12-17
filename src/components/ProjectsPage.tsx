import { ListOfItemsContainer } from '@/components/ListOfItems';
import { useAppLogic } from "@/store/appLogic";
import { Button } from './ui/button';
import { List, CirclePlus, FolderOpen, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { ProjectEditorModal } from './ProjectEditorModal';
import { Json } from '@/lib/supabase/database.types';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MAX_PROJECT_SIDEBAR_WIDTH, MIN_PROJECT_SIDEBAR_WIDTH } from '@/lib/appConfigDb';
import { useOtherConfigs } from '@/store/otherConfigs';

const MIN_PROJECT_CONTENT_WIDTH = 320;
const RESIZE_HANDLE_WIDTH = 8;
const RESIZE_KEY_STEP = 10;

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
  const createdFromSelector = useRef(false);
  const returnToSelector = useRef(false);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number, startX: number, startWidth: number, width: number } | null>(null);
  const projectSidebarWidth = useOtherConfigs((state) => state.projectSidebarWidth);
  const setProjectSidebarWidth = useOtherConfigs((state) => state.setProjectSidebarWidth);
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

  const maxSidebarWidth = containerWidth === null
    ? MAX_PROJECT_SIDEBAR_WIDTH
    : Math.max(MIN_PROJECT_SIDEBAR_WIDTH, Math.min(MAX_PROJECT_SIDEBAR_WIDTH, containerWidth - MIN_PROJECT_CONTENT_WIDTH - RESIZE_HANDLE_WIDTH));
  const sidebarWidth = Math.max(MIN_PROJECT_SIDEBAR_WIDTH, Math.min(maxSidebarWidth, dragWidth ?? projectSidebarWidth));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => setContainerWidth(container.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // TextareaAutosize remeasures its content on window resize.
    const frame = window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    return () => window.cancelAnimationFrame(frame);
  }, [sidebarWidth]);

  function resizeSidebar(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const width = Math.round(Math.max(MIN_PROJECT_SIDEBAR_WIDTH, Math.min(maxSidebarWidth, drag.startWidth + event.clientX - drag.startX)));
    drag.width = width;
    setDragWidth(width);
  }

  function finishResize(event: PointerEvent<HTMLDivElement>, canceled: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!canceled && drag.width !== drag.startWidth) setProjectSidebarWidth(drag.width);
    setDragWidth(null);
  }

  function resizeSidebarWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let width: number;
    switch (event.key) {
      case 'ArrowLeft': width = sidebarWidth - RESIZE_KEY_STEP; break;
      case 'ArrowRight': width = sidebarWidth + RESIZE_KEY_STEP; break;
      case 'Home': width = MIN_PROJECT_SIDEBAR_WIDTH; break;
      case 'End': width = maxSidebarWidth; break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    width = Math.max(MIN_PROJECT_SIDEBAR_WIDTH, Math.min(maxSidebarWidth, width));
    if (width !== sidebarWidth) setProjectSidebarWidth(width);
  }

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
          if (useAppLogic.getState().modalView === 'ProjectEditor') {
            createdFromSelector.current = selectorOpen;
            returnToSelector.current = false;
            onSelectorOpenChange(false);
          }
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
    <div ref={containerRef} className="flex flex-row justify-self-stretch h-full">
      {/* The desktop project sidebar and mobile selector share the same actions. */}
      <div id="project-sidebar" className="hidden sm:flex flex-none p-0 pb-2 flex-col gap-0 border-e font-normal text-sm overflow-y-auto"
        style={{ width: sidebarWidth }}
        onClick={() => {
          console.log("project list-page click...");
          eventProjectPageClicked();
        }}
      >
        {projectList}
      </div>
      <div
        role="separator"
        aria-label="Resize project sidebar"
        aria-orientation="vertical"
        aria-controls="project-sidebar"
        aria-valuemin={MIN_PROJECT_SIDEBAR_WIDTH}
        aria-valuemax={maxSidebarWidth}
        aria-valuenow={sidebarWidth}
        aria-valuetext={`${sidebarWidth} pixels`}
        tabIndex={0}
        className="hidden sm:flex w-2 flex-none items-center justify-center cursor-col-resize touch-none select-none hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.preventDefault();
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: sidebarWidth, width: sidebarWidth };
        }}
        onPointerMove={resizeSidebar}
        onPointerUp={(event) => finishResize(event, false)}
        onPointerCancel={(event) => finishResize(event, true)}
        onLostPointerCapture={(event) => finishResize(event, true)}
        onKeyDown={resizeSidebarWithKeyboard}
      >
        <div aria-hidden="true" className="h-8 w-px bg-border" />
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
      <div className="flex-1 min-w-0 p-4 overflow-y-auto">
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
      <ProjectEditorModal
        onCancelCreate={() => { returnToSelector.current = createdFromSelector.current; }}
        onCloseAutoFocus={(event) => {
          const logic = useAppLogic.getState();
          if (logic.modalView === 'ProjectEditor') return;
          if (returnToSelector.current && logic.pageView === 'Projects' && window.matchMedia('(max-width: 639px)').matches) {
            event.preventDefault();
            onSelectorOpenChange(true);
          }
          createdFromSelector.current = false;
          returnToSelector.current = false;
        }}
      />
    </div >

  );
}
