import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAppLogic } from "@/store/appLogic";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet";
import { Json } from "@/lib/supabase/database.types";
import { ProjectType } from "@/types/types";
import { Trash } from "lucide-react";
import { ProjectListItem } from "./ProjectListItem";
import { getSmartTextDirection } from "@/lib/utils";

const PROJECT_NAME_MIN_LENGTH = 2;
const PROJECT_NAME_MAX_LENGTH = 60;
const COLOR_OPTIONS = ["", "#6b7280", "#2563eb", "#16a34a", "#ca8a04", "#dc2626", "#7c3aed"];

type DraftState = {
  title: string;
  description: string;
  color: string;
  icon: string;
};

function parseMeta(meta: Json | null): { description: string, color: string, icon: string } {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return { description: "", color: "", icon: "" };
  }
  const obj = meta as Record<string, Json>;
  const description = typeof obj.description === "string" ? obj.description : "";
  const color = typeof obj.color === "string" ? obj.color : "";
  const icon = typeof obj.icon === "string" ? obj.icon : "";
  return { description, color, icon };
}

export function ProjectEditorModal({ onCancelCreate, onCloseAutoFocus }: { onCancelCreate: () => void, onCloseAutoFocus: (event: Event) => void }) {
  const isMobile = useAppLogic((s) => s.isMobile);
  const modalView = useAppLogic((s) => s.modalView);
  const mode = useAppLogic((s) => s.projectEditorMode);
  const editProjectUuid = useAppLogic((s) => s.projectEditorProjectUuid);
  const projects = useAppLogic((s) => s.projects);
  const requestCloseProjectModal = useAppLogic((s) => s.requestCloseProjectModal);
  const requestSaveProjectEditor = useAppLogic((s) => s.requestSaveProjectEditor);
  const requestMoveProjectToTrash = useAppLogic((s) => s.requestMoveProjectToTrash);
  const lastOpenState = useRef<{ editingProject: ProjectType | null, nameError: string, canSubmit: boolean } | null>(null);

  const open = modalView === "ProjectEditor";
  const currentEditingProject = useMemo(() => {
    if (mode !== "edit" || !editProjectUuid) return null;
    return projects.find((p) => p.uuid === editProjectUuid) || null;
  }, [mode, editProjectUuid, projects]);
  const editingProject = open ? currentEditingProject : lastOpenState.current?.editingProject ?? null;

  const initialDraft = useMemo<DraftState>(() => {
    if (mode === "edit" && editingProject) {
      const parsed = parseMeta(editingProject.meta);
      return {
        title: editingProject.title || "",
        description: parsed.description || "",
        color: parsed.color || "",
        icon: parsed.icon || "",
      };
    }
    return { title: "", description: "", color: "", icon: "" };
  }, [mode, editingProject]);

  const [draft, setDraft] = useState<DraftState>(initialDraft);
  const [nameChanged, setNameChanged] = useState(false);

  useLayoutEffect(() => {
    if (open) setNameChanged(false);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    setDraft(initialDraft);
  }, [open, initialDraft]);

  const trimmedTitle = draft.title.trim();
  const normalizedTitle = trimmedTitle.toLocaleLowerCase();
  const duplicateExists = projects.some((p) =>
    p.deletedAt === null
    && p.uuid !== (editingProject?.uuid || null)
    && p.title.trim().toLocaleLowerCase() === normalizedTitle
  );

  let validationError = "";
  if (trimmedTitle.length < PROJECT_NAME_MIN_LENGTH) {
    validationError = `Name should be at least ${PROJECT_NAME_MIN_LENGTH} characters.`;
  } else if (trimmedTitle.length > PROJECT_NAME_MAX_LENGTH) {
    validationError = `Name should be at most ${PROJECT_NAME_MAX_LENGTH} characters.`;
  } else if (duplicateExists) {
    validationError = "A project with this name already exists.";
  }
  const visibleError = mode === "create" && !nameChanged ? "" : validationError;
  const nameError = open ? visibleError : lastOpenState.current?.nameError ?? visibleError;

  const isDirty = (
    draft.title !== initialDraft.title
    || draft.description !== initialDraft.description
    || draft.color !== initialDraft.color
    || draft.icon !== initialDraft.icon
  );
  const canSubmit = open
    ? validationError.length === 0 && (mode === "create" || isDirty)
    : lastOpenState.current?.canSubmit ?? false;

  useLayoutEffect(() => {
    if (!open) return;
    // Radix keeps the content mounted during the exit animation after the store clears the editor target.
    lastOpenState.current = { editingProject: editingProject ? { ...editingProject } : null, nameError, canSubmit };
  }, [open, editingProject, nameError, canSubmit]);

  function attemptClose() {
    if (mode === "create") onCancelCreate();
    requestCloseProjectModal();
  }

  function submit() {
    if (!canSubmit) return;
    requestSaveProjectEditor({
      title: draft.title,
      description: draft.description,
      color: draft.color,
      icon: draft.icon,
    });
  }

  const title = mode === "create" ? "New Project" : "Edit Project";
  const subtitle = mode === "create"
    ? "Create a project now and you can refine details later."
    : "Rename and manage project details.";

  const body = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="sr-only" htmlFor="project-title">Project name</label>
        <ProjectListItem
          title={draft.title}
          color={draft.color}
          icon={draft.icon}
          active
          showActiveBackground={false}
          titleInput={{
            id: "project-title",
            autoFocus: true,
            placeholder: "Project name...",
            "aria-invalid": Boolean(nameError),
            "aria-describedby": nameError ? "project-title-error" : undefined,
            onChange: (e) => {
              setNameChanged(true);
              setDraft((x) => ({ ...x, title: e.target.value }));
            },
          }}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium ms-2" htmlFor="project-description">Description</label>
        <Textarea
          id="project-description"
          value={draft.description}
          dir={getSmartTextDirection(draft.description)}
          placeholder="Optional project description..."
          rows={3}
          onChange={(e) => setDraft((x) => ({ ...x, description: e.target.value }))}
        />
      </div>

      <fieldset className="flex flex-col gap-1 m-1">
        <legend className="sr-only">Project color</legend>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((color) => {
            const selected = draft.color === color;
            return (
              <button
                key={color || "none"}
                type="button"
                className={`size-7 rounded-full border border-border ${selected ? "ring-4 ring-primary ring-offset-0" : ""}`}
                style={{ backgroundColor: color || "transparent" }}
                aria-label={color || "No color"}
                aria-pressed={selected}
                onClick={() => setDraft((x) => ({ ...x, color }))}
              >
                {!color && <span className="text-xs">&nbsp;</span>}
              </button>
            );
          })}
        </div>
      </fieldset>

      {nameError && <span id="project-title-error" className="text-xs text-destructive">{nameError}</span> || <span className="text-xs text-destructive">&nbsp;</span>}
    </div>
  );

  const footer = (
    <>
      {mode === "edit" && editingProject && (
        <Button
          type="button"
          variant="destructive"
          className="mr-auto"
          onClick={() => {
            const confirmed = window.confirm(`Delete "${editingProject.title}"? The project and its items will no longer be visible and cannot be restored in the app yet.`);
            if (!confirmed) return;
            requestMoveProjectToTrash(editingProject.uuid);
          }}
        >
          <Trash />
          Delete
        </Button>
      )}
      <Button type="button" variant="secondary" onClick={attemptClose}>Cancel</Button>
      <Button type="button" onClick={submit} disabled={!canSubmit}>
        {mode === "create" ? "Create" : "Save"}
      </Button>
    </>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={(o) => { if (!o) attemptClose(); }}>
        <SheetContent
          side="bottom"
          className="h-dvh max-w-full overflow-auto rounded-none p-4"
          onEscapeKeyDown={(event) => event.stopPropagation()}
          onInteractOutside={(event) => event.preventDefault()}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{subtitle}</SheetDescription>
          </SheetHeader>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {body}
            <SheetFooter className="mt-6">{footer}</SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) attemptClose(); }}>
      <DialogContent
        onEscapeKeyDown={(event) => event.stopPropagation()}
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{subtitle}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {body}
          <DialogFooter className="mt-6">{footer}</DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
