-- Unit tests for hyprland/firefox-vertical-tab-swipe.lua

local registered_gesture = nil
local dispatched = {}
local current_window = nil

_G.hl = {
    gesture = function(spec)
        registered_gesture = spec
    end,
    get_active_window = function()
        return current_window
    end,
    dsp = {
        send_shortcut = function(args)
            return { type = "send_shortcut", mods = args.mods, key = args.key }
        end,
    },
    dispatch = function(cmd)
        table.insert(dispatched, cmd)
    end,
}

local function assert_eq(actual, expected, msg)
    if actual ~= expected then
        error(string.format("%s: expected %s, got %s", msg, tostring(expected), tostring(actual)), 2)
    end
end

local function reset_dispatched()
    dispatched = {}
end

local source = debug.getinfo(1, "S").source:sub(2)
local test_dir = source:match("^(.*)[/\\]") or "."
local script_path = test_dir .. "/../hyprland/firefox-vertical-tab-swipe.lua"
dofile(script_path)

-- 1. Gesture registration shape
assert(registered_gesture ~= nil, "hl.gesture should be called")
assert_eq(registered_gesture.fingers, 3, "fingers")
assert_eq(registered_gesture.direction, "vertical", "direction")
assert_eq(type(registered_gesture.action), "table", "action should be a table")
assert_eq(type(registered_gesture.action.start), "function", "action.start")
assert_eq(type(registered_gesture.action.update), "function", "action.update")
assert_eq(type(registered_gesture.action.finish), "function", "action.finish")

local action = registered_gesture.action

-- 2. Ignores non-Firefox windows and nil
reset_dispatched()
current_window = { class = "kitty", initial_class = "kitty" }
action.start({})
action.update({ delta = { y = 200 } })
action.finish({})
assert_eq(#dispatched, 0, "kitty should be ignored")

current_window = nil
action.start({})
action.update({ delta = { y = 200 } })
action.finish({})
assert_eq(#dispatched, 0, "nil window should be ignored")

-- 3. Continuous positive delta accumulation preserves remainder
reset_dispatched()
current_window = { class = "firefox", initial_class = "firefox" }
action.start({})
action.update({ delta = { y = 30 } })
assert_eq(#dispatched, 0, "below threshold should not fire")
action.update({ delta = { y = 25 } }) -- total 55 -> 1 step, remainder 10
assert_eq(#dispatched, 1, "55 should fire 1 step")
assert_eq(dispatched[1].mods, "ALT+SHIFT", "mods")
assert_eq(dispatched[1].key, "Page_Down", "key down")
action.update({ delta = { y = 80 } }) -- 10 + 80 = 90 -> 2 steps, remainder 0
assert_eq(#dispatched, 3, "90 should fire 2 more steps")
assert_eq(dispatched[2].key, "Page_Down", "key down 2")
assert_eq(dispatched[3].key, "Page_Down", "key down 3")

-- 4. Mid-gesture reversal fires Page_Up
action.update({ delta = { y = -95 } }) -- -95 -> 2 steps up, remainder -5
assert_eq(#dispatched, 5, "reversal should fire 2 steps up")
assert_eq(dispatched[4].key, "Page_Up", "key up 1")
assert_eq(dispatched[5].key, "Page_Up", "key up 2")
action.finish({})

-- 5. Finish resets accumulator state
reset_dispatched()
action.start({})
action.update({ delta = { y = 40 } }) -- would have exceeded 45 if -5 or 40 remained
assert_eq(#dispatched, 0, "accumulator must reset after finish")
action.finish({})

-- 6. Recognizes Firefox class variants
for _, cls in ipairs({ "firefox", "org.mozilla.firefox", "Firefox", "firefox-esr" }) do
    reset_dispatched()
    current_window = { class = cls, initial_class = cls }
    action.start({})
    action.update({ delta = { y = 50 } })
    action.finish({})
    assert_eq(#dispatched, 1, "class variant should match: " .. cls)
end

-- 7. Focus leaving Firefox mid-gesture stops dispatching
reset_dispatched()
current_window = { class = "firefox", initial_class = "firefox" }
action.start({})
action.update({ delta = { y = 50 } })
assert_eq(#dispatched, 1, "initial step on firefox")
current_window = { class = "kitty", initial_class = "kitty" }
action.update({ delta = { y = 100 } })
assert_eq(#dispatched, 1, "should stop when focus leaves firefox")
action.finish({})

print("All Hyprland gesture tests passed (7/7).")
