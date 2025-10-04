import crypto from "crypto";
export function etagOf(obj) {
  const s = JSON.stringify(obj);
  return crypto.createHash("sha1").update(s).digest("hex");
}
