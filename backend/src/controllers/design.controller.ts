import { Request, Response } from "express";
import {
  DESIGN_TEMPLATES,
  getStoreDesign,
  saveStoreDesign,
  type DesignTemplate,
} from "../services/design.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

const MAX_EDITOR_STATE_BYTES = 2 * 1024 * 1024;

const noStore = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

export const getDesignController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getStoreDesign(store.id);
  return res.status(200).json(successResponse("Store design fetched.", data));
};

export const saveDesignController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const { template, preset, editorState } = req.body ?? {};

  if (
    typeof template !== "string" ||
    !DESIGN_TEMPLATES.includes(template as DesignTemplate)
  ) {
    return res
      .status(400)
      .json(errorResponse("Unknown template.", "INVALID_TEMPLATE", 400));
  }

  if (typeof preset !== "string" || !preset.trim() || preset.length > 80) {
    return res
      .status(400)
      .json(errorResponse("Unknown preset.", "INVALID_PRESET", 400));
  }

  if (
    typeof editorState !== "string" ||
    !editorState.trim() ||
    editorState.length > MAX_EDITOR_STATE_BYTES
  ) {
    return res
      .status(400)
      .json(errorResponse("Invalid editor state.", "INVALID_EDITOR_STATE", 400));
  }

  const data = await saveStoreDesign(store.id, {
    template,
    preset: preset.trim(),
    editorState,
  });

  return res.status(200).json(successResponse("Store design saved.", data));
};
