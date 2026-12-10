import * as tf from "@tensorflow/tfjs";

export interface OrderSample {
  features: number[];
  actual: number;
}

// 13 features: item_count, complexity_score, hour_sin, hour_cos, day_of_week[0..6] (7), concurrent_orders, item_avg_prep
export function computeFeatures(order: {
  created_at: string;
  items: Array<{ prep_time_estimate: number | null; modifiers: unknown }>;
  concurrent_orders?: number;
}): number[] {
  const n = order.items.length;
  const complexity = order.items.reduce((s, i) => s + ((i.modifiers as any)?.count ?? 0) * 0.5 + (i.prep_time_estimate ?? 5), 0);
  const prepAvg = order.items.length > 0
    ? order.items.reduce((s, i) => s + (i.prep_time_estimate ?? 5), 0) / order.items.length
    : 0;
  const d = new Date(order.created_at);
  const hour = d.getHours() + d.getMinutes() / 60;
  const dayOfWeek = d.getDay();
  const hourSin = Math.sin((2 * Math.PI * hour) / 24);
  const hourCos = Math.cos((2 * Math.PI * hour) / 24);
  const dow = [0, 0, 0, 0, 0, 0, 0];
  dow[dayOfWeek] = 1;
  return [n, complexity, hourSin, hourCos, ...dow, order.concurrent_orders ?? 0, prepAvg];
}

export function fallbackEstimate(order: { items: Array<{ prep_time_estimate: number | null }> }): number {
  return order.items.reduce((s, i) => s + (i.prep_time_estimate ?? 5), 0) + 2;
}

export function buildModel() {
  const model = tf.sequential();
  model.add(tf.layers.dense({ inputShape: [13], units: 16, activation: "relu" }));
  model.add(tf.layers.dense({ units: 8, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1 }));
  model.compile({ optimizer: tf.train.adam(0.001), loss: "meanSquaredError" });
  return model;
}

export function trainModel(samples: OrderSample[]): Promise<tf.Sequential> {
  return new Promise((resolve, reject) => {
    if (samples.length < 50) {
      reject(new Error("Need at least 50 samples to train"));
      return;
    }
    const model = buildModel();
    const xs = tf.tensor2d(samples.map((s) => s.features));
    const ys = tf.tensor2d(samples.map((s) => [s.actual]));
    model.fit(xs, ys, { epochs: 10, batchSize: 8, verbose: 0 }).then(() => resolve(model)).catch(reject);
  });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

export async function predict(features: number[]): Promise<number | null> {
  // Model is optional: returns null (caller uses fallback) when no model is
  // loaded, when loading/prediction exceeds 5s, or when model MAE > 10 min.
  return withTimeout((async () => {
    try {
      const { loadModel, getSamples } = await import("@/lib/ml-waittime-db");
      const model = await loadModel();
      if (!model) return null;
      const samples = await getSamples();
      if (samples.length > 0) {
        const xs = tf.tensor2d(samples.map((s) => s.features));
        const preds = (await (model as any).predict(xs)) as any;
        const rows = typeof preds.data === "function" ? preds.data() : preds;
        const errors = samples.map((s, i) => Math.abs(Number(rows[i]?.[0] ?? NaN) - s.actual));
        const mae = errors.reduce((a, b) => a + b, 0) / errors.length;
        if (mae > 10) return null; // model unusable per constraint
      }
      const out = (await (model as any).predict(tf.tensor2d([features]))) as any;
      const row = typeof out.data === "function" ? out.data()[0] : out;
      return Number(row[0]);
    } catch {
      return null;
    }
  })(), 5000) ?? null;
}
