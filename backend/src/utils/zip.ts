import path from "path";
import AdmZip from "adm-zip";
import { AppError } from "./appError.js";

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export const ZIP_LIMITS = {
  maxEntries: 500,
  maxFileBytes: 5 * 1024 * 1024,
  maxTotalBytes: 120 * 1024 * 1024,
};

export interface ZipImageFiles {
  /** Lower-case file name (folders removed) -> image bytes. */
  files: Map<string, Buffer>;
  totalBytes: number;
}

const baseName = (name: string) => {
  const normalised = name.replace(/\\/g, "/");
  return path.basename(normalised).trim();
};

/**
 * Reads images from an in-memory ZIP. Folders are ignored, so the seller can
 * group images in folders. Path traversal is impossible because only the base
 * name is used and nothing is written to disk from the archive.
 */
export const readImageZip = (buffer: Buffer): ZipImageFiles => {
  let archive: AdmZip;

  try {
    archive = new AdmZip(buffer);
  } catch {
    throw new AppError(
      "The images file is not a valid ZIP archive.",
      "INVALID_ZIP",
      400,
    );
  }

  const entries = archive.getEntries().filter((entry) => !entry.isDirectory);

  if (entries.length === 0) {
    throw new AppError(
      "The ZIP archive has no files.",
      "EMPTY_ZIP",
      400,
    );
  }

  if (entries.length > ZIP_LIMITS.maxEntries) {
    throw new AppError(
      `The ZIP archive has more than ${ZIP_LIMITS.maxEntries} files.`,
      "ZIP_TOO_MANY_FILES",
      400,
    );
  }

  const files = new Map<string, Buffer>();
  let totalBytes = 0;

  for (const entry of entries) {
    const name = baseName(entry.entryName);

    // Skip macOS metadata and hidden files.
    if (!name || name.startsWith(".")) continue;

    const extension = path.extname(name).slice(1).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) continue;

    const declaredSize = Number(entry.header.size) || 0;
    if (declaredSize > ZIP_LIMITS.maxFileBytes) {
      throw new AppError(
        `${name} is larger than 5 MB.`,
        "ZIP_FILE_TOO_LARGE",
        400,
      );
    }

    totalBytes += declaredSize;
    if (totalBytes > ZIP_LIMITS.maxTotalBytes) {
      throw new AppError(
        "The ZIP archive expands to more than 120 MB.",
        "ZIP_TOO_LARGE",
        400,
      );
    }

    const data = entry.getData();

    // Re-check the real size, in case the header lied (zip bomb).
    if (data.length > ZIP_LIMITS.maxFileBytes) {
      throw new AppError(
        `${name} is larger than 5 MB.`,
        "ZIP_FILE_TOO_LARGE",
        400,
      );
    }

    files.set(name.toLowerCase(), data);
  }

  if (files.size === 0) {
    throw new AppError(
      "The ZIP archive has no JPEG, PNG or WEBP images.",
      "ZIP_NO_IMAGES",
      400,
    );
  }

  return { files, totalBytes };
};
