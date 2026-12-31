"use strict";

const { normalizeSettings } = globalThis.VerticalTabSwitcher;

const SETTING_KEYS = [
  "enabled",
  "wrapAround",
  "invertDirection",
  "skipCollapsedGroups",
  "skipPinned",
];

let currentSettings = normalizeSettings(null);

function applySettingsToUI(settings) {
  for (const key of SETTING_KEYS) {
    const el = document.getElementById(key);
    if (el) {
      el.checked = Boolean(settings[key]);
    }
  }
}

async function saveSettings(partial) {
  currentSettings = normalizeSettings({ ...currentSettings, ...partial });
  await browser.storage.local.set({ settings: currentSettings });
}

async function loadSettings() {
  const res = await browser.storage.local.get("settings");
  currentSettings = normalizeSettings(res.settings);
  applySettingsToUI(currentSettings);
}

async function loadShortcuts() {
  if (!browser.commands || typeof browser.commands.getAll !== "function") {
    return;
  }
  const commands = await browser.commands.getAll();
  for (const cmd of commands) {
    if (cmd.name === "switch-tab-up") {
      document.getElementById("shortcut-up").textContent = cmd.shortcut || "Unset";
    } else if (cmd.name === "switch-tab-down") {
      document.getElementById("shortcut-down").textContent = cmd.shortcut || "Unset";
    }
  }
}

function bindEvents() {
  for (const key of SETTING_KEYS) {
    const el = document.getElementById(key);
    if (el) {
      el.addEventListener("change", () => {
        saveSettings({ [key]: el.checked });
      });
    }
  }

  document.getElementById("test-up").addEventListener("click", () => {
    browser.runtime.sendMessage({ type: "step", delta: -1 });
  });

  document.getElementById("test-down").addEventListener("click", () => {
    browser.runtime.sendMessage({ type: "step", delta: 1 });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  loadSettings();
  loadShortcuts();
});
