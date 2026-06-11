import { type LucideIcon, Package } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({ icon: Icon = Package, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f7f0] mb-4">
        <Icon className="h-6 w-6 text-[#6d9d87]" />
      </div>
      <h3 className="text-sm font-semibold text-[#043b3b]">{title}</h3>
      {description && <p className="mt-1 text-xs text-[#6d9d87] max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
