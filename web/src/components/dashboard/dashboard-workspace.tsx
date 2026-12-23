"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  FolderPlus,
  LayoutGrid,
  List,
  Menu,
  Plus,
  ScanLine,
  Search,
  Users,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ThemePreset } from "@/db/schema";
import type { CampaignCardItem, SidebarUser } from "@/types";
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
import { SettingsPanel } from "./settings-panel";
import {
  SplineSidebar,
  type DashboardSection,
} from "./spline-sidebar";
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
  const router = useRouter();

  const [items, setItems] = useState<CampaignCardItem[]>(initialCampaigns);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("myFiles");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("lastModified");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreset>("visionos");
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

  function handleFocusSearch() {
    setActiveSection("myFiles");
    setSearchOpen(true);
    setMobileNavOpen(false);
    setTimeout(() => searchInputRef.current?.focus(), 40);
  }

  function handleSelectSection(section: DashboardSection) {
    setActiveSection(section);
    if (section === "home" || section === "myFiles") {
      setStatusFilter("all");
    }
    setMobileNavOpen(false);
  }

  const isFileView = activeSection === "home" || activeSection === "myFiles";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Spline Sidebar */}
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
        {/* Spline Single-Row Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 md:px-6">
          {/* Left Tabs */}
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

            {isFileView ? (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={cn(
                    "text-sm transition-colors",
                    statusFilter === "all"
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t("tabs.myFiles")}
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("published")}
                  className={cn(
                    "hidden text-sm transition-colors sm:inline-block",
                    statusFilter === "published"
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t("tabs.published")}
                </button>
                {searchOpen ? (
                  <div className="relative hidden w-56 sm:block">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("searchPlaceholder")}
                      className="h-7 rounded-lg border-white/[0.08] bg-white/[0.05] pr-7 pl-8 text-xs"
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
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenCreate("visionos")}
                    className="hidden h-7 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-white/[0.08] hover:text-foreground lg:inline-flex"
                  >
                    <FolderPlus className="size-3.5" />
                    {t("newFolder")}
                  </button>
                )}
              </div>
            ) : (
              <h1 className="text-sm font-semibold text-foreground">
                {tSidebar(`nav.${activeSection}`)}
              </h1>
            )}
          </div>

          {/* Right Controls (Exact Spline Cluster) */}
          <div className="flex items-center gap-2">
            {isFileView ? (
              <>
                {/* Grid / List Toggle */}
                <div className="hidden items-center rounded-lg border border-white/[0.06] bg-white/[0.04] p-0.5 sm:inline-flex">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title={t("view.grid")}
                    aria-label={t("view.grid")}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md transition-colors",
                      viewMode === "grid"
                        ? "bg-white/[0.12] text-foreground"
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
                      "flex size-7 items-center justify-center rounded-md transition-colors",
                      viewMode === "list"
                        ? "bg-white/[0.12] text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <List className="size-3.5" />
                  </button>
                </div>

                {/* Status Filter Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="hidden h-8 items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.04] px-3 text-xs font-medium text-foreground transition-colors hover:bg-white/[0.08] md:inline-flex"
                      />
                    }
                  >
                    <span>{t(`filters.${statusFilter}`)}</span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                      {t("filters.all")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setStatusFilter("published")}
                    >
                      {t("filters.published")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setStatusFilter("draft")}>
                      {t("filters.draft")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Sort Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="hidden h-8 items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.04] px-3 text-xs font-medium text-foreground transition-colors hover:bg-white/[0.08] lg:inline-flex"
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
              </>
            ) : null}

            {/* Spline Blue Primary Create CTA */}
            <Button
              size="sm"
              onClick={() => handleOpenCreate("visionos")}
              className="h-8 gap-1.5 rounded-lg bg-[#2f7cf6] px-3.5 text-xs font-medium text-white hover:bg-[#256be0]"
            >
              <Plus className="size-3.5" />
              <span>{t("createCampaign")}</span>
              <ChevronDown className="size-3 opacity-80" />
            </Button>
          </div>
        </header>

        {/* Scrollable Workspace Canvas */}
        <main className="flex-1 overflow-y-auto px-4 pt-2 pb-10 md:px-6">
          {isFileView ? (
            items.length === 0 ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] px-6 py-16 text-center">
                <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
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
                  className="mt-5 bg-[#2f7cf6] text-white hover:bg-[#256be0]"
                >
                  <Plus className="size-3.5" />
                  {t("createCampaign")}
                </Button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] px-6 py-12 text-center">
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
              <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
            )
          ) : activeSection === "templates" ? (
            <TemplatesGallery
              onSelectTemplate={(theme) => handleOpenCreate(theme)}
            />
          ) : activeSection === "settings" ? (
            <SettingsPanel user={user} />
          ) : activeSection === "analytics" ? (
            <div className="max-w-3xl space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalCampaigns")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {items.length}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalTargets")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {totalTargets}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("stats.totalScans")}
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">
                    {totalScans}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] px-6 py-12 text-center">
                <BarChart3 className="mb-2.5 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {t("templatesSection.comingSoonTitle")}
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {t("templatesSection.comingSoonDescription")}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] px-6 py-16 text-center">
              {activeSection === "community" ? (
                <Users className="mb-2.5 size-6 text-muted-foreground" />
              ) : (
                <BookOpen className="mb-2.5 size-6 text-muted-foreground" />
              )}
              <p className="text-sm font-medium text-foreground">
                {t("templatesSection.comingSoonTitle")}
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {t("templatesSection.comingSoonDescription")}
              </p>
            </div>
          )}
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
