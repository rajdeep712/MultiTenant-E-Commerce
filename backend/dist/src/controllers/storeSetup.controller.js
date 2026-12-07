import { getStoreCategories, proceedToStoreSetup, generateLogos, setupStore, saveStoreCustomization, } from "../services/storeSetup.service.js";
import { processLogo } from "../utils/processLogo.js";
import { errorResponse } from "../utils/apiResponse.js";
import { STORE_CATEGORIES } from "../constants/storeCategories.js";
export const getCategoriesController = async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const result = await getStoreCategories();
    return res.status(result.statusCode).json(result);
};
export const proceedToStoreSetupController = async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const result = await proceedToStoreSetup(userId);
    return res.status(result.statusCode).json(result);
};
export const generateLogosController = async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const { storeName, storeDescription, categories } = req.body;
    if (!storeName) {
        return res
            .status(400)
            .json(errorResponse("Store name is required.", "MISSING_STORE_NAME", 400));
    }
    const result = await generateLogos(storeName, categories, storeDescription);
    return res.status(result.statusCode).json(result);
};
export const setupStoreController = async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const file = req.file;
    const { categories, logoBase64 } = req.body;
    let parsedCategories;
    try {
        parsedCategories = typeof categories === "string" ? JSON.parse(categories) : categories;
    }
    catch {
        return res
            .status(400)
            .json(errorResponse("Invalid categories format.", "INVALID_CATEGORIES", 400));
    }
    if (!Array.isArray(parsedCategories) || parsedCategories.length === 0) {
        return res
            .status(400)
            .json(errorResponse("At least one category is required.", "NO_CATEGORIES", 400));
    }
    if (parsedCategories.length > 5) {
        return res
            .status(400)
            .json(errorResponse("Maximum 5 categories allowed.", "TOO_MANY_CATEGORIES", 400));
    }
    if (!parsedCategories.every((category) => STORE_CATEGORIES.some((c) => c.slug === category))) {
        return res
            .status(400)
            .json(errorResponse("Invalid categories.", "INVALID_CATEGORIES", 400));
    }
    let logoBuffer = null;
    if (file) {
        logoBuffer = file.buffer;
    }
    else if (logoBase64) {
        const base64Data = logoBase64.replace(/^data:image\/\w+;base64,/, "");
        logoBuffer = Buffer.from(base64Data, "base64");
    }
    if (!logoBuffer) {
        return res
            .status(400)
            .json(errorResponse("Logo is required. Upload or generate one.", "NO_LOGO", 400));
    }
    let logoOut;
    try {
        logoOut = await processLogo(logoBuffer);
    }
    catch {
        return res
            .status(500)
            .json(errorResponse("Failed to process logo image.", "PROCESSING_FAILED", 500));
    }
    const result = await setupStore(userId, logoOut, parsedCategories);
    return res.status(result.statusCode).json(result);
};
export const saveCustomizationController = async (req, res) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const { template, preset, editorState } = req.body;
    if (!template || !preset || !editorState) {
        return res
            .status(400)
            .json(errorResponse("Template, preset, and editor state are required.", "MISSING_FIELDS", 400));
    }
    ///////////////////////////////////////////////////////////////=================================NEED TO ADD MORE TEMPLATES HERE=================================///////////////////////////////////////////////////////////////
    if (!["pulse", "aether"].includes(template)) {
        return res
            .status(400)
            .json(errorResponse("Invalid template.", "INVALID_TEMPLATE", 400));
    }
    const result = await saveStoreCustomization(userId, { template, preset, editorState });
    return res.status(result.statusCode).json(result);
};
