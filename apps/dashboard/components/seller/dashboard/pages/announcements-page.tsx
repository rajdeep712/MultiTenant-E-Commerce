"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import axios from "axios";
import { Check, Loader2, Megaphone, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/seller/dashboard/empty-state";
import { WidgetError } from "@/components/seller/dashboard/widget-error";
import { api } from "@/lib/api";
import { useDashboard } from "@/stores/dashboard-store";
import type {
  StorefrontAnnouncement,
  StorefrontAnnouncementCatalog,
} from "@/lib/dashboard-types";

const MAX_TEXT_LENGTH = 200;

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

const announcementLabel = (type: string) => {
  if (type.startsWith("Pulse")) return "Pulse announcement bar";
  if (type.startsWith("Aether")) return "Aether announcement bar";
  return "Announcement bar";
};

const templateLabel = (template: string) =>
  template === "aether" ? "Aether" : "Pulse";

function AnnouncementsSkeleton() {
  return (
    <Card className="border-border shadow-sm">
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-2.5 w-56" />
          </div>
        </div>
        <div className="space-y-2 border-t border-border pt-4">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}

export function AnnouncementsPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [data, setData] = useState<StorefrontAnnouncementCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      setEditingId(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);
    setEditingId(null);

    api
      .get("/dashboard/announcements")
      .then((response) => {
        if (!active) return;
        setData(response.data.data as StorefrontAnnouncementCatalog);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore, refreshKey]);

  const replaceAnnouncement = (updated: StorefrontAnnouncement) => {
    setData((current) =>
      current
        ? {
            ...current,
            announcements: current.announcements.map((announcement) =>
              announcement.id === updated.id ? updated : announcement,
            ),
          }
        : current,
    );
  };

  const toggleVisibility = async (
    announcement: StorefrontAnnouncement,
    visible: boolean,
  ) => {
    if (busyId) return;

    setBusyId(announcement.id);
    try {
      const response = await api.patch(
        `/dashboard/announcements/${announcement.id}`,
        { visible },
      );
      const updated = response.data.data as StorefrontAnnouncement;
      replaceAnnouncement(updated);
      toast.success(
        visible
          ? "Announcement is now visible in your storefront."
          : "Announcement is now hidden from your storefront.",
      );
    } catch (saveError) {
      toast.error(
        getErrorMessage(
          saveError,
          "Could not update announcement visibility. Try again.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (announcement: StorefrontAnnouncement) => {
    setEditingId(announcement.id);
    setDraft(announcement.text);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraft("");
  };

  const saveText = async (announcement: StorefrontAnnouncement) => {
    if (busyId) return;

    const text = draft.trim();
    if (!text) {
      toast.error("Enter announcement text.");
      return;
    }

    if (text === announcement.text) {
      cancelEditing();
      return;
    }

    setBusyId(announcement.id);
    try {
      const response = await api.patch(
        `/dashboard/announcements/${announcement.id}`,
        { text },
      );
      const updated = response.data.data as StorefrontAnnouncement;
      replaceAnnouncement(updated);
      cancelEditing();
      toast.success("Announcement text updated.");
    } catch (saveError) {
      toast.error(
        getErrorMessage(
          saveError,
          "Could not update announcement text. Try again.",
        ),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    announcement: StorefrontAnnouncement,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveText(announcement);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEditing();
    }
  };

  const announcements = data?.announcements ?? [];
  const template = templateLabel(data?.template ?? "pulse");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-foreground">Announcements</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Control the announcement bar in your storefront. Changes go live
          immediately.
        </p>
      </div>

      {loading ? (
        <AnnouncementsSkeleton />
      ) : error ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            <WidgetError
              label="announcements"
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          </CardContent>
        </Card>
      ) : announcements.length === 0 ? (
        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={Megaphone}
              title="No storefront announcement"
              description="Your storefront design does not include an announcement bar."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => {
            const editing = editingId === announcement.id;
            const busy = busyId === announcement.id;
            const disabled = busyId !== null;

            return (
              <Card
                key={announcement.id}
                className="overflow-hidden border-border shadow-sm"
              >
                <CardContent className="p-0">
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Megaphone className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-foreground">
                            {announcementLabel(announcement.type)}
                          </h2>
                          <Badge
                            variant="outline"
                            className={
                              announcement.visible
                                ? "border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-300"
                                : "border-border bg-muted text-[10px] font-medium text-muted-foreground"
                            }
                          >
                            {announcement.visible ? "Visible" : "Hidden"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Shown at the top of your {template} storefront.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:pt-1">
                      {busy && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                      )}
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {announcement.visible ? "Visible" : "Hidden"}
                      </span>
                      <Switch
                        checked={announcement.visible}
                        onCheckedChange={(checked) => {
                          void toggleVisibility(announcement, checked);
                        }}
                        disabled={disabled}
                        aria-label={`Toggle ${announcementLabel(announcement.type)} visibility`}
                      />
                    </div>
                  </div>

                  <div className="border-t border-border px-4 py-4">
                    <label
                      htmlFor={`announcement-text-${announcement.id}`}
                      className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      Announcement text
                    </label>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
                      <Input
                        key={editing ? "editing" : "reading"}
                        id={`announcement-text-${announcement.id}`}
                        value={editing ? draft : announcement.text}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) =>
                          handleKeyDown(event, announcement)
                        }
                        readOnly={!editing}
                        maxLength={MAX_TEXT_LENGTH}
                        disabled={disabled}
                        autoFocus={editing}
                        className={
                          editing
                            ? "bg-background"
                            : "bg-muted/20 text-muted-foreground"
                        }
                      />
                      <div className="flex shrink-0 items-center gap-2">
                        {editing ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void saveText(announcement)}
                              disabled={
                                disabled ||
                                !draft.trim() ||
                                draft.trim() === announcement.text
                              }
                            >
                              {busy ? (
                                <Loader2 className="animate-spin" />
                              ) : (
                                <Check />
                              )}
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={cancelEditing}
                              disabled={disabled}
                            >
                              <X />
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditing(announcement)}
                            disabled={disabled}
                          >
                            <Pencil />
                            Edit
                          </Button>
                        )}
                      </div>
                    </div>
                    {editing && (
                      <p className="mt-2 text-right text-[11px] text-muted-foreground">
                        {draft.length}/{MAX_TEXT_LENGTH}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
