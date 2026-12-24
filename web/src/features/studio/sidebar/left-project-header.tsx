"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Download,
  PanelLeftClose,
  Pencil,
  Save,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { Campaign } from "@/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LeftProjectHeaderProps {
  campaign: Campaign;
  dirty: boolean;
  saving: boolean;
  onChangeTitle: (title: string) => void;
  onSave: () => Promise<boolean>;
  onExportJson: () => void;
  onCollapsePanel: () => void;
  onRequestExit: () => void;
}

export function LeftProjectHeader({
  campaign,
  dirty,
  saving,
  onChangeTitle,
  onSave,
  onExportJson,
  onCollapsePanel,
  onRequestExit,
}: LeftProjectHeaderProps) {
  const t = useTranslations("studio");
  const tCommon = useTranslations("common");
  const [renaming, setRenaming] = useState(false);

  return (
    <div className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b border-border px-2.5">
      {renaming ? (
        <input
          autoFocus
          value={campaign.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          onBlur={() => setRenaming(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              setRenaming(false);
            }
          }}
          className="h-7 min-w-0 flex-1 rounded-md border border-[#2f7cf6] bg-black/40 px-2 text-xs font-semibold text-foreground outline-none"
        />
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-white/[0.06]"
              />
            }
          >
            <span className="truncate text-xs font-semibold text-foreground">
              {campaign.title}
            </span>
            {dirty ? (
              <span
                className="size-1.5 shrink-0 rounded-full bg-[#2f7cf6]"
                title={t("unsavedBadge")}
              />
            ) : null}
            <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="start" sideOffset={6} className="w-48">
            <DropdownMenuItem onClick={() => setRenaming(true)}>
              <Pencil className="size-3.5" />
              <span>{t("renameProject")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem disabled={saving} onClick={() => onSave()}>
              <Save className="size-3.5" />
              <span>{tCommon("save")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onExportJson}>
              <Download className="size-3.5" />
              <span>{t("exportJson")}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onRequestExit}>
              <ArrowLeft className="size-3.5" />
              <span>{t("backToDashboard")}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <button
        type="button"
        onClick={onCollapsePanel}
        title={t("toggleSidebar")}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground"
      >
        <PanelLeftClose className="size-3.5" />
      </button>
    </div>
  );
}
