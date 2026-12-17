import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { invalidateStore } from "./catalog-cache.service.js";
const DEFAULT_ANNOUNCEMENT_TEXT = {
    PulseAnnouncementBar: "Free shipping on orders over ₹499.",
    AetherAnnouncementBar: "Free Express Shipping on Orders Over ₹499",
};
const parseLayout = (editorState) => {
    if (!editorState)
        return null;
    try {
        const parsed = JSON.parse(editorState);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
};
const announcementType = (node) => {
    const type = node?.type?.resolvedName;
    return typeof type === "string" && type.endsWith("AnnouncementBar")
        ? type
        : null;
};
const serializeAnnouncement = (id, node, type) => {
    const text = node.props?.text;
    return {
        id,
        type,
        text: typeof text === "string"
            ? text
            : (DEFAULT_ANNOUNCEMENT_TEXT[type] ?? ""),
        visible: !node.hidden && node.props?.visible !== false,
    };
};
export const getStorefrontAnnouncements = async (storeId) => {
    const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: {
            template: true,
            editorState: true,
        },
    });
    if (!store) {
        throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }
    if (!store.editorState) {
        return {
            template: store.template ?? "pulse",
            announcements: [],
        };
    }
    const layout = parseLayout(store.editorState);
    if (!layout) {
        throw new AppError("Storefront design could not be read.", "INVALID_EDITOR_STATE", 400);
    }
    const announcements = Object.entries(layout).flatMap(([id, node]) => {
        const type = announcementType(node);
        return type ? [serializeAnnouncement(id, node, type)] : [];
    });
    return {
        template: store.template ?? "pulse",
        announcements,
    };
};
export const updateStorefrontAnnouncement = async (storeId, announcementId, input) => {
    const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: {
            slug: true,
            editorState: true,
        },
    });
    if (!store) {
        throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }
    if (!store.editorState) {
        throw new AppError("Storefront announcement not found.", "ANNOUNCEMENT_NOT_FOUND", 404);
    }
    const layout = parseLayout(store.editorState);
    if (!layout) {
        throw new AppError("Storefront design could not be read.", "INVALID_EDITOR_STATE", 400);
    }
    const node = layout[announcementId];
    const type = announcementType(node);
    if (!node || !type) {
        throw new AppError("Storefront announcement not found.", "ANNOUNCEMENT_NOT_FOUND", 404);
    }
    const before = serializeAnnouncement(announcementId, node, type);
    node.props = { ...(node.props ?? {}) };
    if (input.text !== undefined) {
        node.props.text = input.text;
    }
    if (input.visible !== undefined) {
        node.props.visible = input.visible;
        if (input.visible && node.hidden) {
            delete node.hidden;
        }
    }
    const updated = serializeAnnouncement(announcementId, node, type);
    if (before.text === updated.text && before.visible === updated.visible) {
        return updated;
    }
    await prisma.store.update({
        where: { id: storeId },
        data: { editorState: JSON.stringify(layout) },
    });
    await invalidateStore({ storeId, slug: store.slug });
    return updated;
};
