# Screen shake across the industry: built-in vs custom, and the trauma model

## What did Eiserloh's GDC 2016 talk recommend, and how widely is it adopted?

### Takeaway
Eiserloh's "Juicing Your Cameras With Math" (GDC 2016) is the de facto reference for game screen shake. His recipe: a 0–1 "trauma" value that hits add to and that decays over time; shake = trauma² or trauma³; smoothed (Perlin) noise instead of per-frame random; translation plus rotation in 2D, rotation only in 3D, extra care in VR. Engine examples (Bevy), tutorials (KidsCanCode for Godot) and many community ports follow it, so trauma + noise is the common practice for hand-written shake. No formal standard exists.

### Cited Findings
- Talk: "Math for Game Programmers: Juicing Your Cameras With Math", Squirrel Eiserloh (SMU Guildhall), GDC 2016, Programming track. It is free on the GDC Vault / GDC YouTube channel — [GDC Vault](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing); [Game Developer](https://gamedeveloper.com/programming/video-sprucing-up-cameras-with-math). Game Developer says the talk covers "all the different types of camera shakes there are".
- Slides PDF: [media.gdcvault.com](https://media.gdcvault.com/gdc2016/Presentations/Eiserloh_Squirrel_JuicingYourCameras.pdf). I could not extract its text (the PDF is images). The points below come from slide fragments returned by search, so treat the wording as close but not verbatim:
  - "Camera shake = trauma² (or trauma³)". At trauma 0.30 / 0.60 / 0.90 the shake is about 3% / 22% / 73% (which matches the cube).
  - 2D: "Rotational feels okay, but kinda lame"; "Translational feels nice"; "Translational + Rotational = Awesome".
  - 3D: rotational only. VR: "Tread carefully in VR!"
  - "Smoothed noise feels better", "automagically works with pause and slow-motion", "has adjustable frequency", and repeats reproducibly.
- Bevy's official example "2D screen shake" names the talk as its source: "Camera shake is dependent on a 'trauma' value between 0.0 and 1.0. The more trauma, the stronger the shake. Trauma automatically decays over time"; decay 0.5/s ("a full trauma of 1.0 will decay to 0.0 in 2 seconds"); exponent 2.0 ("Camera shakes don't feel punchy when they go up linearly"); "All displacements are governed by a noise function, guaranteeing that the shake is smooth and continuous" (1D Perlin); max roll 10°, max offset 20 px ("low enough displacement to not be distracting") — [Bevy source](https://docs.rs/bevy/0.17.3/src/2d_screen_shake/2d_screen_shake.rs.html), [bevy.org example](https://bevy.org/examples/camera/2d-screen-shake/)
- KidsCanCode Godot 4 recipe "Screen Shake":
  - It is hand-written on `Camera2D` and says it emulates "the technique outlined in the following GDC talk" (the talk is embedded).
  - `trauma` runs 0..1; `add_trauma()` caps it at 1; it decays by `decay*delta` each frame.
  - `trauma_power` is 2 or 3, and drives `max_offset` (x, y) and `max_roll` (rotation).
  - Its first version uses `rand_range(-1,1)` (which looks erratic); the improved one uses OpenSimplex noise.
  - [KidsCanCode 4.x](https://kidscancode.org/godot_recipes/4.x/2d/screen_shake/index.html); [3.x](https://kidscancode.org/godot_recipes/3.x/2d/screen_shake/)
- Other ports:
  - A Unity MonoBehaviour credits the talk for "'trauma' as a 0-1 float, plus the usage of Perlin noise" — [baratgabor/Unity3D-PerlinCameraShake](https://github.com/baratgabor/Unity3D-PerlinCameraShake)
  - Godot asset "Simple Camera Shake" uses "shake = stress ^ 2" — [Godot Asset Library](https://godotengine.org/asset-library/asset/735)
  - A three.js forum post built a shake after watching "a GDC talk about camera shake" — [three.js discourse](https://discourse.threejs.org/t/camera-shake-or-much-damage-such-wow/8963)
  - Korean-language tutorials attribute "shake = trauma squared" to Eiserloh — [wikidocs 461602](https://wikidocs.net/461602), [wikidocs 461506](https://wikidocs.net/461506)
  - A Godot forum write-up on "trauma shake" that stacks with hit-stop — [Godot forum](https://forum.godotengine.org/t/game-feel-effects-that-stack-without-fighting-your-code-trauma-shake-real-time-hit-stop-and-apply-the-difference/146379)
- Earlier "juice" talks that made screen shake a standard tool:
  - "Juice It or Lose It", Martin Jonasson and Petri Purho, GDC Europe 2012 — [GDC Vault](https://gdcvault.com/play/1016487/contactUs)
  - Jan Willem Nijman (Vlambeer), "The Art of Screenshake": about 30 small tweaks to a dull shooter, including camera kick and screenshake — [Game Developer](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games), [infovore summary](https://infovore.org/?p=5275)
  - The infovore summary describes the camera kick as "kicking the camera back 6 pixels from where you are aiming" and "add 4 to the screenshake", with the shake fading quickly.
  - Sources disagree on where Nijman gave the talk: INDIGO Classes 2013 per some sources, Control Conference Amsterdam per the infovore write-up. One site calls it a "GDC talk"; that looks wrong.
  - An academic paper calls these two talks plus Swink's "Game Feel" the primary sources on juiciness — [core.ac.uk](https://core.ac.uk/download/362610511.pdf); see also [Wikipedia: Game feel](https://Www.wikipedia.org/wiki/Game_feel)
- Tuning folklore from a secondary guide: about 20 Hz noise suits most hits; too high reads as jitter, too low as slow rocking — [gamejuice guide](https://gamejuice.pages.dev/articles/screen-shake-guide) (low authority)

### Inferences
- Trauma + exponent + smoothed noise + decay is the most common recipe for hand-written 2D shake since 2016, and the official engine example (Bevy) and the best-known Godot recipe use it as-is. Choosing it is mainstream, not exotic.
- "Juice" culture (2012–2013) made shake expected; Eiserloh (2016) made it principled. Nijman's version is additive "shake amount" with fast decay, which is the same idea without the squared response.

### Gaps
- I could not get the verbatim slide text or a transcript (the PDF is images; the JCCC conference-notes blog returned 403). Whether decay is linear, and the exact noise parameters, are not confirmed from the primary source; Bevy and KidsCanCode both use linear decay.
- No source found linking Game Maker's Toolkit videos to the trauma model specifically.

## How do major engines provide shake: built-in or custom?

### Takeaway
Engines split three ways:
- **Rich built-in noise shake:** Unity (Cinemachine Impulse / Perlin noise profiles).
- **Simple built-in shake:** Phaser (random offset each frame), Construct 3 (ScrollTo Shake), GameMaker (Screen Shake filter).
- **Nothing in the core:** Godot, Defold, PixiJS, Bevy (an example only). Here custom code or a library is the norm.

Even where a built-in exists, communities routinely write their own shake. A custom shake on top of an engine is ordinary practice.

### Cited Findings
- **Unity / Cinemachine:**
  - Impulse "generates and manages camera shake in response to game events". Impulse Sources emit a signal ("a direction, and a curve specifying the strength of the signal as a function of time"); Impulse Listener extensions let cameras "hear" it — [Cinemachine 3.1 Impulse](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineImpulse.html)
  - Basic Multi Channel Perlin "simulates camera shake via Perlin noise movement". It has Amplitude/Frequency Gain and noise profiles with layered frequency/amplitude per axis; without Perlin it is a sine wave — [BasicMultiChannelPerlin](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineBasicMultiChannelPerlin.html), [Noise profiles](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineNoiseProfiles.html)
  - Unity docs say the most convincing shakes use rotation noise ("handheld camera operators tend to shake more rotationally"), mixing low, medium and high frequencies. This matches Eiserloh's 3D advice — [Noise profiles](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineNoiseProfiles.html)
  - Unity devs still publish custom Perlin shakes, e.g. [IronWarrior/UnityCameraShake](https://github.com/IronWarrior/UnityCameraShake), [baratgabor](https://github.com/baratgabor/Unity3D-PerlinCameraShake), [gamedev.tv thread](https://community.gamedev.tv/t/enhanced-camera-shake-with-perlin-noise/204230)
- **Godot 4:**
  - There is no shake in core; the documented practice is a custom `Camera2D.offset` with noise — [KidsCanCode](https://kidscancode.org/godot_recipes/4.x/2d/screen_shake/index.html)
  - Forum users note no built-in function and share Camera2D extensions — [Godot forum](https://forum.godotengine.org/t/camera2d-screen-shake-extension/33136), [additive shake](https://forum.godotengine.org/t/additive-2d-camera-shake-for-overlapping-shakes-in-rapid-succession/108424)
  - Known pitfall: the offset obeys camera limits near map edges — [Godot forum](https://forum.godotengine.org/t/screen-shake-across-camera-limits/23967)
  - Asset Library has several shake addons — [asset 735](https://godotengine.org/asset-library/asset/735), [asset 367](https://godotengine.org/asset-library/asset/367)
- **Defold:**
  - No core shake. The manual points to library camera solutions with "screen shake"; the common one is britzl's defold-orthographic (`shake` with intensity as a fraction of screen, default 0.05) — [Defold camera manual](https://github.com/defold/doc/blob/74472f3370dc5de4503bc02d9cf8aead66b2c76c/docs/en/manuals/camera.md), [defold-orthographic](https://www.github.com/britzl/defold-orthographic)
  - Hand-written versions on the forum — [Defold forum](https://forum.defold.com/t/making-screen-shake/1076)
- **Phaser (our engine):**
  - `camera.shake(duration, intensity)` "will shake the camera viewport by a random amount, bounded by the specified intensity, each frame". Defaults are 100 ms and 0.05 (3.80 docs) — [Phaser docs](https://docs.phaser.io/api-documentation/class/cameras-scene2d-effects-shake), [3.80](https://newdocs.phaser.io/docs/3.80.0/Phaser.Cameras.Scene2D.Effects.Shake)
  - This is uniform random per frame: no noise, no rotation, no trauma accumulation.
- **Construct 3:**
  - The Scroll To behavior "also provides a Shake action". The page describes a Constant magnitude mode (it holds strength, then stops abruptly); the default reduces over time — [Construct manual](https://construct.net/en/animation-software/manual/behavior-reference/scroll-to). The page returned 403 to my fetch, so this is from search snippets.
  - Forum users frequently build custom event-based shakes (because of ScrollTo conflicts, layout bounds, and no scripting API for Shake) — [forum 186447](https://www.construct.net/en/forum/construct-3/how-do-i-8/workaround-screen-shake-186447), [forum 171275](https://www.construct.net/en/forum/construct-3/how-do-i-8/custom-screen-shake-171275); a third-party addon is [armandoalonso/shake](https://github.com/armandoalonso/shake)
- **GameMaker:**
  - The Filters/Effects system includes a "Screen Shake" effect with Magnitude, Shake Speed and an optional texture for the movement, controllable via `fx_set_parameters` / `layer_set_fx` — [YoYo blog](https://yoyogames.com/en/blog/filters-effects-tech)
  - GameMaker's own tutorial still teaches hand-written GML shake — [GameMaker "Juicy screenshake" tutorial](https://gamemaker.io/de/tutorials/coffee-break-tutorials-juicy-screenshake-gml)
  - The marketplace sells shake scripts — [YoYo marketplace](https://assetstag.yoyogames.com/assets/374/screen-shake-scripts), [itch asset](https://nocturne-assets.itch.io/ultimate-screen-shake)
- **PixiJS:**
  - There is no camera; pixi-viewport's plugins (Animate, Bounce, Clamp, ClampZoom…) include no shake — [pixi-viewport](https://WWW.GITHUB.COM/davidfig/pixi-viewport)
  - The third-party `pixi-game-camera` has a Shake effect (intensity 1–10, duration in ms) — [npm](https://npmjs.org/package/pixi-game-camera)
- **GDevelop:** shake ships as an extension ("Camera shake", plus a 3D variant) — [GDevelop wiki](https://wiki.gdevelop.io/gdevelop5/extensions/camera-shake/)
- **Bevy:** no built-in shake; the official example shows a trauma-based one — [bevy.org](https://bevy.org/examples/camera/2d-screen-shake/)

### Inferences
- Phaser's built-in shake is the "naive" kind that Eiserloh's talk argues against: random each frame, linear, translation only, and repeated calls restart rather than add up. A custom trauma shake is the usual upgrade, just as Godot/Unity users write Perlin shakes despite or alongside built-ins.
- Unity's Cinemachine is the main case where the engine's built-in shake already includes the trauma ideas (noise, layered frequencies, rotation-first, impulse curves).

### Gaps
- I found no sources for LÖVE (hump.camera / STALKER-X) or Cocos Creator. From memory, Cocos has no dedicated camera shake API (people use tween/position), and STALKER-X (LÖVE) has shake — not verified this session.
- I did not confirm the exact GameMaker manual constant (e.g. `_filter_screenshake`) or whether Phaser 4.x changed the shake defaults or algorithm.

## Real accounts of shipped games and devs writing their own shake

### Takeaway
Public material is mostly talks, tutorials and devlogs, not formal postmortems. The best-documented "custom shake" account by a shipped studio is Vlambeer's Nijman talk. Many itch.io devlogs show custom shakes being written.

### Cited Findings
- Vlambeer (Nuclear Throne, Ridiculous Fishing…) presents hand-tuned screenshake and camera kick as core game feel — [Game Developer](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games), [infovore](https://infovore.org/?p=5275)
- Kenney lists these talks among "must-see videos for indie developers" — [kenney.nl](https://kenney.nl/learn/must-see-videos-for-indie-developers)
- An itch.io devlog adds custom cinematic screen shake — [itch.io devlog](https://itch.io/devlog/1119133/coding-dev-log-robson-adding-cinematic-impact-with-screen-shake.amp)
- Halo Infinite ships a 0–100% screen-shake slider, which implies a scalable in-house shake system — [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)

### Inferences
- In AAA, shake is in-house camera tech; in indie, it is hand-rolled or a small library. "Engine default only" is rarely presented as best practice.

### Gaps
- I found no formal postmortem (e.g. a Game Developer postmortem) describing a specific game's shake algorithm; the searches returned only tutorials and devlogs.

## Downsides of random-per-frame shake, and accessibility

### Takeaway
Pure random-per-frame shake jumps erratically, depends on frame rate, and breaks under pause and slow motion. Smoothed noise fixes these. Accessibility guidance (Xbox XAG 117) says to avoid camera shake or let players turn it off or scale it. A 0–100% slider (Halo Infinite) is the model example.

### Cited Findings
- Problems with random per frame:
  - KidsCanCode calls its `rand_range` version erratic and switches to noise for smoothness — [KidsCanCode](https://kidscancode.org/godot_recipes/4.x/2d/screen_shake/index.html)
  - Eiserloh's slides: smoothed noise "feels better", works with pause and slow motion, and has adjustable frequency — [slides PDF](https://media.gdcvault.com/gdc2016/Presentations/Eiserloh_Squirrel_JuicingYourCameras.pdf) (via search fragments)
  - Per-frame random looks wrong under slow motion, while noise slows with time — [wikidocs 461506](https://wikidocs.net/461506)
  - Bevy's example keeps the offset low (20 px) as "not distracting" — [Bevy](https://docs.rs/bevy/0.17.3/src/2d_screen_shake/2d_screen_shake.rs.html)
- Overuse: commenters on Nijman's talk warn that screenshake can be overused and distracting — [Game Developer](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games)
- Xbox Accessibility Guideline 117 (Visual distractions and motion settings):
  - "avoid or allow disabling camera shake, camera bobbing, motion blur, and mouse blur".
  - Motion sickness comes from a conflict between visual motion and the stationary body.
  - Example: Halo Infinite's 0–100% sliders for screen shake, radial blur and more.
  - [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117), [devdocs mirror](https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/117)
- EA's Split Fiction has an option to remove involuntary camera movement from explosions and other effects (motion sickness) — [EA accessibility](https://www.ea.com/able/resources/split-fiction/split-fiction)
- Family Gaming Database tracks "No Screen Shake" as an accessibility feature — [FGDB](https://www.familygamingdatabase.com/search/accessibility/156-No+Screen+Shake)
- An Overwatch 2 forum thread has players asking for screen-shake removal for accessibility — [Blizzard forums](https://us.forums.blizzard.com/en/overwatch/t/overwatch-2-accessibility-and-screen-shake/671231)
- The Games for Change tip sheet asks whether screen shake and motion blur can be turned off — [PDF](https://gamesforchange.org/studentchallenge/wp-content/uploads/2022/01/Tips_Resources_for-Considering-the-Needs-of-Disabled-Gamers-in-Design.pdf)

### Inferences
- For a mobile casual game, a custom shake with one global intensity multiplier makes an "off / reduced" setting trivial. That multiplier is the accessibility hook the guidelines ask for.
- Rotation is the most nausea-prone component in 3D/VR; in a 2D portrait match-3, small translation plus small roll is within the norms Bevy and KidsCanCode use.

### Gaps
- I could not retrieve the exact Game Accessibility Guidelines (gameaccessibilityguidelines.com) entry on screen shake; search did not surface it. Its related motion guidance (e.g. "avoid / provide option to disable … camera movement") is not verified here.
- I found no quantitative studies on shake and motion sickness for 2D mobile games.
