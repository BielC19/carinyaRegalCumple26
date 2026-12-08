import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

// Carrega .env.local si existeix
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Falten NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY a .env.local");
  process.exit(1);
}

const VAPID_PUBLIC_KEY =
  "BC8DHzwtc_W-1QSsA615mgHKKFBM5MO1nwhyUngyLmBw1nLURUWbRzIyEas96W0mxDUqFUUbw6avcsvynPaL7_Y";
const VAPID_PRIVATE_KEY =
  process.env.VAPID_PRIVATE_KEY || "mZRJ36oyOgrkFEJYiQfa8u3sO1a74NpxBSofA39lZpQ";

webpush.setVapidDetails(
  "mailto:biel@example.com",
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

const title = process.argv[2] || "Tens un Wordle pendent! 💛";
const body = process.argv[3] || "Entra a jugar al repte d'avui.";
const url = process.argv[4] || "https://bielc19.github.io/carinyaRegalCumple26/";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const { data, error } = await supabase
  .from("push_subscriptions")
  .select("id, subscription");

if (error) {
  console.error("Error llegint subscripcions de Supabase:", error.message);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.log("Encara no hi ha cap subscripció guardada.");
  process.exit(0);
}

const payload = JSON.stringify({ title, body, url });

for (const row of data) {
  try {
    await webpush.sendNotification(row.subscription, payload);
    console.log(`✅ Notificació enviada a subscripció ${row.id}`);
  } catch (err) {
    console.error(`❌ Error enviant a ${row.id}:`, err.statusCode || err.message);
    if (err.statusCode === 410 || err.statusCode === 404) {
      await supabase.from("push_subscriptions").delete().eq("id", row.id);
      console.log(`🗑️ Subscripció caducada eliminada (${row.id})`);
    }
  }
}
