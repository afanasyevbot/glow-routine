"use client";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSignedUrl } from "@/lib/db/journal";

/**
 * LRU cache for signed URLs so we don't re-fetch on re-render. Capped to
 * keep memory bounded — a journal with thousands of photos would otherwise
 * accumulate URLs forever in this module-level Map.
 *
 * JS Map preserves insertion order, so re-inserting on access moves the
 * key to the most-recent position; we evict the oldest when over cap.
 */
const URL_CACHE_CAP = 250;
const urlCache = new Map<string, string>();

function cacheGet(key: string): string | undefined {
  const v = urlCache.get(key);
  if (v !== undefined) {
    urlCache.delete(key);
    urlCache.set(key, v);
  }
  return v;
}

function cacheSet(key: string, value: string) {
  if (urlCache.has(key)) urlCache.delete(key);
  urlCache.set(key, value);
  if (urlCache.size > URL_CACHE_CAP) {
    const oldest = urlCache.keys().next().value;
    if (oldest !== undefined) urlCache.delete(oldest);
  }
}

export function useSignedUrl(photoPath: string, shouldLoad: boolean) {
  const [url, setUrl] = useState<string | undefined>(() => cacheGet(photoPath));

  useEffect(() => {
    const cached = cacheGet(photoPath);
    setUrl(cached);
    if (!shouldLoad || cached || !photoPath) return;

    let cancelled = false;
    const supabase = createClient();
    getSignedUrl(supabase, photoPath).then((signedUrl) => {
      if (cancelled || !signedUrl) return;
      cacheSet(photoPath, signedUrl);
      setUrl(signedUrl);
    });
    return () => { cancelled = true; };
  }, [photoPath, shouldLoad]);

  return url;
}
