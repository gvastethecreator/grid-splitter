import type { ImageValidationResult } from "@/types";

export const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024;

const VALID_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const validateImageFile = (file: File): ImageValidationResult => {
  if (!VALID_IMAGE_TYPES.has(file.type)) {
    return {
      valid: false,
      reason: "Solo se permiten archivos JPG, PNG o WEBP.",
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE) {
    return {
      valid: false,
      reason: "La imagen supera el límite de 10 MB.",
    };
  }

  return { valid: true };
};

export const formatFileSize = (bytes: number): string => {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;

  return `${value.toFixed(exponent === 0 ? 0 : 2)} ${units[exponent]}`;
};
