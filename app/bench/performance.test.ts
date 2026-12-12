import { cpus, release, version, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import { test, expect } from "vitest";
import { modes } from "../src/catalog";
import { origin, black, type Mode, type RGB } from "../src/domain/data";
import { example } from "../src/scenarios";
import { Engine } from "../src/session/engine";
import type { Input, Spec } from "../src/simulation/contracts";

const amber: RGB = [255, 128, 0];
type Workload = "static" | "pixel" | "fill";
const cases: Workload[] = ["static", "pixel", "fill"];

function scenario(m: Mode, workload: Workload): Spec {
  const spec = example(m, "metrics", m.assembly === "desk" ? 60 : 30, false);
  const commands: Input[] = [];
  if (workload !== "static") {
    for (let k = 1; k < spec.fps * 10; k++) {
      const rgb = k % 2 === 1 ? black : amber;
      commands.push({
        tick: (BigInt(k) * m.clock) / BigInt(spec.fps),
        seq: BigInt(k - 1),
        command:
          workload === "fill"
            ? { kind: "SetSolid", rgb }
            : { kind: "SetPixel", at: origin, rgb },
      });
    }
  }
  const initialRecipe =
    workload === "pixel" ? spec.initialRecipe : { solid: amber, pixels: [] };
  return { ...spec, initialRecipe, commands };
}

function measure(m: Mode, workload: Workload, seconds: number) {
  const spec = scenario(m, workload);
  const engine = new Engine(spec);
  const scans = seconds * spec.fps * 2;
  const budgetMs = 1000 / (spec.fps * 2);
  const samples: number[] = [];
  let maxLagMs = 0,
    lagMs = 0,
    processingMs = 0;
  let peakWindow = 0,
    peakEvents = 0,
    peakBuffers = 0;
  let maxRss = 0,
    maxArrays = 0,
    maxHeap = 0;
  let wrongSample = false,
    wrongRetention = false;
  const fullBytes = 3 * m.width * m.height;
  const commands = (i: number) =>
    workload === "static"
      ? 0
      : Math.min(Math.floor(i / 2), spec.commands.length);
  const cumulative = (i: number) =>
    1 + Math.floor(i / 2) + (1 + i) + 3 * i * m.height + commands(i);
  const toMiB = (bytes: number) => +(bytes / 2 ** 20).toFixed(2);
  const start = performance.now();
  for (let i = 1; i <= scans; i++) {
    const tick = BigInt(i) * m.period;
    const t0 = performance.now();
    engine.advance(tick - 1n);
    const t1 = performance.now();
    const before = engine.stats;
    const t2 = performance.now();
    engine.advance(tick);
    const elapsed = t1 - t0 + performance.now() - t2;
    samples.push(elapsed);
    processingMs += elapsed;
    lagMs = Math.max(0, lagMs + elapsed - budgetMs);
    maxLagMs = Math.max(lagMs, maxLagMs);
    const after = engine.stats;
    peakWindow = Math.max(peakWindow, before.window, after.window);
    peakEvents = Math.max(peakEvents, before.retained, after.retained);
    peakBuffers = Math.max(peakBuffers, before.buffers, after.buffers);
    const expired = (n: number) => (n < 0 ? 0 : cumulative(n) + 3 * m.height);
    wrongRetention ||=
      before.retained !== expired(i - 1) - expired(i - 3) ||
      after.retained !== cumulative(i) - expired(i - 2) ||
      after.events !== cumulative(i) ||
      after.writes !== i * m.height ||
      after.buffers !== 1 + Number(i % 2 === 0);
    const priorFrame = Math.floor((i - 1) / 2);
    const c = workload === "static" || priorFrame % 2 === 0 ? 255 : 0;
    wrongSample ||=
      engine.panel.codes(origin.x, origin.y)[0] !== c ||
      engine.panel.codes(m.width - 1, m.height - 1)[0] !==
        (workload === "pixel" ? 0 : c);
    const memory = process.memoryUsage();
    maxRss = Math.max(maxRss, memory.rss);
    maxArrays = Math.max(maxArrays, memory.arrayBuffers);
    maxHeap = Math.max(maxHeap, memory.heapUsed);
  }
  const wallMs = performance.now() - start;
  const last = engine.stats;
  expect(wrongSample).toBe(false);
  expect(wrongRetention).toBe(false);
  expect(peakWindow).toBe(2);
  expect(peakBuffers).toBe(2);
  expect(last.frameBytes).toBe(fullBytes);
  expect(engine.tick).toBe(BigInt(seconds) * m.clock);
  expect(engine.scans).toHaveLength(scans + 1);
  expect(engine.frames).toHaveLength(seconds * spec.fps + 1);
  if (seconds === 10) {
    expect(last.writes).toBe(m.assembly === "desk" ? 1728000 : 288000);
    expect(last.events).toBe(
      (m.assembly === "desk" ? 5185802 : 864902) + spec.commands.length,
    );
  }
  samples.sort((a, b) => a - b);
  const quantile = (p: number) =>
    +samples[Math.ceil(p * samples.length) - 1]!.toFixed(3);
  return {
    device: m.assembly,
    workload,
    scans,
    fps: spec.fps,
    commands: commands(scans),
    events: last.events,
    writes: last.writes,
    peakWindow,
    peakEvents,
    peakBuffers,
    panelBytes: last.panelBytes,
    p50: quantile(0.5),
    p95: quantile(0.95),
    p100: quantile(1),
    overBudget: samples.filter((s) => s > budgetMs).length,
    maxLagMs: +maxLagMs.toFixed(2),
    endLagMs: +lagMs.toFixed(2),
    processingMs: +processingMs.toFixed(2),
    wallMs: +wallMs.toFixed(2),
    peakHeapMiB: toMiB(maxHeap),
    peakArraysMiB: toMiB(maxArrays),
    peakRssMiB: toMiB(maxRss),
  };
}

test("V12.5 / M00 · 10 seconds, no dropped rows, bounded detail and payloads", () => {
  console.log(
    JSON.stringify({
      os: version(),
      release: release(),
      cpu: cpus()[0]?.model,
      node: process.version,
      bytes: totalmem(),
    }),
  );
  for (const m of [modes.bench, modes.desk]) {
    for (const workload of cases) {
      measure(m, workload, 1);
      for (let run = 1; run <= 3; run++) {
        console.log(JSON.stringify({ run, ...measure(m, workload, 10) }));
      }
    }
  }
}, 600000);
