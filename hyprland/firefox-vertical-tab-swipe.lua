-- =============================================================================
-- Vertical Tab Swipe for Firefox (Hyprland 0.57+ Live Lua Gesture)
-- =============================================================================
-- Continuously glides through Firefox's vertical tabs when moving 3 fingers
-- up or down on the trackpad. Only fires when Firefox (or a listed browser) is
-- the active window.
--
-- Does NOT conflict with:
--   hl.gesture({ fingers = 3, direction = "horizontal", action = "workspace" })
-- =============================================================================

local CFG = {
    -- Vertical trackpad delta units required per tab step.
    -- Smaller = faster gliding through tabs; larger = slower, more deliberate.
    step_distance = 45,

    -- false: swipe fingers down -> Page_Down (tab below)
    --        swipe fingers up   -> Page_Up   (tab above)
    -- true:  natural / inverted direction
    invert = false,

    -- Safety cap on how many tab steps a single update event can dispatch.
    max_steps_per_update = 8,

    -- Shortcuts matching extension/manifest.json commands.
    shortcut_up = { mods = "ALT+SHIFT", key = "Page_Up" },
    shortcut_down = { mods = "ALT+SHIFT", key = "Page_Down" },

    -- Window classes (case-insensitive) that receive tab-switch shortcuts.
    target_classes = {
        ["firefox"] = true,
        ["firefox-esr"] = true,
        ["firefox-nightly"] = true,
        ["firefoxdeveloperedition"] = true,
        ["org.mozilla.firefox"] = true,
        ["zen"] = true,
        ["librewolf"] = true,
    },
}

local function matches_class(name)
    if type(name) ~= "string" or name == "" then
        return false
    end
    local lower = name:lower()
    if CFG.target_classes[lower] then
        return true
    end
    if lower:find("firefox", 1, true) then
        return true
    end
    return false
end

local function is_target_window(win)
    if not win then
        return false
    end
    return matches_class(win.class) or matches_class(win.initial_class)
end

local active = false
local accum = 0

hl.gesture({
    fingers = 3,
    direction = "vertical",
    action = {
        start = function(_ev)
            active = is_target_window(hl.get_active_window())
            accum = 0
        end,

        update = function(ev)
            if not active then
                return
            end
            if not is_target_window(hl.get_active_window()) then
                active = false
                accum = 0
                return
            end

            local dy = (ev and ev.delta and ev.delta.y) or 0
            if CFG.invert then
                dy = -dy
            end
            accum = accum + dy

            local fired = 0
            while accum >= CFG.step_distance and fired < CFG.max_steps_per_update do
                accum = accum - CFG.step_distance
                fired = fired + 1
                hl.dispatch(hl.dsp.send_shortcut(CFG.shortcut_down))
            end

            while accum <= -CFG.step_distance and fired < CFG.max_steps_per_update do
                accum = accum + CFG.step_distance
                fired = fired + 1
                hl.dispatch(hl.dsp.send_shortcut(CFG.shortcut_up))
            end
        end,

        finish = function(_ev)
            active = false
            accum = 0
        end,
    },
})
