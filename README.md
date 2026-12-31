# Vertical Tab Swipe (Firefox + Hyprland)

Switch smoothly through Firefox's built-in vertical tabs by moving **3 fingers up or down** on your trackpad.

Because Firefox WebExtensions cannot read raw multi-finger trackpad gestures directly, this setup pairs two small pieces:

1. **Firefox MV3 extension** (`extension/`): handles tab navigation (`Alt+Shift+PageUp` / `Alt+Shift+PageDown`), queues rapid continuous-drag steps cleanly, respects wrap-around / direction inversion / pinned tabs / collapsed native tab groups, and includes a quick-settings popup.
2. **Hyprland 0.57+ Live Lua gesture** (`hyprland/firefox-vertical-tab-swipe.lua`): translates continuous 3-finger vertical trackpad deltas into tab-switch shortcuts **only while Firefox is focused**, without interfering with your existing 3-finger horizontal workspace swipe.

---

## Quick Setup

### 1. Load the Extension in Firefox

**For immediate testing (temporary add-on):**
1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on…**.
3. Select `extension/manifest.json` in this repository.

**Permanent installation (Mozilla AMO unlisted signing):**

Release Firefox requires Mozilla-signed add-ons. This extension declares `"data_collection_permissions": { "required": ["none"] }` and `strict_min_version: "140.0"`, so it is ready to sign privately as an **unlisted** add-on (never published to the public store).

*Option A — Web upload (fastest, ~2 minutes):*
1. Go to https://addons.mozilla.org/developers/addon/submit/distribution and sign in with a Mozilla account.
2. Select **On your own** (private/unlisted).
3. Upload `dist/vertical-tab-swipe.xpi` (build it with `./scripts/package.sh`).
4. Wait for automated validation and signing (typically 1–5 minutes), then download the signed `.xpi`.
5. Drag and drop the signed `.xpi` onto a Firefox window (or run `firefox <path-to-signed.xpi>`) and confirm installation.

*Option B — CLI signing (handy for future edits):*
1. Generate API keys at https://addons.mozilla.org/developers/addon/api/key/.
2. Run:
   ```bash
   AMO_JWT_ISSUER="..." AMO_JWT_SECRET="..." ./scripts/sign.sh
   ```
3. Install the signed `.xpi` saved in `dist/signed/` (e.g. `firefox dist/signed/*.xpi` or drag it onto Firefox).

*(Note: Unsigned installation without AMO signing is also possible in Firefox Developer Edition / Nightly / ESR or Zen Browser by setting `xpinstall.signatures.required` to `false` in `about:config`.)*

### 2. Activate the Hyprland Gesture

Install the gesture script with:
```bash
./scripts/install-hyprland.sh
```
This copies it to `${XDG_CONFIG_HOME:-$HOME/.config}/hypr/firefox-vertical-tab-swipe.lua`. To install into a different directory (for example, an auto-loaded drop-in folder or dotfiles repo), pass it as an argument or set `HYPR_CONFIG_DIR`:
```bash
./scripts/install-hyprland.sh ~/.config/hypr/local
```

If your `hyprland.lua` does not already auto-load files from that directory, add:
```lua
require("firefox-vertical-tab-swipe")
```

Then reload Hyprland:
```bash
hyprctl reload
```

---

## Tuning & Customization

### Sensitivity & Natural Scroll (Hyprland)
Edit `CFG` at the top of `hyprland/firefox-vertical-tab-swipe.lua` (then re-run `./scripts/install-hyprland.sh` and `hyprctl reload`):
- `step_distance = 45`: trackpad delta units per tab step. Lower values (e.g. `30`) glide faster; higher values (e.g. `65`) make each step more deliberate.
- `invert = false`: set to `true` for natural scroll (swipe up moves down the tab list).
- `max_steps_per_update = 8`: safety limit per trackpad update event.
- `target_classes`: add or remove browser window classes if needed.

### Extension Settings (Popup)
Click the **Vertical Tab Swipe** toolbar icon to toggle:
- Enable / disable switching
- Wrap around at top/bottom
- Invert direction (natural scroll)
- Skip collapsed tab groups
- Skip pinned tabs
- Quick **Switch Up** / **Switch Down** buttons to test immediately

> **Note:** Only set `invert` in **either** the Hyprland Lua config **or** the extension popup, not both (setting both cancels out).

### Custom Shortcuts
Default shortcuts are `Alt+Shift+PageUp` (tab above) and `Alt+Shift+PageDown` (tab below).

To change them:
1. Open `about:addons` → gear icon → **Manage Extension Shortcuts**.
2. Set your new shortcuts for **Vertical Tab Swipe**.
3. Update `shortcut_up` / `shortcut_down` in `hyprland/firefox-vertical-tab-swipe.lua` to match, reinstall, and run `hyprctl reload`.

---

## Development & Tests

```bash
# Extension tab-switching unit tests
node --test tests/tab-switcher.test.cjs

# Hyprland Lua syntax check & gesture unit tests
luac -p hyprland/firefox-vertical-tab-swipe.lua
lua tests/hyprland-gesture.test.lua

# Rebuild dist/vertical-tab-swipe.xpi
./scripts/package.sh
```

---

## Uninstall

1. Remove the extension from `about:addons` (or restart Firefox if loaded as a temporary add-on).
2. Delete the Hyprland gesture script (and remove `require("firefox-vertical-tab-swipe")` from `hyprland.lua` if you added it), then reload:
   ```bash
   rm ~/.config/hypr/firefox-vertical-tab-swipe.lua   # or your custom install path
   hyprctl reload
   ```

---

## License

Released into the public domain under [The Unlicense](LICENSE).
