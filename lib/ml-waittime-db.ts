import Dexie from "dexie";
import * as tf from "@tensorflow/tfjs";
import { createClient } from "@/lib/supabase/client";

interface Sample {
  id: string;
  features: number[];
  actual: number;
}

const db = new Dexie("distinct-ml-waittime");
db.version(1).stores({
  samples: "id",
});

const samplesTable = db.table<Sample>("samples");

// Weights are stored in IndexedDB via the tf.io indexeddb:// handler.
const MODEL_PATH = "indexeddb://distinct-ml-waittime-model";

export async function addSample(sample: { features: number[]; actual: number }) {
  await samplesTable.put({ id: crypto.randomUUID(), ...sample });
  // Also persist to shared Supabase store so other users/browsers can train on it.
  try {
    const supabase = createClient();
    await supabase.from("wait_time_logs").insert({
      features: sample.features,
      actual_minutes: sample.actual,
      predicted_minutes: null,
      error_minutes: null,
    });
  } catch {}
}

export async function getSamples(): Promise<Sample[]> {
  // Prefer shared server samples (helps all users) when available.
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("wait_time_logs")
      .select("id,features,actual_minutes")
      .not("features", "is", null)
      .not("actual_minutes", "is", null);
    if (data && data.length > 0) {
      return data
        .filter((r: any) => Array.isArray(r.features) && r.actual_minutes != null)
        .map((r: any) => ({ id: r.id, features: r.features as number[], actual: Number(r.actual_minutes) }));
    }
  } catch {}
  return samplesTable.toArray();
}

export async function saveModelFromSamples(): Promise<boolean> {
  const samples = await getSamples();
  if (samples.length < 50) return false;
  const { trainModel } = await import("@/lib/ml-waittime");
  const model = await trainModel(samples.map((s) => ({ features: s.features, actual: s.actual })));
  await model.save(MODEL_PATH);
  return true;
}

export async function loadModel(): Promise<any | null> {
  try {
    return await tf.loadLayersModel(MODEL_PATH);
  } catch {
    return null;
  }
}

// Auto-train when the dataset reaches 50 samples (prompt 14 training loop).
export async function autoTrainIfReady(): Promise<boolean> {
  const samples = await getSamples();
  if (samples.length < 50) return false;
  const existing = await loadModel();
  if (existing) return true;
  return saveModelFromSamples();
}
