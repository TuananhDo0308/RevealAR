"use client";

import { useMemo, useRef, useState } from "react";
import {
  AtSign,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Hexagon,
  Image as ImageIcon,
  Loader2,
  Lock,
  Minus,
  MousePointerClick,
  Plus,
  Search,
  Square,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Type,
  Unlock,
  Video,
  Volume2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { BLOCK_TYPES_ORDER } from "@/constants/studio";
import type { SpatialBlock, SpatialBlockType, Target } from "@/types";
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

const LAYER_DRAG_MIME = "application/x-revealar-layer-id";

interface LayersTabProps {
  targets: Target[];
  activeTarget: Target | null;
  blocks: SpatialBlock[];
  selectedBlockIds: string[];
  uploading: boolean;
  onSelectTarget: (id: string) => void;
  onAddTarget: (file: File) => void;
  onDeleteTarget: (id: string) => void;
  onAddBlock: (type: SpatialBlockType) => void;
  onCreateGroup: () => void;
  onReparentBlock: (childId: string, newParentId: string | null) => void;
  onSelectBlock: (id: string, additive?: boolean) => void;
  onRenameBlock: (id: string, label: string) => void;
  onToggleBlockVisibility: (block: SpatialBlock) => void;
  onToggleBlockLock: (block: SpatialBlock) => void;
  onToggleBlockCollapse: (block: SpatialBlock) => void;
  onDeleteBlock: (id: string) => void;
}

const BLOCK_ICONS: Record<SpatialBlockType, typeof Type> = {
  group: Folder,
  text: Type,
  button: MousePointerClick,
  card: Square,
  shape: Hexagon,
  divider: Minus,
  image: ImageIcon,
  video: Video,
  audio: Volume2,
  price: DollarSign,
  badge: Tag,
  rating: Star,
  stats: TrendingUp,
  social: AtSign,
  title: Type,
  info: FileText,
  cta: MousePointerClick,
};

function LayerTreeRow({
  block,
  depth,
  childrenMap,
  selectedSet,
  draggingId,
  dropTargetId,
  onDragStart,
  onDragEnd,
  onDragOverTarget,
  onDropOnTarget,
  onSelectBlock,
  onRenameBlock,
  onToggleBlockVisibility,
  onToggleBlockLock,
  onToggleBlockCollapse,
  onDeleteBlock,
}: {
  block: SpatialBlock;
  depth: number;
  childrenMap: Map<string | null, SpatialBlock[]>;
  selectedSet: Set<string>;
  draggingId: string | null;
  dropTargetId: string | null;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDragOverTarget: (id: string | null) => void;
  onDropOnTarget: (childId: string, parentId: string) => void;
  onSelectBlock: (id: string, additive?: boolean) => void;
  onRenameBlock: (id: string, label: string) => void;
  onToggleBlockVisibility: (block: SpatialBlock) => void;
  onToggleBlockLock: (block: SpatialBlock) => void;
  onToggleBlockCollapse: (block: SpatialBlock) => void;
  onDeleteBlock: (id: string) => void;
}) {
  const tStudio = useTranslations("studio");
  const tCommon = useTranslations("common");
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(block.label);
  const children = childrenMap.get(block.id) ?? [];
  const hasChildren = children.length > 0;
  const isContainer = block.type === "group" || block.type === "card";
  const isSelected = selectedSet.has(block.id);
  const isDropOver = dropTargetId === block.id && draggingId !== block.id;

  function commitRename() {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== block.label) {
      onRenameBlock(block.id, trimmed);
    } else {
      setDraftName(block.label);
    }
    setRenaming(false);
  }

  const Icon =
    block.type === "group"
      ? block.collapsed
        ? Folder
        : FolderOpen
      : (BLOCK_ICONS[block.type] ?? FileText);

  return (
    <div>
      <div
        draggable={!renaming}
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData(LAYER_DRAG_MIME, block.id);
          e.dataTransfer.effectAllowed = "move";
          onDragStart(block.id);
        }}
        onDragEnd={onDragEnd}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(LAYER_DRAG_MIME)) {
            e.preventDefault();
            e.stopPropagation();
            onDragOverTarget(block.id);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const draggedId = e.dataTransfer.getData(LAYER_DRAG_MIME);
          onDragOverTarget(null);
          if (draggedId && draggedId !== block.id) {
            onDropOnTarget(draggedId, block.id);
          }
        }}
        onClick={(e) =>
          onSelectBlock(block.id, e.shiftKey || e.metaKey || e.ctrlKey)
        }
        style={{ paddingLeft: 6 + depth * 14 }}
        className={cn(
          "group relative flex h-7 cursor-pointer items-center gap-1 rounded-md pr-1.5 text-[12px] transition-colors select-none",
          isSelected
            ? "bg-white/[0.09] font-medium text-foreground ring-1 ring-white/[0.12]"
            : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
          isDropOver && "bg-[#2f7cf6]/20 ring-1 ring-[#2f7cf6]",
          !block.visible && "opacity-45",
        )}
      >
        {/* Expand/Collapse chevron */}
        {hasChildren || isContainer ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBlockCollapse(block);
            }}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground/70 hover:text-foreground"
          >
            {hasChildren ? (
              block.collapsed ? (
                <ChevronRight className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )
            ) : (
              <span className="size-1 rounded-full bg-white/15" />
            )}
          </button>
        ) : (
          <span className="w-4 shrink-0" />
        )}

        <Icon
          className={cn(
            "size-3.5 shrink-0",
            block.type === "group"
              ? "text-blue-400/90"
              : "opacity-75",
          )}
        />

        {renaming ? (
          <input
            autoFocus
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitRename}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") {
                setDraftName(block.label);
                setRenaming(false);
              }
            }}
            className="h-5 min-w-0 flex-1 rounded bg-black/50 px-1 text-[12px] text-foreground outline-none ring-1 ring-[#2f7cf6]"
          />
        ) : (
          <span
            onDoubleClick={(e) => {
              e.stopPropagation();
              setDraftName(block.label);
              setRenaming(true);
            }}
            className="min-w-0 flex-1 truncate"
          >
            {block.label}
          </span>
        )}

        {/* Spline-style hover controls: Lock + Eye + Delete */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title={
              block.locked ? tStudio("unlockLayer") : tStudio("lockLayer")
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleBlockLock(block);
            }}
            className={cn(
              "flex size-5 items-center justify-center rounded transition-opacity hover:bg-white/[0.08]",
              block.locked
                ? "text-amber-400 opacity-100"
                : "opacity-0 group-hover:opacity-70 hover:!opacity-100",
            )}
          >
            {block.locked ? (
              <Lock className="size-3" />
            ) : (
              <Unlock className="size-3" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBlockVisibility(block);
            }}
            className={cn(
              "flex size-5 items-center justify-center rounded transition-opacity hover:bg-white/[0.08]",
              !block.visible
                ? "opacity-90"
                : "opacity-0 group-hover:opacity-70 hover:!opacity-100",
            )}
          >
            {block.visible ? (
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
              onDeleteBlock(block.id);
            }}
            className="hidden size-5 items-center justify-center rounded text-destructive/80 hover:bg-white/[0.08] hover:text-destructive group-hover:flex"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      </div>

      {/* Recursive nested children with Spline vertical guide line */}
      {hasChildren && !block.collapsed ? (
        <div className="relative ml-3 border-l border-white/[0.07] pl-0.5">
          {children.map((child) => (
            <LayerTreeRow
              key={child.id}
              block={child}
              depth={depth + 1}
              childrenMap={childrenMap}
              selectedSet={selectedSet}
              draggingId={draggingId}
              dropTargetId={dropTargetId}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragOverTarget={onDragOverTarget}
              onDropOnTarget={onDropOnTarget}
              onSelectBlock={onSelectBlock}
              onRenameBlock={onRenameBlock}
              onToggleBlockVisibility={onToggleBlockVisibility}
              onToggleBlockLock={onToggleBlockLock}
              onToggleBlockCollapse={onToggleBlockCollapse}
              onDeleteBlock={onDeleteBlock}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function LayersTab({
  targets,
  activeTarget,
  blocks,
  selectedBlockIds,
  uploading,
  onSelectTarget,
  onAddTarget,
  onDeleteTarget,
  onAddBlock,
  onCreateGroup,
  onReparentBlock,
  onSelectBlock,
  onRenameBlock,
  onToggleBlockVisibility,
  onToggleBlockLock,
  onToggleBlockCollapse,
  onDeleteBlock,
}: LayersTabProps) {
  const t = useTranslations("studio");
  const addTargetInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [rootDropOver, setRootDropOver] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedBlockIds),
    [selectedBlockIds],
  );

  const { childrenMap, rootBlocks } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? blocks.filter((b) => b.label.toLowerCase().includes(q))
      : blocks;

    const idSet = new Set(filtered.map((b) => b.id));
    const map = new Map<string | null, SpatialBlock[]>();

    for (const blk of filtered) {
      const pid = blk.parentId && idSet.has(blk.parentId) ? blk.parentId : null;
      const list = map.get(pid) ?? [];
      list.push(blk);
      map.set(pid, list);
    }

    return {
      childrenMap: map,
      rootBlocks: map.get(null) ?? [],
    };
  }, [blocks, query]);

  return (
    <div className="space-y-3 p-2.5">
      {/* Scenes / AR Targets */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("targets.heading", { count: targets.length })}
          </span>
          <input
            ref={addTargetInputRef}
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
            onClick={() => addTargetInputRef.current?.click()}
            title={t("targets.addTarget")}
            className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-40"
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
            const isCurrent = tgt.id === activeTarget?.id;
            return (
              <div
                key={tgt.id}
                onClick={() => onSelectTarget(tgt.id)}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors",
                  isCurrent
                    ? "bg-white/[0.09] text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tgt.imageUrl}
                  alt={tgt.name}
                  className="h-7 w-10 shrink-0 rounded border border-white/[0.08] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    #{idx} {tgt.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tgt.blocks.length} items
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

      <Separator className="bg-white/[0.06]" />

      {/* Spline Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchObjects")}
          className="h-7 rounded-md border-white/[0.07] bg-white/[0.04] pl-8 text-xs"
        />
      </div>

      {/* Spline Hierarchical Object Tree */}
      <div className="space-y-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("layers.heading", { count: blocks.length })}
          </span>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onCreateGroup}
              title={t("createGroup")}
              className="flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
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
                className="max-h-72 w-48 overflow-y-auto"
              >
                <DropdownMenuItem
                  onClick={onCreateGroup}
                  className="text-xs font-medium"
                >
                  <FolderPlus className="size-3.5 text-blue-400" />
                  <span>{t("createGroup")}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {BLOCK_TYPES_ORDER.map((type) => {
                  const Icon = BLOCK_ICONS[type] ?? FileText;
                  return (
                    <DropdownMenuItem
                      key={type}
                      onClick={() => onAddBlock(type)}
                      className="text-xs"
                    >
                      <Icon className="size-3.5 text-muted-foreground" />
                      <span>{t(`blocks.types.${type}.name`)}</span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {rootBlocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/[0.08] p-3 text-center text-[11px] text-muted-foreground">
            {t("layers.empty")}
          </p>
        ) : (
          <div className="space-y-0.5">
            {rootBlocks.map((block) => (
              <LayerTreeRow
                key={block.id}
                block={block}
                depth={0}
                childrenMap={childrenMap}
                selectedSet={selectedSet}
                draggingId={draggingId}
                dropTargetId={dropTargetId}
                onDragStart={setDraggingId}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDropTargetId(null);
                  setRootDropOver(false);
                }}
                onDragOverTarget={setDropTargetId}
                onDropOnTarget={(childId, parentId) => {
                  onReparentBlock(childId, parentId);
                  setDraggingId(null);
                  setDropTargetId(null);
                }}
                onSelectBlock={onSelectBlock}
                onRenameBlock={onRenameBlock}
                onToggleBlockVisibility={onToggleBlockVisibility}
                onToggleBlockLock={onToggleBlockLock}
                onToggleBlockCollapse={onToggleBlockCollapse}
                onDeleteBlock={onDeleteBlock}
              />
            ))}
          </div>
        )}

        {/* Root un-nest drop zone when dragging a layer */}
        {draggingId ? (
          <div
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes(LAYER_DRAG_MIME)) {
                e.preventDefault();
                setRootDropOver(true);
              }
            }}
            onDragLeave={() => setRootDropOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              const draggedId = e.dataTransfer.getData(LAYER_DRAG_MIME);
              setRootDropOver(false);
              setDraggingId(null);
              if (draggedId) onReparentBlock(draggedId, null);
            }}
            className={cn(
              "mt-2 rounded-md border border-dashed px-2 py-1.5 text-center text-[10px] transition-colors",
              rootDropOver
                ? "border-[#2f7cf6] bg-[#2f7cf6]/15 text-blue-300"
                : "border-white/[0.1] text-muted-foreground",
            )}
          >
            {t("dropToRoot")}
          </div>
        ) : null}
      </div>
    </div>
  );
}
