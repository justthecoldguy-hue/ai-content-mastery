
import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL =
  "https://dqccqikkitsjjhxywnqt.supabase.co";

// Paste your Supabase PUBLISHABLE key below.
// It starts with sb_publishable_
// Never use your service-role or secret key here.
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_CuRrx4ep7u2uErjF5RCOcA_DEpOzmjM";

export function supabaseBrowser() {
  if (
    !SUPABASE_URL ||
    !SUPABASE_PUBLISHABLE_KEY ||
    SUPABASE_PUBLISHABLE_KEY === "sb_publishable_CuRrx4ep7u2uErjF5RCOcA_DEpOzmjM"
  ) {
    throw new Error("Supabase browser configuration is missing.");
  }

  return createBrowserClient(
    https://dqccqikkitsjjhxywnqt.supabase.co,
    sb_publishable_CuRrx4ep7u2uErjF5RCOcA_DEpOzmjM
  );
}
