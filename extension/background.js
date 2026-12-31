"use strict";

const { DEFAULT_SETTINGS, normalizeSettings, computeTargetTab } = globalThis.VerticalTabSwitcher;

let cachedSettings = null;
let settingsPromise = null;
let pendingSteps = 0;
let draining = false;

async function ensureSettingsLoaded() {
  if (cachedSettings !== null) {
    return cachedSettings;
  }
  if (!settingsPromise) {
    settingsPromise = browser.storage.local
      .get("settings")
      .then((res) => {
        cachedSettings = normalizeSettings(res.settings);
        return cachedSettings;
      })
      .catch(() => {
        cachedSettings = { ...DEFAULT_SETTINGS };
        return cachedSettings;
      })
      .finally(() => {
        settingsPromise = null;
      });
  }
  return settingsPromise;
}

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.settings) {
    cachedSettings = normalizeSettings(changes.settings.newValue);
  }
});

async function getCollapsedGroupIds(windowId) {
  const collapsed = new Set();
  if (!browser.tabGroups || typeof browser.tabGroups.query !== "function") {
    return collapsed;
  }
  try {
    const groups = await browser.tabGroups.query({ windowId, collapsed: true });
    for (const group of groups) {
      collapsed.add(group.id);
    }
  } catch {
    // Graceful fallback if tabGroups query is unavailable or fails.
  }
  return collapsed;
}

async function drainSteps() {
  if (draining) {
    return;
  }
  draining = true;
  try {
    const settings = await ensureSettingsLoaded();
    if (!settings.enabled) {
      pendingSteps = 0;
      return;
    }

    while (pendingSteps !== 0) {
      const steps = pendingSteps;
      pendingSteps = 0;

      const tabs = await browser.tabs.query({ currentWindow: true });
      if (tabs.length === 0) {
        break;
      }

      const collapsedGroupIds = settings.skipCollapsedGroups
        ? await getCollapsedGroupIds(tabs[0].windowId)
        : new Set();

      const target = computeTargetTab(tabs, steps, settings, collapsedGroupIds);
      if (target) {
        await browser.tabs.update(target.id, { active: true });
      }
    }
  } catch (err) {
    console.error("[Vertical Tab Swipe] Failed to switch tab:", err);
  } finally {
    draining = false;
  }
}

function enqueueStep(delta) {
  if (!delta) {
    return;
  }
  pendingSteps += delta;
  if (!draining) {
    drainSteps();
  }
}

browser.commands.onCommand.addListener((command) => {
  if (command === "switch-tab-up") {
    enqueueStep(-1);
  } else if (command === "switch-tab-down") {
    enqueueStep(1);
  }
});

browser.runtime.onMessage.addListener((message) => {
  if (message && message.type === "step" && typeof message.delta === "number") {
    enqueueStep(message.delta);
  }
});
