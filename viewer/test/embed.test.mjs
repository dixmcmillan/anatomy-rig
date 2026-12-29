import assert from "node:assert/strict";
import test from "node:test";

import { attachPostMessageBridge } from "../dist-lib/index.js";

function createMockEnv(windowOrigin = "https://coach.example.com") {
  const listeners = new Map();
  const posted = [];

  const mockParent = {
    postMessage(msg, targetOrigin) {
      posted.push({ target: "parent", msg, targetOrigin });
    },
  };

  const mockWindow = {
    location: { origin: windowOrigin },
    parent: mockParent,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    postMessage(msg, targetOrigin) {
      posted.push({ target: "self", msg, targetOrigin });
    },
  };

  const dispatchMessage = async ({ origin, data }) => {
    const fns = Array.from(listeners.get("message") ?? []);
    for (const fn of fns) {
      fn({ origin, data });
    }
    await new Promise((r) => setTimeout(r, 0));
  };

  const calls = [];
  const frameCallbacks = new Set();
  const mockViewer = {
    onFrame(cb) {
      frameCallbacks.add(cb);
      return () => frameCallbacks.delete(cb);
    },
    emitFrame(state) {
      for (const cb of frameCallbacks) cb(state);
    },
    play() {
      calls.push(["play"]);
    },
    pause() {
      calls.push(["pause"]);
    },
    setTheme(theme) {
      calls.push(["setTheme", theme]);
    },
  };

  return { mockWindow, mockParent, posted, dispatchMessage, calls, mockViewer };
}

function withMockWindow(mockWindow, fn) {
  const prevWindow = globalThis.window;
  globalThis.window = mockWindow;
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (prevWindow === undefined) delete globalThis.window;
      else globalThis.window = prevWindow;
    });
}

test("defaults to same-origin when allowedOrigins and targetOrigin are omitted", async () => {
  const env = createMockEnv("https://coach.example.com");
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer);

    await env.dispatchMessage({
      origin: "https://evil.attacker",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "1", command: "play" },
    });
    assert.equal(env.calls.length, 0);
    assert.equal(env.posted.length, 0);

    await env.dispatchMessage({
      origin: "null",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "2", command: "play" },
    });
    assert.equal(env.calls.length, 0);
    assert.equal(env.posted.length, 0);

    await env.dispatchMessage({
      origin: "https://coach.example.com",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "3", command: "play" },
    });
    assert.deepEqual(env.calls, [["play"]]);
    assert.equal(env.posted.length, 1);
    assert.equal(env.posted[0].targetOrigin, "https://coach.example.com");
    assert.equal(env.posted[0].msg.event, "ack");

    detach();
  });
});

test("enforces explicit allowedOrigins allowlist and supports setTheme", async () => {
  const env = createMockEnv("https://viewer.example.com");
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer, {
      allowedOrigins: ["https://app.coach.dev/"],
    });

    await env.dispatchMessage({
      origin: "https://viewer.example.com",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "1", command: "play" },
    });
    assert.equal(env.calls.length, 0);
    assert.equal(env.posted.length, 0);

    await env.dispatchMessage({
      origin: "https://app.coach.dev",
      data: {
        channel: "anatomy-rig-viewer",
        type: "command",
        id: "2",
        command: "setTheme",
        payload: { theme: "style-a2" },
      },
    });
    assert.deepEqual(env.calls, [["setTheme", "style-a2"]]);
    assert.equal(env.posted.length, 1);
    assert.equal(env.posted[0].targetOrigin, "https://app.coach.dev");

    detach();
  });
});

test("fails closed when allowedOrigins is empty array", async () => {
  const env = createMockEnv("https://coach.example.com");
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer, {
      allowedOrigins: [],
    });

    await env.dispatchMessage({
      origin: "https://coach.example.com",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "1", command: "play" },
    });
    assert.equal(env.calls.length, 0);
    assert.equal(env.posted.length, 0);

    detach();
  });
});

