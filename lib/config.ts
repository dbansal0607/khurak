export const OWNER_COOKIE = "khurak_editor";
export function appOrigin() {
  const origin = new URL(
    process.env.APP_ORIGIN ||
      process.env.RENDER_EXTERNAL_URL ||
      "http://localhost:3000",
  );
  if (
    !["https:", "http:"].includes(origin.protocol) ||
    origin.username ||
    origin.password
  )
    throw new Error("Invalid APP_ORIGIN");
  if (process.env.RENDER && origin.protocol !== "https:")
    throw new Error("Hosted origin requires HTTPS");
  return origin.origin;
}
