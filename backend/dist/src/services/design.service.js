import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
import { invalidateStore } from "./catalog-cache.service.js";
export const DESIGN_TEMPLATES = ["pulse", "aether"];
export const getStoreDesign = async (storeId) => {
    const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            template: true,
            preset: true,
            editorState: true,
        },
    });
    if (!store) {
        throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }
    return {
        store: {
            id: store.id,
            name: store.name,
            slug: store.slug,
            logo: store.logo,
            template: store.template ?? "pulse",
            preset: store.preset ?? "electronics",
            editorState: store.editorState,
            hasCustomization: Boolean(store.editorState),
        },
    };
};
export const saveStoreDesign = async (storeId, data) => {
    const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { id: true, slug: true },
    });
    if (!store) {
        throw new AppError("Store not found.", "STORE_NOT_FOUND", 404);
    }
    await prisma.store.update({
        where: { id: storeId },
        data: {
            template: data.template,
            preset: data.preset,
            editorState: data.editorState,
        },
    });
    await invalidateStore({ storeId: store.id, slug: store.slug });
    return {
        template: data.template,
        preset: data.preset,
    };
};
