"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  DEFAULT_SETTINGS,
  normalizeSettings,
  computeTargetTab,
} = require("../extension/tab-switcher.js");

function makeTabs(specs) {
  return specs.map((spec, idx) => ({
    id: spec.id ?? idx + 1,
    index: spec.index ?? idx,
    active: Boolean(spec.active),
    hidden: Boolean(spec.hidden),
    pinned: Boolean(spec.pinned),
    groupId: spec.groupId ?? -1,
  }));
}

describe("VerticalTabSwitcher", () => {
  it("normalizes partial or invalid settings safely", () => {
    assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
    assert.deepEqual(normalizeSettings({ wrapAround: false, invertDirection: "yes" }), {
      ...DEFAULT_SETTINGS,
      wrapAround: false,
      invertDirection: DEFAULT_SETTINGS.invertDirection,
    });
  });

  it("returns null for empty tabs, single tab, zero delta, or missing active tab", () => {
    assert.equal(computeTargetTab([], 1, DEFAULT_SETTINGS), null);
    assert.equal(computeTargetTab(makeTabs([{ active: true }]), 1, DEFAULT_SETTINGS), null);
    assert.equal(
      computeTargetTab(makeTabs([{ active: true }, {}]), 0, DEFAULT_SETTINGS),
      null
    );
    assert.equal(computeTargetTab(makeTabs([{}, {}]), 1, DEFAULT_SETTINGS), null);
  });

  it("switches a single step up and down by tab index (even when unsorted)", () => {
    const tabs = makeTabs([
      { id: 30, index: 2 },
      { id: 10, index: 0 },
      { id: 20, index: 1, active: true },
    ]);

    assert.equal(computeTargetTab(tabs, 1, DEFAULT_SETTINGS).id, 30);
    assert.equal(computeTargetTab(tabs, -1, DEFAULT_SETTINGS).id, 10);
  });

  it("supports multi-step continuous drag", () => {
    const tabs = makeTabs([
      { id: 1 },
      { id: 2, active: true },
      { id: 3 },
      { id: 4 },
      { id: 5 },
    ]);

    assert.equal(computeTargetTab(tabs, 3, DEFAULT_SETTINGS).id, 5);
    assert.equal(computeTargetTab(tabs, -4, DEFAULT_SETTINGS).id, 3);
  });

  it("wraps around when wrapAround is true", () => {
    const tabs = makeTabs([{ id: 1, active: true }, { id: 2 }, { id: 3 }]);
    assert.equal(computeTargetTab(tabs, -1, { wrapAround: true }).id, 3);

    const tabsAtEnd = makeTabs([{ id: 1 }, { id: 2 }, { id: 3, active: true }]);
    assert.equal(computeTargetTab(tabsAtEnd, 1, { wrapAround: true }).id, 1);
  });

  it("clamps at edges and returns null when already at the boundary", () => {
    const tabsAtStart = makeTabs([{ id: 1, active: true }, { id: 2 }, { id: 3 }]);
    assert.equal(computeTargetTab(tabsAtStart, -1, { wrapAround: false }), null);
    assert.equal(computeTargetTab(tabsAtStart, 10, { wrapAround: false }).id, 3);

    const tabsAtEnd = makeTabs([{ id: 1 }, { id: 2 }, { id: 3, active: true }]);
    assert.equal(computeTargetTab(tabsAtEnd, 1, { wrapAround: false }), null);
    assert.equal(computeTargetTab(tabsAtEnd, -10, { wrapAround: false }).id, 1);
  });

  it("inverts direction when invertDirection is true", () => {
    const tabs = makeTabs([{ id: 1 }, { id: 2, active: true }, { id: 3 }]);
    assert.equal(computeTargetTab(tabs, 1, { invertDirection: true }).id, 1);
    assert.equal(computeTargetTab(tabs, -1, { invertDirection: true }).id, 3);
  });

  it("skips hidden tabs", () => {
    const tabs = makeTabs([
      { id: 1, active: true },
      { id: 2, hidden: true },
      { id: 3 },
    ]);
    assert.equal(computeTargetTab(tabs, 1, DEFAULT_SETTINGS).id, 3);
    assert.equal(computeTargetTab(tabs, -1, DEFAULT_SETTINGS).id, 3);
  });

  it("skips collapsed native tab groups when enabled", () => {
    const tabs = makeTabs([
      { id: 1, active: true },
      { id: 2, groupId: 10 },
      { id: 3, groupId: 10 },
      { id: 4, groupId: 20 },
      { id: 5 },
    ]);
    const collapsed = new Set([10]);

    assert.equal(
      computeTargetTab(tabs, 1, { skipCollapsedGroups: true }, collapsed).id,
      4
    );
    assert.equal(
      computeTargetTab(tabs, 1, { skipCollapsedGroups: false }, collapsed).id,
      2
    );
  });

  it("skips pinned tabs when enabled, including when active tab is pinned", () => {
    const tabsActiveUnpinned = makeTabs([
      { id: 1, pinned: true },
      { id: 2, active: true },
      { id: 3 },
    ]);
    assert.equal(
      computeTargetTab(tabsActiveUnpinned, -1, { skipPinned: true, wrapAround: true }).id,
      3
    );

    const tabsActivePinned = makeTabs([
      { id: 1, pinned: true, active: true },
      { id: 2, pinned: true },
      { id: 3 },
      { id: 4 },
    ]);
    assert.equal(
      computeTargetTab(tabsActivePinned, 1, { skipPinned: true, wrapAround: true }).id,
      3
    );
    assert.equal(
      computeTargetTab(tabsActivePinned, -1, { skipPinned: true, wrapAround: true }).id,
      4
    );
    assert.equal(
      computeTargetTab(tabsActivePinned, -1, { skipPinned: true, wrapAround: false }).id,
      3
    );
  });

  it("handles active tab inside a collapsed group without getting stuck", () => {
    const tabs = makeTabs([
      { id: 1 },
      { id: 2, groupId: 5, active: true },
      { id: 3, groupId: 5 },
      { id: 4 },
    ]);
    const collapsed = new Set([5]);
    assert.equal(
      computeTargetTab(tabs, 1, { skipCollapsedGroups: true, wrapAround: true }, collapsed).id,
      4
    );
    assert.equal(
      computeTargetTab(tabs, -1, { skipCollapsedGroups: true, wrapAround: true }, collapsed).id,
      1
    );
  });
});
