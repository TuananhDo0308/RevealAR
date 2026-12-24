"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  LayoutGrid,
  List,
  Loader2,
  Menu,
  Plus,
  ScanLine,
  Search,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  getDefaultStarterForTheme,
  type TargetDesignStarter,
} from "@/constants/target-designer";
import type { CampaignCardItem, SidebarUser, ThemePreset } from "@/types";
import { STUDIO_TEMPLATES } from "@/features/studio/templates";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { CampaignCard } from "./campaign-card";
import { CreateCampaignDialog } from "./create-campaign-dialog";
import { DashboardHomeView } from "./dashboard-home-view";
import { GuidesPanel } from "./guides-panel";
import { SettingsPanel } from "./settings-panel";
import { SplineSidebar, type DashboardSection } from "./spline-sidebar";
import { TemplateVisualPreview } from "./template-visual-preview";
import { TemplatesGallery } from "./templates-gallery";

type StatusFilter = "all" | "published" | "draft";
type SortOrder = "lastModified" | "nameAsc" | "mostTargets";
type ViewMode = "grid" | "list";

interface DashboardWorkspaceProps {
  user: SidebarUser;
  initialCampaigns: CampaignCardItem[];
  totalTargets: number;
  totalScans: number;
}

export function DashboardWorkspace({
  user,
  initialCampaigns,
  totalTargets,
  totalScans,
}: DashboardWorkspaceProps) {
  const t = useTranslations("dashboard");
  const tSidebar = useTranslations("sidebar");
  const tRoot = useTranslations();
  const router = useRouter();

  const [items, setItems] = useState<CampaignCardItem[]>(initialCampaigns);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>("home");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("lastModified");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreset>("visionos");
  const [creatingTemplateId, setCreatingTemplateId] = useState<string | null>(
    null,
  );
  const [nowMs] = useState(() => Date.now());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const publishedCampaign = useMemo(
    () => items.find((c) => c.status === "published"),
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "nameAsc") return a.title.localeCompare(b.title, "vi");
      if (sortOrder === "mostTargets") return b.targetsCount - a.targetsCount;
      return (
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  }, [items, searchQuery, statusFilter, sortOrder]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  function handleOpenCreate(theme: ThemePreset = "visionos") {
    setSelectedTheme(theme);
    setCreateOpen(true);
    setMobileNavOpen(false);
  }

  async function handleInstantCreate(options: {
    id: string;
    title: string;
    theme: ThemePreset;
    targetStarterId?: string;
  }) {
    if (creatingTemplateId) return;
    setCreatingTemplateId(options.id);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: options.title,
          theme: options.theme,
          targetStarterId: options.targetStarterId,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { campaign: { id: string } };
      router.push(`/studio/${data.campaign.id}`);
      router.refresh();
    } finally {
      setCreatingTemplateId(null);
    }
  }

  function handleInstantCreateScenario(starter: TargetDesignStarter) {
    const cleanTitle = tRoot(starter.nameKey).replace(/\s*\([^)]*\)\s*$/, "");
    void handleInstantCreate({
      id: starter.id,
      title: cleanTitle,
      theme: starter.pairedTheme,
      targetStarterId: starter.id,
    });
  }

  function handleInstantCreateTheme(theme: ThemePreset) {
    const starter = getDefaultStarterForTheme(theme);
    void handleInstantCreate({
      id: theme,
      title: tRoot(`templates.${theme}.name`),
      theme,
      targetStarterId: starter.id,
    });
  }

  function handleFocusSearch() {
    setActiveSection("myFiles");
    setSearchOpen(true);
    setMobileNavOpen(false);
    setTimeout(() => searchInputRef.current?.focus(), 40);
  }

  function handleSelectSection(section: DashboardSection) {
    setActiveSection(section);
    if (section === "myFiles") {
      setStatusFilter("all");
    }
    setMobileNavOpen(false);
  }

  const isMyFilesView = activeSection === "myFiles";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <SplineSidebar
        user={user}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onCreateProject={() => handleOpenCreate("visionos")}
        onFocusSearch={handleFocusSearch}
        publishedCampaign={publishedCampaign}
        className="hidden md:flex"
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean Top Header Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="md:hidden"
                    aria-label="Menu"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[228px] p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <SplineSidebar
                  user={user}
                  activeSection={activeSection}
                  onSelectSection={handleSelectSection}
                  onCreateProject={() => handleOpenCreate("visionos")}
                  onFocusSearch={handleFocusSearch}
                  publishedCampaign={publishedCampaign}
                  className="w-full border-r-0"
                />
              </SheetContent>
            </Sheet>

            <h1 className="text-sm font-semibold text-foreground">
              {tSidebar(`nav.${activeSection}`)}
            </h1>

            {isMyFilesView && searchOpen ? (
              <div className="relative hidden w-56 sm:block">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="h-7 rounded-md pr-7 pl-8 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={t("clearFilters")}
                >
                  <X className="size-3" />
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => handleOpenCreate("visionos")}
              className="h-8 gap-1.5 bg-[#0d99ff] px-3 text-xs font-medium text-white hover:bg-[#0b87e3]"
            >
              <Plus className="size-3.5" />
              <span>{t("createCampaign")}</span>
            </Button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 overflow-y-auto px-4 py-5 md:px-6">
          {activeSection === "home" ? (
            <DashboardHomeView
              user={user}
              campaigns={items}
              nowMs={nowMs}
              onCreateWithTheme={handleInstantCreateTheme}
              onViewAllFiles={() => handleSelectSection("myFiles")}
              onViewTemplates={() => handleSelectSection("templates")}
            />
          ) : isMyFilesView ? (
            <div className="space-y-6">
              {/* Recommended Templates Strip (Like Figma Recents Screenshot #3) */}
              <section className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">
                    {t("recommendedTemplates")}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectSection("templates")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0d99ff] hover:underline"
                  >
                    <span>{t("seeMoreTemplates")}</span>
                    <ArrowRight className="size-3" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                  {STUDIO_TEMPLATES.slice(0, 5).map((tpl) => {
                    const isCreating = creatingTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        disabled={creatingTemplateId !== null}
                        onClick={() => handleInstantCreateTheme(tpl.id)}
                        className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card text-left transition-colors hover:border-foreground/25 disabled:pointer-events-none disabled:opacity-65"
                      >
                        <TemplateVisualPreview tpl={tpl} compact />
                        <div className="flex items-center justify-between gap-1.5 border-t border-border px-2.5 py-2">
                          <p className="truncate text-xs font-medium text-foreground">
                            {tRoot(tpl.nameKey)}
                          </p>
                          {isCreating ? (
                            <Loader2 className="size-3 shrink-0 animate-spin text-[#0d99ff]" />
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Filter Tabs + View Controls Row (Like Figma Recents Screenshot #3) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  {(
                    [
                      { id: "all", label: t("filters.all") },
                      { id: "published", label: t("filters.published") },
                      { id: "draft", label: t("filters.draft") },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={cn(
                          "text-xs transition-colors",
                          active
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  {/* Sort Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        />
                      }
                    >
                      <span>{t(`sort.${sortOrder}`)}</span>
                      <ChevronDown className="size-3 text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        onClick={() => setSortOrder("lastModified")}
                      >
                        {t("sort.lastModified")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setSortOrder("nameAsc")}>
                        {t("sort.nameAsc")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setSortOrder("mostTargets")}
                      >
                        {t("sort.mostTargets")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Grid / List Toggle */}
                  <div className="inline-flex items-center rounded-md border border-border bg-muted/50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      title={t("view.grid")}
                      aria-label={t("view.grid")}
                      className={cn(
                        "flex size-6 items-center justify-center rounded transition-colors",
                        viewMode === "grid"
                          ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <LayoutGrid className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      title={t("view.list")}
                      aria-label={t("view.list")}
                      className={cn(
                        "flex size-6 items-center justify-center rounded transition-colors",
                        viewMode === "list"
                          ? "bg-background text-foreground shadow-2xs dark:bg-white/[0.12]"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <List className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Projects Grid / List */}
              {items.length === 0 ? (
                <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-16 text-center">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-muted/50">
                    <ScanLine className="size-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {t("empty.title")}
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    {t("empty.description")}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => handleOpenCreate("visionos")}
                    className="mt-5 bg-[#0d99ff] text-white hover:bg-[#0b87e3]"
                  >
                    <Plus className="size-3.5" />
                    {t("createCampaign")}
                  </Button>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">
                    {t("noResults.title")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("noResults.description")}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                  >
                    {t("clearFilters")}
                  </Button>
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredItems.map((campaign) => (
                    <CampaignCard
                      key={campaign.id}
                      campaign={campaign}
                      viewMode="grid"
                      deleting={deletingId === campaign.id}
                      nowMs={nowMs}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredItems.map((campaign) => (
                    <CampaignCard
                      key={campaign.id}
                      campaign={campaign}
                      viewMode="list"
                      deleting={deletingId === campaign.id}
                      nowMs={nowMs}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : activeSection === "templates" ? (
            <TemplatesGallery
              creatingId={creatingTemplateId}
              onSelectScenario={handleInstantCreateScenario}
            />
          ) : activeSection === "settings" ? (
            <SettingsPanel user={user} />
          ) : activeSection === "analytics" ? (
            <div className="max-w-3xl space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalCampaigns")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {items.length}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalTargets")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {totalTargets}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalScans")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {totalScans}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <BarChart3 className="mb-2.5 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {t("templatesSection.comingSoonTitle")}
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {t("templatesSection.comingSoonDescription")}
                </p>
              </div>
            </div>
          ) : activeSection === "academy" ? (
            <GuidesPanel
              onCreateProject={() => handleOpenCreate("visionos")}
              onBrowseTemplates={() => handleSelectSection("templates")}
            />
          ) : null}
        </main>
      </div>

      <CreateCampaignDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultTheme={selectedTheme}
        hideTrigger
      />
    </div>
  );
}
