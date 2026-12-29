"use client";

import { useEffect } from "react";
import { startBackendWarmup } from "../lib/backendWarmup";

export default function BackendWarmup() {
  useEffect(() => {
    startBackendWarmup();
  }, []);

  return null;
}
