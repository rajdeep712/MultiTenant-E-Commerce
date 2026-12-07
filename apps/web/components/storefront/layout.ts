import type { CraftLayout, CraftNode } from "@/lib/storefront-types";

export function getLayoutNodes(layout: CraftLayout | null): CraftNode[] {
  if (!layout) return [];
  const root = layout.ROOT ?? layout.root;
  if (!root?.nodes?.length) return [];
  return root.nodes
    .map((id) => layout[id])
    .filter((node): node is CraftNode => Boolean(node));
}

export function getChildNodes(
  layout: CraftLayout | null,
  node: CraftNode,
): CraftNode[] {
  if (!layout || !node.nodes?.length) return [];
  return node.nodes
    .map((id) => layout[id])
    .filter((child): child is CraftNode => Boolean(child));
}

export function isVisible(node: CraftNode): boolean {
  if (node.hidden) return false;
  const visible = node.props?.visible;
  return visible === undefined ? true : visible !== false;
}

export function nodeName(node: CraftNode): string | null {
  return node.type?.resolvedName ?? null;
}

export function nodeProps(node: CraftNode): Record<string, any> {
  return (node.props ?? {}) as Record<string, any>;
}

export function craftNode(
  name: string,
  props: Record<string, unknown>,
): CraftNode {
  return { type: { resolvedName: name }, props, nodes: [] };
}

export function flattenNodes(
  layout: CraftLayout | null,
  nodes: CraftNode[] = getLayoutNodes(layout),
): CraftNode[] {
  const out: CraftNode[] = [];
  for (const node of nodes) {
    const name = nodeName(node);
    if (name === "Container" || node.isCanvas) {
      out.push(...flattenNodes(layout, getChildNodes(layout, node)));
    } else {
      out.push(node);
    }
  }
  return out;
}

export function chromePartOf(
  name: string | null,
): "top" | "bottom" | null {
  if (!name) return null;
  if (name.endsWith("Navbar") || name.endsWith("AnnouncementBar")) return "top";
  if (name.endsWith("Footer")) return "bottom";
  return null;
}