test("restricts incoming origin to concrete targetOrigin when allowedOrigins is omitted", async () => {
  const env = createMockEnv("https://viewer.example.com");
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer, {
      targetOrigin: "https://host.example.com",
    });

    await env.dispatchMessage({
      origin: "https://viewer.example.com",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "1", command: "pause" },
    });
    assert.equal(env.calls.length, 0);

    await env.dispatchMessage({
      origin: "https://host.example.com",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "2", command: "pause" },
    });
    assert.deepEqual(env.calls, [["pause"]]);
    assert.equal(env.posted[0].targetOrigin, "https://host.example.com");

    detach();
  });
});

test("supports explicit '*' opt-in and rejects invalid allowedOrigins entries", async () => {
  const env = createMockEnv("https://viewer.example.com");
  await withMockWindow(env.mockWindow, async () => {
    assert.throws(
      () => attachPostMessageBridge(env.mockViewer, { allowedOrigins: ["*"] }),
      /Invalid concrete origin/
    );
    assert.throws(
      () => attachPostMessageBridge(env.mockViewer, { allowedOrigins: ["https://ok.com/path"] }),
      /must not include path/
    );
    assert.throws(
      () => attachPostMessageBridge(env.mockViewer, { allowedOrigins: ["not-a-url"] }),
      /Malformed origin/
    );

    const detach = attachPostMessageBridge(env.mockViewer, {
      allowedOrigins: "*",
      frameThrottleMs: 0,
    });
    await env.dispatchMessage({
      origin: "https://any-origin.example.org",
      data: { channel: "anatomy-rig-viewer", type: "command", id: "1", command: "play" },
    });
    assert.deepEqual(env.calls, [["play"]]);
    assert.equal(env.posted[0].targetOrigin, "https://any-origin.example.org");

    env.mockViewer.emitFrame({
      time: 0.5,
      duration: 4.0,
      playing: true,
      phaseLabel: "Setup",
      cue: "Stand tall.",
      primaryMuscles: [],
      secondaryMuscles: [],
    });
    assert.equal(env.posted[1].msg.event, "frame");
    assert.equal(env.posted[1].targetOrigin, "*");
    detach();
  });
});

test("embeds can discover props, hide one or restore all", async () => {
  const env = createMockEnv();
  const items = [{ id: "band", label: "Thigh band", visible: true }];
  Object.assign(env.mockViewer, {
    getProps: () => items,
    setPropVisible: (id, visible) => env.calls.push([id, visible]),
    setPropsVisible: visible => env.calls.push(["all", visible]),
  });
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer);
    const send = (command, payload) => env.dispatchMessage({
      origin: env.mockWindow.location.origin,
      data: { channel: "anatomy-rig-viewer", type: "command", command, payload },
    });
    await send("getProps");
    assert.deepEqual(env.posted[0].msg.payload, items);
    await send("setPropVisible", { id: "band", visible: false });
    await send("setPropsVisible", { visible: true });
    assert.deepEqual(env.calls, [["band", false], ["all", true]]);
    detach();
  });
});

test("figure appearance stays separate from the theme and requires a style payload", async () => {
  const origin = "https://viewer.example.com";
  const env = createMockEnv(origin);
  const style = { finish: "training", kit: "ocean", tone: "umber" };
  env.mockViewer.setFigureAppearance = value => env.calls.push(value);
  await withMockWindow(env.mockWindow, async () => {
    const detach = attachPostMessageBridge(env.mockViewer);
    const data = { channel: "anatomy-rig-viewer", type: "command", command: "setFigureAppearance" };
    await env.dispatchMessage({ origin, data });
    assert.equal(env.posted.at(-1).msg.event, "error");
    await env.dispatchMessage({ origin, data: { ...data, payload: style } });
    assert.equal(env.posted.at(-1).msg.event, "ack");
    assert.deepEqual(env.calls, [style]);
    detach();
  });
});
