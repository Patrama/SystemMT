import { useId, useRef, useState, type ReactNode } from "react";
import { Calendar, ChevronDown, House, MapPin, Phone, Target } from "lucide-react";
import { portalConfig } from "@/config/portal";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { uploadProof } from "@/lib/portal/api";
import { usePortalStore } from "@/lib/portal/store";
import { field, maxPhotos, normalizeUrl, otherTeammates } from "@/lib/portal/tasks";
import type { TaskRecord } from "@/lib/portal/types";
import { fileToDataUrl } from "@/lib/portal/upload-file";

export function TaskCard({
  task,
  collapsed,
  onToggle,
}: {
  task: TaskRecord;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const user = usePortalStore((state) => state.user);
  const notify = usePortalStore((state) => state.notify);
  const fileId = useId();
  const noteId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

  const client = field(task, portalConfig.taskFields.client) || "N/A";
  const taskName = field(task, portalConfig.taskFields.task) || "N/A";
  const date = field(task, portalConfig.taskFields.date);
  const hours = field(task, portalConfig.taskFields.hours);
  const note = field(task, portalConfig.taskFields.note) || portalConfig.copy.noNote;
  const team = otherTeammates(task, user.name);
  const contact = normalizeUrl(field(task, portalConfig.taskFields.contact));
  const location = normalizeUrl(field(task, portalConfig.taskFields.location));

  const submit = async () => {
    if (busy.current) return;
    if (!file) {
      notify({ title: "Proof needed", body: portalConfig.copy.fileRequired });
      return;
    }
    const clientName = field(task, portalConfig.taskFields.client);
    if (!clientName) {
      notify({ title: "Cannot file proof", body: portalConfig.copy.missingClient });
      return;
    }
    setUploading(true);
    busy.current = true;
    try {
      const fileData = await fileToDataUrl(file);
      const result = await uploadProof({
        userName: user.name,
        clientName,
        employeeNotes: notes.trim(),
        fileData,
      });
      notify({ title: result.ok ? "Upload successful" : "Upload rejected", body: result.message });
      if (result.ok) {
        setNotes("");
        setFile(null);
        if (fileRef.current) fileRef.current.value = "";
      }
    } catch (error) {
      const body = error instanceof Error ? error.message : portalConfig.copy.fileUnreadable;
      notify({ title: "Upload rejected", body });
    } finally {
      busy.current = false;
      setUploading(false);
    }
  };

  return (
    <article className="task-card overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="flex items-stretch">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left"
          aria-expanded={!collapsed}
          onClick={onToggle}
        >
          <span className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
            <span className="flex min-w-0 flex-col gap-1">
              <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                <House className="size-4 shrink-0 text-subtle" aria-hidden="true" />
                <span className="min-w-0 break-words">{client}</span>
              </span>
              <span className="flex min-w-0 items-center gap-2 text-sm text-subtle">
                <Target className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{taskName}</span>
              </span>
            </span>
            <span className="flex min-w-0 flex-col items-start gap-1 sm:items-end">
              {team ? (
                <span className="max-w-full break-words rounded-full border border-border bg-muted px-2 py-1 text-xs font-semibold text-subtle">
                  {team}
                </span>
              ) : null}
              {date ? (
                <span className="flex items-center gap-1 text-xs text-subtle">
                  <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                  {date}
                </span>
              ) : null}
            </span>
          </span>
          <ChevronDown
            className={cn("mt-0.5 size-5 shrink-0 text-subtle transition-transform", collapsed && "-rotate-90")}
            aria-hidden="true"
          />
        </button>
      </div>
      <div className={cn("flex flex-col gap-3 border-t border-border bg-primary-soft px-4 py-3", collapsed && "hidden")}>
        <div className="rounded-control border border-warn-line border-l-4 border-l-warn bg-warn-soft px-3 py-2">
          <p className="text-xs font-bold tracking-wide text-warn uppercase">
            {hours || portalConfig.copy.importantNote}
          </p>
          <p className="mt-1 break-words text-sm leading-6 text-fg">{note}</p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <LinkButton href={contact} label="Contact" icon={<Phone className="size-4" aria-hidden="true" />} />
          <LinkButton href={location} label="Location" icon={<MapPin className="size-4" aria-hidden="true" />} secondary />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={fileId} className="text-sm font-semibold text-subtle">
            Upload verification (max {maxPhotos(task)})
          </label>
          <input
            ref={fileRef}
            id={fileId}
            className="sr-only"
            type="file"
            accept="image/*,video/*"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <label
            htmlFor={fileId}
            className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-control border border-border bg-card px-3 text-sm"
          >
            <span className="shrink-0 rounded-control bg-primary px-3 py-1.5 font-semibold text-primary-fg">Choose file</span>
            <span className="min-w-0 truncate text-subtle">{file?.name ?? "No file selected"}</span>
          </label>
          <label className="sr-only" htmlFor={noteId}>
            Completion notes
          </label>
          <TextArea
            id={noteId}
            value={notes}
            placeholder="Write completion notes or validation remarks…"
            onChange={(event) => setNotes(event.target.value)}
          />
          <Button disabled={uploading} onClick={() => void submit()}>
            {uploading ? "Uploading…" : "Submit verification"}
          </Button>
        </div>
      </div>
    </article>
  );
}

function LinkButton({
  href,
  label,
  icon,
  secondary = false,
}: {
  href: string | null;
  label: string;
  icon: ReactNode;
  secondary?: boolean;
}) {
  const className = cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold",
    secondary ? "border border-border bg-muted text-fg" : "bg-primary text-primary-fg",
    !href && "pointer-events-none opacity-60",
  );
  if (!href) {
    return (
      <span className={className} aria-disabled="true">
        {icon}
        {label}
      </span>
    );
  }
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {icon}
      {label}
    </a>
  );
}
