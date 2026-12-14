# Phaser built-in camera shake vs custom shakes in the community

## How does Phaser.Cameras.Scene2D.Effects.Shake work (Phaser 3.x and 4.x)?

### Takeaway
In both Phaser 3.90 and 4.3, `camera.shake()` picks a **new uniform random offset every frame** (`Math.random()`), sized as a fraction of camera width/height and multiplied by zoom. The strength stays **constant for the whole duration** and has no falloff, rotation, or noise. The code is effectively the same in v3.90 and v4.3.0.

### Cited findings
- Phaser 4.3.0 source, read from the project's `node_modules/phaser/src/cameras/2d/effects/Shake.js` (package.json `"version": "4.3.0"`). `update()` contains, word for word:
  ```js
  this._elapsed += delta;
  this.progress = Clamp(this._elapsed / this.duration, 0, 1);
  if (this._onUpdate) { this._onUpdate.call(this._onUpdateScope, this.camera, this.progress); }
  if (this._elapsed < this.duration) {
      var intensity = this.intensity; var width = this.camera.width; var height = this.camera.height; var zoom = this.camera.zoom;
      this._offsetX = (Math.random() * intensity.x * width * 2 - intensity.x * width) * zoom;
      this._offsetY = (Math.random() * intensity.y * height * 2 - intensity.y * height) * zoom;
      if (this.camera.roundPixels) { this._offsetX = Math.round(this._offsetX); this._offsetY = Math.round(this._offsetY); }
  } else { this.effectComplete(); }
  ```
  `preRender()` is `if (this.isRunning) { this.camera.matrix.translate(this._offsetX, this._offsetY); }` — [Phaser GitHub source tree](https://github.com/phaserjs/phaser/blob/master/src/cameras/2d/effects/Shake.js) (checked locally in node_modules 4.3.0).
- Phaser 3.90.0 `Shake.js` has the same `update()` offset lines (`Math.random() * intensity.x * width * 2 - intensity.x * width) * zoom`, the same roundPixels rounding) and the same `preRender` translate — [raw v3.90.0 Shake.js](https://raw.githubusercontent.com/phaserjs/phaser/v3.90.0/src/cameras/2d/effects/Shake.js)
- `start(duration = 100, intensity = 0.05, force = false, callback = null, context = scene)`. `intensity` can be a number or a Vector2 for separate x and y. Without `force`, a call made while a shake is running is ignored (`if (!force && this.isRunning) return this.camera;`). With `force`, the shake restarts and the old one is replaced, not added to. The SHAKE_START event fires — local 4.3.0 source (as above).
- The callback runs **every frame** with `(camera, progress)`, where progress is 0..1, not only at the end. On completion the offsets are zeroed and `SHAKE_COMPLETE` is emitted. `reset()` stops the shake without an event — local 4.3.0 source; the bundled skill doc agrees: "`callback` runs every frame of the effect, with `(camera, progress)`" — [phaser 4.2.1 skills/cameras/SKILL.md (unpkg mirror)](https://app.unpkg.com/phaser@4.2.1/files/skills/cameras/SKILL.md)
- Wiring (4.3.0): `Camera.shake()` → `this.shakeEffect.start(...)`. `Camera.update(time, delta)` calls `shakeEffect.update` only `if (this.visible)`. `CameraManager` listens to the scene `UPDATE` event, so the shake runs on scene time: it **freezes when the scene is paused** and resumes after. `Camera.preRender` calls `shakeEffect.preRender()` after the view matrix is built. `Camera.destroy/resetFX` call `shakeEffect.reset()` — local `node_modules/phaser/src/cameras/2d/Camera.js` lines ~454, 680, 956, 982; `CameraManager.js` line 202.
- Official docs: "This effect will shake the camera viewport by a random amount, bounded by the specified intensity, each frame." Only the camera viewport moves, not the game objects — [Phaser API docs: Effects.Shake](https://docs.phaser.io/api-documentation/class/cameras-scene2d-effects-shake); [newdocs 3.55.2](https://newdocs.phaser.io/docs/3.55.2/Phaser.Cameras.Scene2D.Effects.Shake)
- The effect classes are internal. `new Phaser.Cameras.Scene2D.Effects.Shake(cam).start()` does nothing; use `cam.shake()` (camera.shakeEffect). Quote: "is an internal class that you shouldn't instantiate yourself" (Telinc1, Nov 2020) — [Discourse: Camera shake not working](https://phaser.discourse.group/t/camera-shake-not-working/8027)
- Phaser 4 skill doc: "Shake intensity is a fraction. The default, 0.05, moves up to 5% of the camera's size. 0.01 is gentle." — local `node_modules/phaser/skills/cameras/SKILL.md` (4.3.0); also [unpkg 4.2.1 copy](https://app.unpkg.com/phaser@4.2.1/files/skills/cameras/SKILL.md)
- Phaser 4 tests include the case "should scale offsets by camera zoom" — [Shake.test.js (phaser@4.2.1, unpkg)](https://app.unpkg.com/phaser@4.2.1/files/tests/cameras/2d/effects/Shake.test.js)

### Inferences
- The default 0.05 is very strong. On our 720×1280 base, x can reach ±36 px and y ±64 px. Because y depends on height, a single number gives **stronger vertical shake** on portrait screens. Pass a Vector2 (or pixels / width) to match the axes.
- New random values each frame with no time link (white noise) produce the "static / buzzing" look. Amplitude does not decay and depends on frame rate: at 120 Hz the offset changes twice as often as at 60 Hz.
- Shake moves the whole camera, including any HUD drawn by that camera. To shake only the board, use a separate camera or move a container.

### Gaps
- Not checked line by line between the 3.x releases (3.5–3.80). Only 3.90 and 4.3.0 were compared.

## Known problems: zoom, resolution, roundPixels, jitter, pause, scene shutdown

### Takeaway
Zoom: the offset is multiplied by zoom and then applied inside the zoomed view matrix, so the visible shake grows roughly as **zoom²**. This follows from the 4.3.0 source and one outside PR reports the same. roundPixels rounds the offset to whole pixels, which gives a jumpy look. No dedicated open bug report was found on "shake looks jittery". The complaints are mostly about how it looks and about roundPixels/follow jitter.

### Cited findings
- 4.3.0 `Camera.preRender`: the view `matrix` is built with `matrix.applyITRS(originX, originY, this.rotation, zoomX, zoomY); matrix.translate(-sx - originX, -sy - originY);`, then `this.shakeEffect.preRender();` calls `matrix.translate(offset)`. `TransformMatrix.translate` post-multiplies (`matrix[4] = matrix[0] * x + matrix[2] * y + matrix[4]`), so the offset is scaled by zoom (and by rotation) a second time — local `node_modules/phaser/src/cameras/2d/Camera.js` ~640–680, `src/gameobjects/components/TransformMatrix.js` line 381.
- A third-party PR (search snippet only; the page returned 404 when fetched, so **unverified**) states that Phaser 4 `camera.shake` "multiplies its offset by the zoom, then applies it inside the camera matrix after the zoom, so it is scaled by zoom²". Its workaround moves the camera viewport each frame and supports a shake with no duration that runs until stopped — [justinreeve789/qbl PR #137 "Shake: visible at any zoom, and until stopped with no duration"](https://github.com/justinreeve789/qbl/pull/137)
- The Phaser 4.0.0 changelog / 4.0-rc.2 has the single line "Fix camera shake." with no details — local `node_modules/phaser/changelog/v4/4.0/CHANGELOG-v4.0.0.md` line 700, `changelog/v4/4.0-rc/CHANGELOG-v4.0-rc.2.md` line 18.
- Phaser 4.3.0 changelog only fixes the docs: "`SHAKE_START` docs typed `intensity` as a number, but the event is sent the intensity as it was passed to the shake, which can be a Vector2" — local `changelog/v4/4.3/CHANGELOG-v4.3.0.md` line 602.
- Phaser 3.12: "The Camera Shake Effect would shake the Camera using the wrong width values. Camera Shakes now respect the resolution." — local `changelog/v3/3.12/CHANGELOG-v3.12.md` line 217; [v3.12.0 beta2 release](https://github.com/phaserjs/phaser/releases/tag/v3.12.0-beta2)
- Phaser 3.9: "Camera.shake would not effect dynamic tilemap layers. Fix #3669". Phaser 3.5: effects rewritten into separate classes (`shakeEffect`), different x/y intensity added, effects can be combined (shake during fade) — local `changelog/v3/3.9/...`, `changelog/v3/3.5/CHANGELOG-v3.5.md` lines 8–18.
- Phaser 3.3: Camera.shake got an optional `callback` — local `changelog/v3/3.3/CHANGELOG-v3.3.md` line 27.
- Phaser 4 skill doc: "roundPixels: true only works correctly when zoom is an integer. Non-integer zoom with roundPixels causes jitter" — [phaser@4.2.1 skills/cameras/REFERENCE.md (unpkg)](https://app.unpkg.com/phaser@4.2.1/files/skills/cameras/references/REFERENCE.md)
- roundPixels / follow jitter is a common topic (not shake itself): [Issue #4464 Camera follow with roundPixels and game zoom](https://github.com/phaserjs/phaser/issues/4464), [Issue #3245 Camera Jitter](https://github.com/phaserjs/phaser/issues/3245), [Issue #6810 Camera shaking (jitter while following)](https://github.com/phaserjs/phaser/issues/6810), [Discourse: roundPixels causing jittering with startFollow](https://phaser.discourse.group/t/roundpixels-is-causing-jittering-with-cameras-main-startfollow/11880)
- Phaser 2 era: shake moves everything in view, and a request to exclude sprites was declined. photonstorm: shake "works by changing the projection offset at the start of rendering", and "It would need refactoring to provide this feature, which I don't want to do at this stage." (Jul–Sep 2016) — [Issue #2617 Camera.shake](https://github.com/photonstorm/phaser/issues/2617)
- Phaser 2: render textures got black outlines after a shake — [Issue #2841](https://github.com/phaserjs/phaser/issues/2841) (title from search only; not opened).

### Inferences
- Pause: by the code, the shake stops together with the scene (`scene.pause()` stops UPDATE). The offset stays frozen at its last random value until resume, so the paused screen can sit visibly shifted. Inferred from the code, not tested.
- Scene shutdown/restart: `resetFX`/`destroy` call `shakeEffect.reset()`, so the shake does not carry over. No bug reports found.
- HiDPI: in Phaser 3 and 4 the offset is in camera pixels and does not depend on devicePixelRatio. The 3.12 "resolution" fix belongs to the time when cameras had `resolution`.

### Gaps
- No GitHub issue was found in phaserjs/phaser that names "shake + zoom" directly. The zoom² claim rests on the source code and the unverified PR snippet.
- No forum threads found complaining that shake looks "jittery / static-like". This is a design judgment (see the GDC/trauma approach below) and was not found as a bug report.
- The "Fix camera shake" in 4.0-rc.2 is not explained, and the commit was not found.

## What does the community do: tutorials, examples, plugins, custom shakes?

### Takeaway
Most tutorials and official examples just call `cameras.main.shake(duration, intensity)`. Custom shakes appear in plugins: rex Shake Position (pixel strength, `decay` mode, a game-object shake), phaser3Juice (shake with tweens), and Phaser CE's ScreenShake plugin. No Phaser-specific article was found that teaches trauma+noise shake. That approach comes from the general gamedev talk by Squirrel Eiserloh (GDC) and is widely implemented in Godot/Bevy/Unity, but not commonly in Phaser.

### Cited findings
- The official v3.85 example (camera/shake) uses the built-in `shake` and the `camerashakestart` / `camerashakecomplete` events — [Phaser Examples v3.85 camera/shake](https://phaser.io/examples/v3.85.0/camera/view/shake)
- GameDev Academy's beginner tutorial does a 500 ms shake before restarting the scene, combined with a fade — [GameDev Academy Phaser 3 tutorial](https://gamedevacademy.org/phaser-3-tutorial/)
- **rex Shake Position** (phaser3/phaser4-rex-plugins), a behavior on any game object. Config: `mode: 0|'effect'|1|'behavior'`, `duration: 500`, `magnitude: 10` (pixels), `magnitudeMode: 0|'constant'|1|'decay'`, `axis: 'both'|'horizontal'|'vertical'`. In `effect` mode the offset is applied after the step and reverted before the next one — [rex notes: Shake position](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/shake-position/)
- rex source: `magnitude *= (1 - this.timer.t)` (linear decay); `var a = Math.random() * Math.PI * 2; var x = this.ox + (Math.cos(a) * magnitude);` — a random **direction** with fixed length each frame (also white noise, but with decay) — [ShakePosition.js](https://raw.githubusercontent.com/rexrainbow/phaser3-rex-notes/master/plugins/behaviors/shake/ShakePosition.js)
- rex also has a Perlin noise plugin for Phaser 3, shown in his CodePen — [codepen rexrainbow BXyvOo](https://codepen.io/rexrainbow/pen/BXyvOo) (from search; the shake link was not checked).
- **phaser3Juice** (RetroVX): `juice.shake(target, config, destroyOnComplete)`, `{x:1}` small, `{x:10}` heavy, `shakeY`, `repeat: -1` for endless shaking, and the shake is a tween (`juice.shakeTween`) — [GitHub RetroVX/phaser3Juice](https://github.com/RetroVX/phaser3Juice)
- Phaser CE (v2) had a separate ScreenShake plugin, and in Phaser 2 people wrote their own shake that also works on single sprites — [phaser-ce ScreenShake.js](https://samme.github.io/phaser-ce/out_plugins_ScreenShake_ScreenShake.js.html); [gist FeniXb3 "Simple Shake" for Phaser 2.0.2](https://gist.github.com/FeniXb3/411184d90690a4922e7d)
- Phaser Editor has camera scripts (shake etc.) as ready-made blocks — [phasereditor2d-scripts-camera](https://github.com/PhaserEditor2D/phasereditor2d-scripts-camera) (not opened).
- A shipped Phaser game ("Oilike", Dec 2025): a player said "I couldn't look at the game at all with the screen shake". The developer pointed to the "Camera Shake" option in settings and "reduced the camera shake by 90% when the player was hit" — [Discourse: Introducing the Oilike game](https://phaser.discourse.group/t/introducing-the-oilike-game/15505)
- The trauma approach outside Phaser: a 0–1 trauma value, strength = trauma² (or ³), smooth Perlin noise instead of new random values each frame, trauma decays over time (Eiserloh, GDC "Juicing Your Cameras With Math") — [Bevy example 2d screen shake](https://bevy.org/examples/camera/2d-screen-shake/), [KidsCanCode Godot recipe](https://kidscancode.org/godot_recipes/3.x/2d/screen_shake/), [three.js discourse](https://discourse.threejs.org/t/camera-shake-or-much-damage-such-wow/8963)
- A general decay write-up (not Phaser): shake fades through a decay function — [jonny.morrill.me camera shake](https://jonny.morrill.me/en/blog/gamedev-how-to-implement-a-camera-shake-effect/)

### Inferences
- In the Phaser community, a "custom shake" usually means (a) rex/juice plugins with pixel strength and decay, or (b) tweens on x/scroll of a container or camera. Full trauma+noise (smooth noise, rotation, trauma²) in Phaser is rare. It is borrowed from the general gamedev practice (GDC talk, Godot/Bevy/Unity), and writing it yourself is a normal and justified step.
- Common reasons to replace the built-in shake: strength depends on width/zoom and not on pixels; no decay; white noise each frame; no rotation; it shakes the whole camera, including the HUD; a new shake does not add to a running one (only `force` replaces it).
- The `callback(camera, progress)` hook can be used for decay (changing `shakeEffect.intensity` each frame), but it still leaves the white noise and the zoom scaling.

### Gaps
- No Phaser-specific blog post or repository was found that implements trauma+Perlin shake. Search queries ("phaser trauma shake", "phaser perlin shake") returned only other engines.
- No numbers found on how often shipped Phaser games use custom shake versus the built-in one.
- Did not check labs.phaser.io for Phaser 4 shake examples (the site was not opened).
