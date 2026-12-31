(function (root) {
  "use strict";

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    wrapAround: true,
    invertDirection: false,
    skipCollapsedGroups: true,
    skipPinned: false,
  });

  function normalizeSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      enabled: typeof src.enabled === "boolean" ? src.enabled : DEFAULT_SETTINGS.enabled,
      wrapAround: typeof src.wrapAround === "boolean" ? src.wrapAround : DEFAULT_SETTINGS.wrapAround,
      invertDirection:
        typeof src.invertDirection === "boolean"
          ? src.invertDirection
          : DEFAULT_SETTINGS.invertDirection,
      skipCollapsedGroups:
        typeof src.skipCollapsedGroups === "boolean"
          ? src.skipCollapsedGroups
          : DEFAULT_SETTINGS.skipCollapsedGroups,
      skipPinned: typeof src.skipPinned === "boolean" ? src.skipPinned : DEFAULT_SETTINGS.skipPinned,
    };
  }

  function isEligible(tab, settings, collapsedGroupIds) {
    if (!tab) return false;
    if (tab.hidden === true) return false;
    if (settings.skipPinned && tab.pinned === true) return false;
    if (
      settings.skipCollapsedGroups &&
      collapsedGroupIds &&
      tab.groupId !== undefined &&
      tab.groupId !== -1 &&
      collapsedGroupIds.has(tab.groupId)
    ) {
      return false;
    }
    return true;
  }

  function computeTargetTab(tabs, deltaSteps, settings, collapsedGroupIds = new Set()) {
    if (!Array.isArray(tabs) || tabs.length === 0 || !deltaSteps) {
      return null;
    }

    const cfg = normalizeSettings(settings);
    const steps = cfg.invertDirection ? -deltaSteps : deltaSteps;
    if (steps === 0) {
      return null;
    }

    const sorted = tabs.slice().sort((a, b) => a.index - b.index);
    const activeTab = sorted.find((t) => t.active);
    if (!activeTab) {
      return null;
    }

    const eligible = sorted.filter((t) => isEligible(t, cfg, collapsedGroupIds));
    if (eligible.length === 0) {
      return null;
    }

    const len = eligible.length;
    const currentPos = eligible.findIndex((t) => t.id === activeTab.id);

    let nextPos;
    if (currentPos !== -1) {
      if (len <= 1) {
        return null;
      }
      if (cfg.wrapAround) {
        nextPos = (((currentPos + steps) % len) + len) % len;
      } else {
        nextPos = Math.max(0, Math.min(len - 1, currentPos + steps));
      }
    } else {
      // Active tab is excluded (e.g., pinned with skipPinned: true, or inside a collapsed group).
      // Start from the insertion position relative to activeTab.index so moving +1 lands on the
      // first eligible tab after it and -1 lands on the last eligible tab before it.
      let insertIdx = eligible.findIndex((t) => t.index > activeTab.index);
      if (insertIdx === -1) {
        insertIdx = len;
      }
      const rawPos = steps > 0 ? insertIdx - 1 + steps : insertIdx + steps;
      if (cfg.wrapAround) {
        nextPos = ((rawPos % len) + len) % len;
      } else {
        nextPos = Math.max(0, Math.min(len - 1, rawPos));
      }
    }

    const target = eligible[nextPos];
    if (!target || target.id === activeTab.id) {
      return null;
    }
    return target;
  }

  const api = {
    DEFAULT_SETTINGS,
    normalizeSettings,
    computeTargetTab,
  };

  root.VerticalTabSwitcher = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
