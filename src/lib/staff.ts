import "server-only";
import { timingSafeEqual } from "node:crypto";

/** STAFF_PIN (at least 6 characters) unlocks the gate scanner and the organiser dashboard. */
export const pinOk = (pin: unknown) => {
  const want = process.env.STAFF_PIN ?? "";
  const got = String(pin ?? "");
  return want.length >= 6 && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
};
