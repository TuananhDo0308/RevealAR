"use client";

import {
  FileText,
  ImagePlus,
  MousePointerClick,
  Tag,
  Type,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { BLOCK_TYPES_ORDER } from "@/constants/studio";
import type { SpatialBlockType } from "@/types";

const BLOCK_ICONS: Record<SpatialBlockType, typeof Type> = {
  title: Type,
  info: FileText,
  cta: MousePointerClick,
  badge: Tag,
  image: ImagePlus,
};

interface BlocksTabProps {
  onAddBlock: (type: SpatialBlockType) => void;
}

export function BlocksTab({ onAddBlock }: BlocksTabProps) {
  const t = useTranslations("studio.blocks");

  return (
    <div className="space-y-3 p-3">
      <div>
        <h3 className="text-xs font-semibold">{t("heading")}</h3>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{t("hint")}</p>
      </div>

      <div className="space-y-2">
        {BLOCK_TYPES_ORDER.map((type) => {
          const Icon = BLOCK_ICONS[type];
          return (
            <button
              key={type}
              type="button"
              onClick={() => onAddBlock(type)}
              className="flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors hover:border-primary/60 hover:bg-muted/50"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium">{t(`types.${type}.name`)}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  {t(`types.${type}.description`)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
