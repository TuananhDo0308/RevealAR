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
  Hexagon,
  Image as ImageIcon,
  Loader2,
  Lock,
  Minus,
  Plus,
  QrCode,
  Search,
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
  shape: Hexagon,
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
        className={cn(
          "group relative flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-xs transition-colors select-none",
          isSelected
            ? "bg-[#2f7cf6]/18 font-medium text-foreground"
            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          !isVisible && "opacity-45",
          currentZone === "inside" &&
            "bg-[#2f7cf6]/20 ring-1 ring-[#2f7cf6]",
        )}
      >
        {currentZone === "above" ? (
          <span className="pointer-events-none absolute top-0 right-1 left-2 h-[2px] rounded-full bg-[#2f7cf6]" />
        ) : null}
        {currentZone === "below" ? (
          <span className="pointer-events-none absolute right-1 bottom-0 left-2 h-[2px] rounded-full bg-[#2f7cf6]" />
        ) : null}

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
            isSelected ? "text-[#2f7cf6]" : "opacity-75",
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
            className="h-5 min-w-0 flex-1 rounded bg-background px-1 text-xs text-foreground outline-none ring-1 ring-[#2f7cf6]"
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

        {/* Identical Spline/Figma hover controls: Lock + Eye + Delete */}
        <div className="flex items-center gap-0.5">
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
              "flex size-5 items-center justify-center rounded transition-opacity hover:bg-accent",
              el.locked
                ? "text-amber-500 opacity-100"
                : "opacity-0 group-hover:opacity-70 hover:!opacity-100",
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
            className={cn(
              "flex size-5 items-center justify-center rounded transition-opacity hover:bg-accent",
              !isVisible
                ? "opacity-90"
                : "opacity-0 group-hover:opacity-70 hover:!opacity-100",
            )}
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
            className="hidden size-5 items-center justify-center rounded text-destructive/80 hover:bg-accent hover:text-destructive group-hover:flex"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      </div>

      {/* Recursive nested children with identical vertical guide line as LayersTab */}
      {hasChildren && !el.collapsed ? (
        <div className="relative ml-3 border-l border-border pl-0.5">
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
    <div className="space-y-3 p-2.5">
      {/* Scenes / AR Targets (1:1 identical styling to LayersTab) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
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
          <button
            type="button"
            disabled={uploading}
            onClick={() => targetInputRef.current?.click()}
            title={t("targets.addTarget")}
            className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
          >
            {uploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
          </button>
        </div>

        <div className="space-y-0.5">
          {targets.map((tgt, idx) => {
            const active = activeTarget?.id === tgt.id;
            return (
              <div
                key={tgt.id}
                onClick={() => onSelectTarget(tgt.id)}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors",
                  active
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tgt.imageUrl}
                  alt={tgt.name}
                  className="h-7 w-10 shrink-0 rounded border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    #{idx} {tgt.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {elements.length} items
                  </p>
                </div>
                {targets.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={t("targets.deleteTarget")}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTarget(tgt.id);
                    }}
                    className="opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <Separator className="bg-border" />

      {/* Search Bar (1:1 identical to LayersTab) */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchObjects")}
          className="h-7 rounded-md border-border bg-muted/40 pl-8 text-xs"
        />
      </div>

      {/* Hierarchical Layers Tree (1:1 identical to LayersTab) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("layers.heading", { count: elements.length })}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onCreateGroup}
              title={t("createGroup")}
              className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <FolderPlus className="size-3.5" />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    title={t("quickAddObject")}
                    className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-[#2f7cf6] hover:text-white"
                  />
                }
              >
                <Plus className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-48"
              >
                <DropdownMenuItem
                  onClick={onCreateGroup}
                  className="text-xs font-medium"
                >
                  <FolderPlus className="size-3.5 text-[#2f7cf6]" />
                  <span>{t("createGroup")}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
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
                      className="text-xs"
                    >
                      <Icon className="size-3.5 text-muted-foreground" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                  );
                })}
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
                ? "border-[#2f7cf6] bg-[#2f7cf6]/15 text-[#2f7cf6]"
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
