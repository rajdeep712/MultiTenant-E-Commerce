import prisma from "../db/prisma.js";
import { AppError } from "../utils/appError.js";
export async function getAddresses(userId) {
    return prisma.address.findMany({
        where: { userId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
}
export async function createAddress(userId, input) {
    return prisma.$transaction(async (tx) => {
        const addressCount = await tx.address.count({ where: { userId } });
        const shouldBeDefault = addressCount === 0 || input.isDefault === true;
        if (shouldBeDefault) {
            await tx.address.updateMany({
                where: { userId },
                data: { isDefault: false },
            });
        }
        return tx.address.create({
            data: {
                userId,
                name: input.name,
                phone: input.phone,
                alternatePhone: input.alternatePhone,
                line1: input.line1,
                area: input.area,
                city: input.city,
                state: input.state,
                pincode: input.pincode,
                country: input.country || "India",
                latitude: input.latitude,
                longitude: input.longitude,
                type: input.type,
                isDefault: shouldBeDefault,
            },
        });
    });
}
export async function updateAddress(userId, addressId, input) {
    const existingAddress = await prisma.address.findFirst({
        where: { id: addressId, userId },
    });
    if (!existingAddress) {
        throw new AppError("Address not found.", "ADDRESS_NOT_FOUND", 404);
    }
    return prisma.$transaction(async (tx) => {
        if (input.isDefault === true) {
            await tx.address.updateMany({
                where: { userId },
                data: { isDefault: false },
            });
        }
        const updatedAddress = await tx.address.update({
            where: { id: addressId },
            data: input,
        });
        if (existingAddress.isDefault && input.isDefault === false) {
            const fallbackAddress = await tx.address.findFirst({
                where: { userId, id: { not: addressId } },
                orderBy: { createdAt: "desc" },
            });
            if (fallbackAddress) {
                await tx.address.update({
                    where: { id: fallbackAddress.id },
                    data: { isDefault: true },
                });
            }
            else {
                await tx.address.update({
                    where: { id: addressId },
                    data: { isDefault: true },
                });
                updatedAddress.isDefault = true;
            }
        }
        return updatedAddress;
    });
}
export async function deleteAddress(userId, addressId) {
    const address = await prisma.address.findFirst({
        where: { id: addressId, userId },
    });
    if (!address) {
        throw new AppError("Address not found.", "ADDRESS_NOT_FOUND", 404);
    }
    await prisma.$transaction(async (tx) => {
        await tx.address.delete({ where: { id: addressId } });
        if (address.isDefault) {
            const fallbackAddress = await tx.address.findFirst({
                where: { userId },
                orderBy: { createdAt: "desc" },
            });
            if (fallbackAddress) {
                await tx.address.update({
                    where: { id: fallbackAddress.id },
                    data: { isDefault: true },
                });
            }
        }
    });
    return { id: addressId };
}
export async function setDefaultAddress(userId, addressId) {
    const address = await prisma.address.findFirst({
        where: { id: addressId, userId },
    });
    if (!address) {
        throw new AppError("Address not found.", "ADDRESS_NOT_FOUND", 404);
    }
    return prisma.$transaction(async (tx) => {
        await tx.address.updateMany({
            where: { userId },
            data: { isDefault: false },
        });
        return tx.address.update({
            where: { id: addressId },
            data: { isDefault: true },
        });
    });
}
