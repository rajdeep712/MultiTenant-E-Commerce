import { Request, Response } from "express";

import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from "../services/address.service.js";
import { successResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

function requireUser(req: Request) {
  if (!req.user?.userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  return req.user.userId;
}

function getAddressId(req: Request) {
  const value = req.params.addressId;
  const addressId = Array.isArray(value) ? value[0] : value;

  if (!addressId) {
    throw new AppError("Address id is required.", "ADDRESS_ID_REQUIRED", 400);
  }

  return addressId;
}

export const getAddressesController = async (req: Request, res: Response) => {
  const addresses = await getAddresses(requireUser(req));
  return res.status(200).json(successResponse("Addresses fetched.", addresses));
};

export const createAddressController = async (req: Request, res: Response) => {
  const address = await createAddress(requireUser(req), req.body);
  return res
    .status(201)
    .json(successResponse("Address saved successfully.", address));
};

export const updateAddressController = async (req: Request, res: Response) => {
  const address = await updateAddress(
    requireUser(req),
    getAddressId(req),
    req.body,
  );

  return res
    .status(200)
    .json(successResponse("Address updated successfully.", address));
};

export const deleteAddressController = async (req: Request, res: Response) => {
  const result = await deleteAddress(requireUser(req), getAddressId(req));
  return res
    .status(200)
    .json(successResponse("Address deleted successfully.", result));
};

export const setDefaultAddressController = async (
  req: Request,
  res: Response,
) => {
  const address = await setDefaultAddress(requireUser(req), getAddressId(req));
  return res
    .status(200)
    .json(successResponse("Default address updated.", address));
};
