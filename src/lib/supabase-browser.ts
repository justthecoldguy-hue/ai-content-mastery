
import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL =
  "https://dqccqikkitsjjhxywnqt.supabase.co";

// Paste your Supabase PUBLISHABLE key below.
// It starts with sb_publishable_
// Never use your service-role or secret key here.
const SUPABASE_PUBLISHABLE_KEY = "PASTE_YOUR_PUBLISHABLE_KEY_HERE";

export function supabaseBrowser() {
  if (
    !SUPABASE_URL ||
    !SUPABASE_PUBLISHABLE_KEY ||
    SUPABASE_PUBLISHABLE_KEY === "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
  ) {
    throw new Error("Supabase browser configuration is missing.");
  }

  return createBrowserClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
}
