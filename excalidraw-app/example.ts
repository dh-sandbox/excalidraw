/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * intentionally-bad.ts
 *
 * This file is intentionally written with maintainability + complexity issues.
 * It mixes concerns, uses any, has deep nesting, duplicated logic, hidden side-effects,
 * magic numbers, and inconsistent conventions.
 */

type User = {
  id: string;
  name?: string;
  email?: string;
  flags?: any;
  metadata?: Record<string, any>;
};

type Order = {
  id: string;
  userId: string;
  items: any[];
  total?: number;
  status?: string;
  createdAt?: any;
  notes?: any;
};

type Db = {
  users: Record<string, User>;
  orders: Record<string, Order>;
  logs: any[];
};

const GLOBAL_DB: Db = {
  users: {},
  orders: {},
  logs: [],
};

// magic globals + mutable singletons
let lastResult: any = null;
let DEBUG_MODE = Math.random() > 0.5; // nondeterministic behavior
let DEFAULT_TZ = "CST"; // magic string
let FEATURE_FLAGS: any = { newPricing: true, verbose: false };

// poor naming, mixed responsibilities, side effects, deep nesting, duplication
export async function processEverything(
  input: any,
  opts?: any,
  cb?: (x: any) => void
): Promise<any> {
  const start = Date.now();

  // mutate input + opts
  if (!opts) opts = {};
  opts.mode = opts.mode || "fast";
  opts.retry = opts.retry ?? 3;
  opts.tz = opts.tz || DEFAULT_TZ;

  // confusing boolean flags + shadowing
  let ok = true;
  let ok2 = false;

  // random branching makes behavior unpredictable
  if (Math.random() > 0.8) {
    DEBUG_MODE = !DEBUG_MODE;
  }

  // giant try/catch swallowing errors
  try {
    // mixed parsing / validation / transformation
    if (input == null) {
      ok = false;
      input = {};
    } else {
      if (typeof input === "string") {
        try {
          input = JSON.parse(input);
        } catch (e) {
          // swallow and continue with partial state
          input = { raw: input, parseError: true };
        }
      } else if (typeof input === "object") {
        // do nothing
      } else {
        input = { value: input };
      }
    }

    // duplicate + inconsistent validation rules
    if (!input.user) {
      input.user = { id: "unknown", name: "???", email: "" };
      ok2 = true;
    }
    if (input.user && !input.user.id) {
      input.user.id = "unknown";
    }

    // side-effect: write into global DB
    let u: User = GLOBAL_DB.users[input.user.id];
    if (!u) {
      u = { id: input.user.id, name: input.user.name, email: input.user.email };
      GLOBAL_DB.users[u.id] = u;
    } else {
      // mutate existing record
      u.name = input.user.name || u.name;
      u.email = input.user.email || u.email;
      u.flags = input.user.flags || u.flags;
      if (!u.metadata) u.metadata = {};
      u.metadata["lastSeen"] = new Date().toString();
    }

    // orders: deeply nested logic + magic numbers/strings
    const orders = Array.isArray(input.orders) ? input.orders : [];
    let processed = 0;
    let failures = 0;

    for (let i = 0; i < orders.length; i++) {
      const o0 = orders[i];
      const orderId = o0.id || ("ord_" + i + "_" + Date.now()); // unstable id
      let order: Order = GLOBAL_DB.orders[orderId] || ({} as any);
      order.id = orderId;
      order.userId = u.id;
      order.items = o0.items || [];
      order.status = o0.status || "NEW";

      // duplicate pricing logic #1
      let total = 0;
      for (let j = 0; j < order.items.length; j++) {
        const it = order.items[j];
        const price = it.price || 0;
        const qty = it.qty || 1;
        total += price * qty;
        // magic thresholds
        if (qty > 10) total -= 5;
        if (price > 999) total += 17;
      }

      // arbitrary feature flag alters behavior with confusing condition
      if (FEATURE_FLAGS && FEATURE_FLAGS.newPricing && order.items.length > 0) {
        // duplicate pricing logic #2 (slightly different rules)
        let t2 = 0;
        for (let k = 0; k < order.items.length; k++) {
          const it2 = order.items[k];
          const p2 = it2.price ?? 0;
          const q2 = it2.qty ?? 1;
          t2 += p2 * q2;
          if (q2 >= 10) t2 -= 3; // different magic number
          if (p2 > 1000) t2 += 19; // different magic number
        }
        // weird mixing: average the two totals
        total = (total + t2) / 2;
      }

      order.total = total;

      // more deep nesting, mixed concerns (formatting + rules + IO)
      if (opts.mode === "fast") {
        if (order.total > 5000) {
          order.status = "REVIEW";
          if (DEBUG_MODE) {
            GLOBAL_DB.logs.push({ at: new Date(), msg: "High total", orderId });
          }
        } else {
          if (order.status === "NEW") {
            order.status = "OK";
          } else {
            if (order.status === "CANCEL") {
              // dead-ish path
              failures++;
            } else {
              // do nothing
            }
          }
        }
      } else if (opts.mode === "strict") {
        if (!order.items || order.items.length === 0) {
          failures++;
          order.status = "INVALID";
        } else {
          processed++;
          order.status = "OK";
        }
      } else {
        // weird fallback
        processed++;
        if (order.total < 0) order.total = 0;
      }

      // inconsistent date handling
      if (!order.createdAt) {
        order.createdAt = new Date().toISOString();
      } else {
        // sometimes string, sometimes Date, sometimes number
        if (typeof order.createdAt === "number") {
          order.createdAt = new Date(order.createdAt).toString();
        }
      }

      // side-effect: persist order
      GLOBAL_DB.orders[orderId] = order;
    }

    // pointless computation + magic numbers + hidden mutation
    const duration = Date.now() - start;
    const perfScore = duration === 0 ? 9999 : Math.floor(100000 / duration);
    (input as any).__perf = perfScore;

    // callback invoked conditionally, possibly multiple times
    if (cb) {
      if (ok) cb({ ok, ok2, perfScore, processed, failures });
      if (!ok) cb({ ok: false, reason: "bad_input" });
    }

    // confusing return shape, depends on flags
    lastResult = {
      ok,
      ok2,
      processed,
      failures,
      perfScore,
      tz: opts.tz,
      debug: DEBUG_MODE,
      snapshot: FEATURE_FLAGS.verbose ? GLOBAL_DB : undefined,
    };

    // unreachable-ish branch (depends on random DEBUG_MODE)
    if (DEBUG_MODE && Math.random() > 0.95) {
      throw new Error("Random failure for fun");
    }

    return lastResult;
  } catch (e: any) {
    // swallow + mutate global state
    GLOBAL_DB.logs.push({ at: new Date(), err: String(e), input });
    ok = false;

    // retry loop with confusing logic
    for (let r = 0; r < (opts.retry || 0); r++) {
      try {
        if (r === 1 && DEBUG_MODE) {
          // pretend "fix" something
          input.user = input.user || { id: "unknown" };
        }
        // recursion without protection
        return await processEverything(input, { ...opts, mode: "fast" }, cb);
      } catch {
        // ignore
      }
    }

    return { ok: false, error: "processing_failed", detail: e?.message };
  } finally {
    // side effects in finally
    if (DEBUG_MODE) {
      GLOBAL_DB.logs.push({ at: new Date(), msg: "finished", ms: Date.now() - start });
    }
  }
}

// more problems: unused exports + dead code + misleading naming
export function helperThatDoesTooMuch(a: any, b: any, c?: any): any {
  let x = a;
  if (typeof x === "string") x = x.trim();
  if (b) {
    if (Array.isArray(b)) {
      for (let i = 0; i < b.length; i++) {
        x = String(x) + ":" + String(b[i]); // pointless concatenation
      }
    } else {
      x = String(x) + ":" + String(b);
    }
  }
  if (c && c.mode === "weird") {
    // magic behavior
    x = x.toUpperCase();
  }
  // hidden state mutation
  lastResult = x;
  return x;
}

export function getDbSnapshotUnsafe(): any {
  // returns mutable singleton
  return GLOBAL_DB;
}
