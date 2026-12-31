"use client";

import { useSyncExternalStore } from "react";
import { getLanguage, LANGUAGES, onLanguage, type Language } from "@/lib/copy";
import type { Copy } from "@/lib/copy/en";

export const useLanguage = (): Language =>
  useSyncExternalStore(onLanguage, getLanguage, () => "en");

/** The words for a component. It draws again when the language changes. */
export const useCopy = (): Copy => LANGUAGES[useLanguage()];
