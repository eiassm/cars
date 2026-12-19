"use client";

import { useEffect } from "react";
import { captureAttribution } from "./storage";

/** Remembers ?ref= (who invited this visitor) and ?utm_* (which campaign) for the registration form. */
export function Attribution() {
  useEffect(() => { captureAttribution(window.location.search); }, []);
  return null;
}
