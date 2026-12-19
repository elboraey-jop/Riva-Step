export const EGYPT_PHONE_REGEX = /^01[0125]\d{8}$/;

export function normalizeEgyptPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("20") && digits.length === 12) {
    return digits.slice(1);
  }
  if (digits.startsWith("0020") && digits.length === 14) {
    return digits.slice(3);
  }
  return digits;
}

export function isValidEgyptPhone(raw: string): boolean {
  return EGYPT_PHONE_REGEX.test(normalizeEgyptPhone(raw));
}

export function formatSequentialOrderCode(seq: number): string {
  const safeSeq = Math.max(1, Math.floor(seq));
  const blockIndex = Math.floor((safeSeq - 1) / 999);
  const num = ((safeSeq - 1) % 999) + 1;
  const letter = String.fromCharCode(65 + (blockIndex % 26));
  const cyclePrefix =
    blockIndex >= 26 ? String(Math.floor(blockIndex / 26)) : "";
  return `RV-${cyclePrefix}${letter}${String(num).padStart(3, "0")}`;
}

export function parseSequentialOrderCode(code: string): number | null {
  const m = code.trim().toUpperCase().match(/^RV-(\d*)([A-Z])(\d{3})$/);
  if (!m) return null;
  const cycle = m[1] ? Number(m[1]) : 0;
  const letterIdx = m[2].charCodeAt(0) - 65;
  const num = Number(m[3]);
  if (num < 1 || num > 999) return null;
  return (cycle * 26 + letterIdx) * 999 + num;
}

export function getNextSequentialOrderCode(
  existingIds: Iterable<string>
): string {
  let maxSeq = 0;
  for (const id of existingIds) {
    const seq = parseSequentialOrderCode(id);
    if (seq && seq > maxSeq) maxSeq = seq;
  }
  return formatSequentialOrderCode(maxSeq + 1);
}

export function generateOrderCode(): string {
  return formatSequentialOrderCode(1);
}
