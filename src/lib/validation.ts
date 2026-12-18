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

export function generateOrderCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `RV-${code}`;
}
