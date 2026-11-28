/** Convert an Indian mobile or explicit international number into E.164 for click-to-chat. */
export function normalizePhone(value: string): string | null {
  const input = value.trim().replace(/[\s().-]/g, "");
  if (!input) return null;
  const digits = input.startsWith("00") ? "+" + input.slice(2) : input;
  if (/^[6-9]\d{9}$/.test(digits)) return "+91" + digits;
  if (/^(?:\+?91)[6-9]\d{9}$/.test(digits))
    return "+" + digits.replace(/^\+/, "");
  if (digits.startsWith("+91")) return null;
  return /^\+[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Only offer sharing for a deployment hostname and an actual public card route. */
export function publicCardUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      /^[a-z0-9.-]+\.[a-z]{2,63}$/.test(host) &&
      !/(^|\.)(localhost|local|lan|internal|test|invalid|example|home|arpa)$/.test(
        host,
      ) &&
      /^\/c\/[A-Za-z0-9_-]{43}$/.test(url.pathname) &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function whatsappUrl(
  phone: string,
  link: string,
  message: string,
): string | null {
  if (!publicCardUrl(link)) return null;
  const number = phone.trim() ? normalizePhone(phone) : "";
  if (number === null) return null;
  return (
    "https://wa.me/" +
    number.replace(/^\+/, "") +
    "?text=" +
    encodeURIComponent(message + "\n" + link)
  );
}
