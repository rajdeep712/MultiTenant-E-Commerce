"use client";

import { Plus, Trash2 } from "lucide-react";

import {
  FOOTER_SOCIAL_OPTIONS,
  FOOTER_TARGET_OPTIONS,
  type FooterLink,
  type FooterSocialLink,
  type FooterSocialPlatform,
  type FooterLinkTarget,
} from "@/lib/footer-links";

const inputClass =
  "w-full h-8 px-2.5 text-xs bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-foreground/30";

export function FooterLinksEditor({
  title,
  links,
  onChange,
}: {
  title: string;
  links: FooterLink[];
  onChange: (links: FooterLink[]) => void;
}) {
  const update = (index: number, patch: Partial<FooterLink>) => {
    onChange(
      links.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...links,
              { label: "New link", target: "home" as FooterLinkTarget },
            ])
          }
          className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      <div className="space-y-2">
        {links.length === 0 && (
          <p className="text-[10px] text-muted-foreground/70">
            No links in this column.
          </p>
        )}
        {links.map((link, index) => (
          <div
            key={`${index}-${link.label}`}
            className="space-y-1.5 rounded-lg border border-border bg-background p-2"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={link.label}
                placeholder="Label"
                onChange={(event) => update(index, { label: event.target.value })}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => onChange(links.filter((_, i) => i !== index))}
                className="p-1.5 text-muted-foreground hover:text-destructive"
                aria-label="Remove link"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={link.target}
                onChange={(event) =>
                  update(index, {
                    target: event.target.value as FooterLinkTarget,
                  })
                }
                className={inputClass}
              >
                {FOOTER_TARGET_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {link.target === "custom" && (
                <input
                  type="text"
                  value={link.url ?? ""}
                  placeholder="https:// or mailto:"
                  onChange={(event) => update(index, { url: event.target.value })}
                  className={inputClass}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FooterSocialEditor({
  links,
  onChange,
}: {
  links: FooterSocialLink[];
  onChange: (links: FooterSocialLink[]) => void;
}) {
  const update = (index: number, patch: Partial<FooterSocialLink>) => {
    onChange(
      links.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Social Links
        </span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...links,
              { platform: "instagram" as FooterSocialPlatform, url: "#" },
            ])
          }
          className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      <div className="space-y-2">
        {links.length === 0 && (
          <p className="text-[10px] text-muted-foreground/70">
            No social links.
          </p>
        )}
        {links.map((link, index) => (
          <div key={`${index}-${link.platform}`} className="flex items-center gap-1.5">
            <select
              value={link.platform}
              onChange={(event) =>
                update(index, {
                  platform: event.target.value as FooterSocialPlatform,
                })
              }
              className={inputClass}
            >
              {FOOTER_SOCIAL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={link.url}
              placeholder="https:// or mailto:"
              onChange={(event) => update(index, { url: event.target.value })}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => onChange(links.filter((_, i) => i !== index))}
              className="p-1.5 text-muted-foreground hover:text-destructive"
              aria-label="Remove social link"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
