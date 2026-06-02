const SHORT_HEX_PATTERN = /^#?([\da-fA-F]{3})$/;
const LONG_HEX_PATTERN = /^#?([\da-fA-F]{6})$/;

const expandShortHex = (hex: string): string =>
  hex
    .split("")
    .map((char) => `${char}${char}`)
    .join("");

export const normalizeHexColor = (value: string): string => {
  const shortMatch = value.match(SHORT_HEX_PATTERN);
  if (shortMatch) {
    const shortHex = shortMatch[1];
    return shortHex ? `#${expandShortHex(shortHex).toLowerCase()}` : "#000000";
  }

  const longMatch = value.match(LONG_HEX_PATTERN);
  if (longMatch) {
    const longHex = longMatch[1];
    return longHex ? `#${longHex.toLowerCase()}` : "#000000";
  }

  return "#000000";
};

export const rgbToHex = (r: number, g: number, b: number): string => {
  const toHex = (channel: number) =>
    Math.max(0, Math.min(255, Math.round(channel)))
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

export const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
  const normalized = normalizeHexColor(hex).replace("#", "");

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
};
