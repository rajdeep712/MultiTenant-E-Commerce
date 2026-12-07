import prisma from "../db/prisma.js";
import { errorResponse } from "../utils/apiResponse.js";
export const dashboardGuard = async (req, res, next) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res
            .status(401)
            .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
    }
    const store = await prisma.store.findFirst({
        where: { ownerId: userId },
        select: { id: true, name: true, slug: true },
    });
    if (!store) {
        return res
            .status(403)
            .json(errorResponse("No store found. Complete seller onboarding first.", "STORE_NOT_FOUND", 403));
    }
    req.store = store;
    next();
};
