"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Lock,
  Minus,
  Plus,
  QrCode,
  Search,
  Square,
  Trash2,
  Type,
  Unlock,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { Target, TargetElement, TargetElementType } from "@/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const TARGET_LAYER_MIME = "application/x-revealar-target-layer";

const ELEMENT_ICONS: Record<TargetElementType, typeof Type> = {
  group: Folder,
  text: Type,
  shape: Square,
  image: ImageIcon,
  qrBadge: QrCode,
  divider: Minus,
};

type DropZone = "above" | "inside" | "below";

interface TargetLayersTreeProps {
  targets: Target[];
  activeTarget: Target | null;
  elements: TargetElement[];
  selectedElementIds: string[];
  uploading: boolean;
  onSelectTarget: (id: string) => void;
  onAddTarget: (file: File) => void;
  onDeleteTarget: (id: string) => void;
  onAddElement: (type: TargetElementType) => void;
  onCreateGroup: () => void;
  onReorderElement: (
    dragId: string,
    targetId: string,
    position: DropZone,
  ) => void;
  onReparentElement: (childId: string, newParentId: string | null) => void;
  onSelectElement: (id: string, additive?: boolean) => void;
  onRenameElement: (id: string, label: string) => void;
  onToggleVisibility: (el: TargetElement) => void;
  onToggleLock: (el: TargetElement) => void;
  onToggleCollapse: (el: TargetElement) => void;
  onDeleteElement: (id: string) => void;
}

function TargetLayerRow({
  el,
  depth,
  childrenMap,
  selectedSet,
  draggingId,
  dropState,
  onDragStart,
  onDragEnd,
  onDropStateChange,
  onDropOnRow,
  onSelect,
  onRename,
  onToggleVisibility,
  onToggleLock,
  onToggleCollapse,
  onDelete,
}: {
  el: TargetElement;
  depth: number;
  childrenMap: Map<string | null, TargetElement[]>;
  selectedSet: Set<string>;
  draggingId: string | null;
  dropState: { id: string; zone: DropZone } | null;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDropStateChange: (next: { id: string; zone: DropZone } | null) => void;
  onDropOnRow: (dragId: string, targetId: string, zone: DropZone) => void;
  onSelect: (id: string, additive?: boolean) => void;
  onRename: (id: string, label: string) => void;
  onToggleVisibility: (el: TargetElement) => void;
  onToggleLock: (el: TargetElement) => void;
  onToggleCollapse: (el: TargetElement) => void;
  onDelete: (id: string) => void;
}) {
  const tStudio = useTranslations("studio");
  const tCommon = useTranslations("common");
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(el.label);

  const children = childrenMap.get(el.id) ?? [];
  const hasChildren = children.length > 0;
  const isContainer = el.type === "group" || el.type === "shape";
  const isSelected = selectedSet.has(el.id);
  const isVisible = el.visible !== false;
  const currentZone =
    dropState?.id === el.id && draggingId !== el.id ? dropState.zone : null;

  function commitRename() {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== el.label) {
      onRename(el.id, trimmed);
    } else {
      setDraftName(el.label);
    }
    setRenaming(false);
  }

  const Icon =
    el.type === "group"
      ? el.collapsed
        ? Folder
        : FolderOpen
      : ELEMENT_ICONS[el.type];

  return (
    <div>
      <div
        draggable={!renaming}
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData(TARGET_LAYER_MIME, el.id);
          e.dataTransfer.effectAllowed = "move";
          onDragStart(el.id);
        }}
        onDragEnd={onDragEnd}
        onDragOver={(e) => {
          if (!draggingId || draggingId === el.id) return;
          e.preventDefault();
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientY - rect.top) / Math.max(1, rect.height);
          let zone: DropZone;
          if (isContainer) {
            zone = ratio < 0.25 ? "above" : ratio > 0.75 ? "below" : "inside";
          } else {
            zone = ratio < 0.5 ? "above" : "below";
          }
          onDropStateChange({ id: el.id, zone });
        }}
        onDragLeave={() => {
          if (dropState?.id === el.id) onDropStateChange(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const dragId =
            e.dataTransfer.getData(TARGET_LAYER_MIME) || draggingId;
          const zone = currentZone ?? (isContainer ? "inside" : "above");
          onDropStateChange(null);
          if (dragId && dragId !== el.id) {
            onDropOnRow(dragId, el.id, zone);
          }
        }}
        onClick={(e) => onSelect(el.id, e.shiftKey || e.metaKey || e.ctrlKey)}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        className={cn(
          "group relative flex cursor-pointer items-center gap-1 rounded-md py-1 pr-1.5 text-xs transition-colors select-none",
          isSelected
            ? "bg-[#0d99ff]/15 font-medium text-foreground ring-1 ring-[#0d99ff]/40"
            : "text-foreground/85 hover:bg-muted/70",
          !isVisible && "opacity-45",
          currentZone === "inside" &&
            "bg-[#0d99ff]/20 ring-1 ring-[#0d99ff]",
        )}
      >
        {/* Top/Bottom insertion indicator bar (Figma-style blue line) */}
        {currentZone === "above" ? (
          <span className="pointer-events-none absolute top-0 right-1 left-2 h-[2px] rounded-full bg-[#0d99ff]" />
        ) : null}
        {currentZone === "below" ? (
          <span className="pointer-events-none absolute right-1 bottom-0 left-2 h-[2px] rounded-full bg-[#0d99ff]" />
        ) : null}

        {/* Expand / collapse chevron */}
        {hasChildren || el.type === "group" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(el);
            }}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          >
            {el.collapsed ? (
              <ChevronRight className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
          </button>
        ) : (
          <span className="size-4 shrink-0" />
        )}

        <Icon
          className={cn(
            "size-3.5 shrink-0",
            isSelected ? "text-[#0d99ff]" : "text-muted-foreground",
          )}
        />

        {renaming ? (
          <input
            autoFocus
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") {
                setDraftName(el.label);
                setRenaming(false);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="h-5 min-w-0 flex-1 rounded bg-background px-1 text-xs outline-none ring-1 ring-[#0d99ff]"
          />
        ) : (
          <span
            onDoubleClick={(e) => {
              e.stopPropagation();
              setDraftName(el.label);
              setRenaming(true);
            }}
            className="min-w-0 flex-1 truncate"
          >
            {el.label}
          </span>
        )}

        <div
          className={cn(
            "flex items-center gap-0.5 transition-opacity",
            !isVisible || el.locked
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100",
          )}
        >
          <button
            type="button"
            title={
              el.locked ? tStudio("unlockLayer") : tStudio("lockLayer")
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleLock(el);
            }}
            className={cn(
              "flex size-5 items-center justify-center rounded hover:bg-accent",
              el.locked ? "text-amber-500" : "text-muted-foreground",
            )}
          >
            {el.locked ? (
              <Lock className="size-3" />
            ) : (
              <Unlock className="size-3" />
            )}
          </button>
          <button
            type="button"
            title={tStudio("inspector.toggleVisibility")}
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility(el);
            }}
            className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {isVisible ? (
              <Eye className="size-3" />
            ) : (
              <EyeOff className="size-3" />
            )}
          </button>
          <button
            type="button"
            title={tCommon("delete")}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(el.id);
            }}
            className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      </div>

      {hasChildren && !el.collapsed ? (
        <div>
          {children.map((child) => (
            <TargetLayerRow
              key={child.id}
              el={child}
              depth={depth + 1}
              childrenMap={childrenMap}
              selectedSet={selectedSet}
              draggingId={draggingId}
              dropState={dropState}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDropStateChange={onDropStateChange}
              onDropOnRow={onDropOnRow}
              onSelect={onSelect}
              onRename={onRename}
              onToggleVisibility={onToggleVisibility}
              onToggleLock={onToggleLock}
              onToggleCollapse={onToggleCollapse}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TargetLayersTree({
  targets,
  activeTarget,
  elements,
  selectedElementIds,
  uploading,
  onSelectTarget,
  onAddTarget,
  onDeleteTarget,
  onAddElement,
  onCreateGroup,
  onReorderElement,
  onReparentElement,
  onSelectElement,
  onRenameElement,
  onToggleVisibility,
  onToggleLock,
  onToggleCollapse,
  onDeleteElement,
}: TargetLayersTreeProps) {
  const t = useTranslations("studio");
  const tTarget = useTranslations("studio.targetDesigner");
  const targetInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropState, setDropState] = useState<{
    id: string;
    zone: DropZone;
  } | null>(null);
  const [rootDropOver, setRootDropOver] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedElementIds),
    [selectedElementIds],
  );

  const { rootItems, childrenMap } = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Reverse so top-most rendered layer appears at top of Figma Layers list
    const reversed = [...elements].reverse();
    const idSet = new Set(elements.map((e) => e.id));
    const map = new Map<string | null, TargetElement[]>();

    for (const el of reversed) {
      if (q && !el.label.toLowerCase().includes(q)) continue;
      const parentKey =
        !q && el.parentId && idSet.has(el.parentId) ? el.parentId : null;
      const arr = map.get(parentKey) ?? [];
      arr.push(el);
      map.set(parentKey, arr);
    }

    return {
      rootItems: map.get(null) ?? [],
      childrenMap: map,
    };
  }, [elements, search]);

  return (
    <div className="space-y-3 p-3 pb-6">
      {/* Targets Switcher (same as 2D/3D LayersTab) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("targets.heading", { count: targets.length })}
          </span>
          <input
            ref={targetInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onAddTarget(file);
              e.target.value = "";
            }}
          />
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={uploading}
            title={t("targets.addTarget")}
            onClick={() => targetInputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
          </Button>
        </div>

        <div className="space-y-1">
          {targets.map((tgt, idx) => {
            const active = activeTarget?.id === tgt.id;
            return (
              <div
                key={tgt.id}
                onClick={() => onSelectTarget(tgt.id)}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors",
                  active
                    ? "border-[#0d99ff]/50 bg-[#0d99ff]/10"
                    : "border-transparent hover:bg-muted/70",
                )}
              >
                <div className="h-7 w-9 shrink-0 overflow-hidden rounded border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tgt.imageUrl}
                    alt={tgt.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    #{idx} {tgt.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {elements.length} layers
                  </p>
                </div>
                {targets.length > 1 ? (
                  <button
                    type="button"
                    title={t("targets.deleteTarget")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTarget(tgt.id);
                    }}
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <Separator className="bg-border" />

      {/* Search Layers */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchObjects")}
          className="h-7 pl-7 text-xs"
        />
      </div>

      {/* Target Artboard Layers Header + Quick Add + Group */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {tTarget("layersHeading", { count: elements.length })}
          </span>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-xs"
              title={t("createGroup")}
              onClick={onCreateGroup}
            >
              <FolderPlus className="size-3.5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={t("quickAddObject")}
                  />
                }
              >
                <Plus className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {(
                  [
                    { type: "text", label: tTarget("addText") },
                    { type: "shape", label: tTarget("addShape") },
                    { type: "image", label: tTarget("addImage") },
                    { type: "qrBadge", label: tTarget("addQrBadge") },
                    { type: "divider", label: tTarget("addDivider") },
                  ] as const
                ).map((item) => {
                  const Icon = ELEMENT_ICONS[item.type];
                  return (
                    <DropdownMenuItem
                      key={item.type}
                      onClick={() => onAddElement(item.type)}
                      className="gap-2 text-xs"
                    >
                      <Icon className="size-3.5 text-muted-foreground" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onCreateGroup}
                  className="gap-2 text-xs"
                >
                  <FolderPlus className="size-3.5 text-muted-foreground" />
                  <span>{t("createGroup")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Root drop zone when dragging nested child */}
        {draggingId ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setRootDropOver(true);
            }}
            onDragLeave={() => setRootDropOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              const dragId =
                e.dataTransfer.getData(TARGET_LAYER_MIME) || draggingId;
              setRootDropOver(false);
              setDraggingId(null);
              if (dragId) onReparentElement(dragId, null);
            }}
            className={cn(
              "rounded-md border border-dashed px-2 py-1.5 text-center text-[10px] transition-colors",
              rootDropOver
                ? "border-[#0d99ff] bg-[#0d99ff]/15 text-[#0d99ff]"
                : "border-border text-muted-foreground",
            )}
          >
            {t("dropToRoot")}
          </div>
        ) : null}

        {rootItems.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-center text-[11px] text-muted-foreground">
            {tTarget("layersEmpty")}
          </p>
        ) : (
          <div className="space-y-0.5">
            {rootItems.map((el) => (
              <TargetLayerRow
                key={el.id}
                el={el}
                depth={0}
                childrenMap={childrenMap}
                selectedSet={selectedSet}
                draggingId={draggingId}
                dropState={dropState}
                onDragStart={setDraggingId}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDropState(null);
                  setRootDropOver(false);
                }}
                onDropStateChange={setDropState}
                onDropOnRow={onReorderElement}
                onSelect={onSelectElement}
                onRename={onRenameElement}
                onToggleVisibility={onToggleVisibility}
                onToggleLock={onToggleLock}
                onToggleCollapse={onToggleCollapse}
                onDelete={onDeleteElement}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
