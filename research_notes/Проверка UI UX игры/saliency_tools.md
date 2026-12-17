# Visual saliency / attention-prediction tools for checking in-game cues (mobile match-3)

Scope: tools that take a screenshot (or video) and output a predicted attention heatmap, to estimate whether a cue (glowing tile, gold floating button, coloured banner) grabs attention. Researched 2026-12-16.
Network note: arxiv.org, userinterfaces.aalto.fi, acris.aalto.fi, orbilu.uni.lu and knowledge.neuronsinc.com were NOT reachable from this session (blocked by the session's network settings), so several paper numbers below come from search-result excerpts, not from reading full papers. They are marked "(excerpt)".

## Commercial tools: accuracy claims, pricing, mobile support

### Takeaway
All commercial tools (Attention Insight, Neurons Predict, EyeQuant, VisualEyes, Expoze, 3M VAS) publish 84–96% "accuracy" figures, but every figure is vendor-reported, uses a different metric (AUC, Pearson CC, "MIT benchmark"), and is not comparable. No independent head-to-head test was found. For a hobby budget the cheapest real options are Attention Insight (free/solo tier) and Expoze (freemium, 5 credits); Neurons and EyeQuant are sales-quote only.

### Cited Findings
- **Attention Insight** — vendor claims up to 96% accuracy vs. real eye-tracking heatmaps and "92.5% for general images" per MIT scientists; other listings say 90–94%. Trained on ~5.5M fixations / 550M gaze points. VENDOR-ONLY; no third-party study cited — [Attention Insight technology](https://attentioninsight.com/technology/); [digidop review](https://www.digidop.com/tools/attention-insight/index.md)
- Attention Insight pricing: Solo plan $23/month (1 seat, 20 credits/month, watermark), free trial — [Capterra pricing](https://www.capterra.com/p/184334/Attention-Insight/pricing/); other listings: from $49/month — [Software Advice](https://www.softwareadvice.com/bi/attention-insight-profile/); free plan + €19/€129/€399 — [digidop](https://www.digidop.com/tools/attention-insight/index.md). Listings conflict; check the vendor site.
- **Neurons Predict** — claims >95% accuracy; heatmap "statistically equivalent" to eye-tracking of 100–150 people viewing an image for 5 s. An older internal write-up says "well over 90%". VENDOR-ONLY — [Neurons: how Predict works](https://knowledge.neuronsinc.com/how-predict-ai-works); [The making of our attention AI model](https://neuronsinc.com/insights/the-making-of-our-attentionai-model)
- Neurons supports video frames: predicts attention per frame and tracks elements (logos, CTAs) frame by frame — [Neurons AI heatmaps](https://www.neuronsinc.com/topics/ai-heatmaps); [audio/video heatmap insight](https://neuronsinc.com/insights/audio-video-visual-attention-heatmap). Pricing not public (demo/sales) — [creati.ai listing](https://creati.ai/ai-tools/neuronsinc-com)
- **EyeQuant** — "around 90% as accurate as the real eye-tracking data the models are based on", measured by AUC, framed on Wilming et al. 2011 (PLOS ONE). VENDOR framing — [EyeQuant accuracy](https://www.eyequant.com/accuracy/). Pricing "contact us" — [EyeQuant pricing](https://www.eyequant.com/pricing). No evidence it shut down.
- **VisualEyes (Loceye)** — 84% accuracy by Pearson cross-correlation on its own website datasets (first seconds of a visit). VENDOR-ONLY — [VisualEyes: How accurate are attention maps](https://visualeyes.notion.site/How-accurate-are-Attention-Maps-5414ce38221e492d9f28f885b786ca8e). A listing marks the product as discontinued — [SpotSaaS](https://www.spotsaas.com/product/visualeyes/pricing) (unconfirmed).
- **Expoze.io** — claims ~94% accuracy based on the MIT Saliency Benchmark (vendor) — summarised in [Attention Insight vs Expoze (competitor blog)](https://attentioninsight.com/on-the-scales-attention-insight-vs-expoze), which rates Expoze 87–92% and "more diffuse" (competitor claim, not independent). Pricing: freemium 5 image credits, Core $29/month up to $521/month — [Toolradar](https://toolradar.com/tools/expoze/pricing); other listings say from €19.99/month — [Software Advice](https://www.softwareadvice.com/marketing/expoze-io-profile/). Conflicting.
- **3M VAS** — "predicts what viewers will see at first glance with 92% accuracy"; models the first 3–5 s; built on 5 features: edges, intensity, red/green contrast, blue/yellow contrast, faces — [3M VAS validation study (PDF)](https://multimedia.3m.com/mws/media/1006827O/3msm-visual-attention-software-vas-validation-study.pdf); [3M VAS](https://3m.com/vas). Video analysis added in 2011 — [3M press release](https://news.3m.com/2011-10-19-3M-Expands-Power-of-Visual-Attention-Service-to-Include-Video-Analysis). No current public price; AIGA members got a 6-month trial valued at $300 — [AIGA](https://www.aiga.org/membership-community/member-discounts/3m-vas-trial).
- An outside article puts this class of tool at 85–92% correlation with eye-tracking generally (not vendor-specific) — cited via [Tobii blog "AI, actual intelligence"](https://www.tobii.com/blog/ai-actual-intelligence) search excerpt (Tobii is an eye-tracker vendor — has an interest in downplaying AI prediction).

### Inferences
- "95% accuracy" typically means the predicted map correlates well with an aggregate heatmap over several seconds of free viewing by adults — not that it predicts the first fixation of a player who is busy playing. Those are different questions.
- 3M VAS is explicitly a bottom-up feature model (contrast, edges, faces) — closest in spirit to "will a glowing tile pop out", but that also means it ignores task.
- None of the vendors advertise mobile-game validation; they upload any PNG, so a phone screenshot works technically, but the training data is ads/websites/packaging.

### Gaps
- No independent, same-stimuli comparison of these vendors was found.
- Could not read Neurons' validation page (host blocked) for exact metric/dataset.
- Current verified prices for Attention Insight and Expoze conflict across listings.

## Open-source models for UI / graphic-design saliency, and running them on CPU

### Takeaway
Best fit for UI screenshots: UMSI / UMSI++ (trained on graphic designs and, in UEyes, on real UI eye-tracking incl. mobile) and DeepGaze IIE (best-calibrated general model, easy PyTorch, pretrained weights). Google's UniAR (2024) handles mobile UI heatmaps but no public weights were found. All of these run on CPU for single screenshots (slow-ish but fine); natural-image-only models underperform on UIs unless fine-tuned.

### Cited Findings
- **UMSI** (Fosco et al., UIST 2020, "Predicting Visual Importance Across Graphic Design Types") — one model for importance in graphic designs (ads, posters, infographics, mobile UI) and saliency in natural images; Xception-based, few parameters; introduces Imp1k dataset; model/code/data at predimportance.mit.edu — [arXiv 2008.02912](https://arxiv.org/abs/2008.02912); [Adobe Research page](https://research.adobe.com/publication/predicting-visual-importance-across-graphic-design-types/). Could not verify the weights download myself.
- **UEyes** (Jiang et al., CHI 2023) — eye-tracking of 62 participants on 1,980 UI screenshots across 4 types (web, desktop, mobile, poster), multi-duration maps at 1 s, 3 s, 7 s; dataset 12.9 GB on Zenodo (CC-BY-4.0); repo provides improved models UMSI++ (saliency), DeepGaze++ and PathGAN++ (scanpaths) with per-folder run instructions — [GitHub UEyes-CHI2023](https://github.com/YueJiang-nj/UEyes-CHI2023); [Zenodo](https://zenodo.org/record/8010312); [Aalto research portal](https://research.aalto.fi/en/datasets/ueyes-understanding-visual-saliency-across-user-interface-types/). Whether pretrained weights are in the repo is not stated on the main README.
- Retraining UMSI on UEyes UI eye-tracking improved AUC from 0.778 to 0.878 (excerpt) — [UEyes paper (orbilu)](https://orbilu.uni.lu/bitstream/10993/54754/1/ueyes.pdf); authors later regenerated Table 2 after fixing a calibration error — [UEyes project page](https://userinterfaces.aalto.fi/ueyeschi23).
- **DeepGaze IIE** (Linardos et al., ICCV 2021) — PyTorch, `deepgaze_pytorch.DeepGazeIIE(pretrained=True)`; ensemble of frozen ImageNet backbones + trained readout; calibrated in- and out-of-domain; needs a center-bias density file (MIT1003) and possibly image rescaling; example uses `cuda` but device can be set to `cpu` (my inference) — [GitHub matthias-k/DeepGaze](https://github.com/matthias-k/DeepGaze); [ICCV paper](https://openaccess.thecvf.com/content/ICCV2021/html/Linardos_DeepGaze_IIE_Calibrated_Prediction_in_and_Out-of-Domain_for_State-of-the-Art_Saliency_ICCV_2021_paper.html). Repo also has DeepGaze III (scanpath / fixation sequence prediction).
- **SUM** (Saliency Unification through Mamba, 2024) — unified model across natural, UI and e-commerce images (excerpt only; could not open) — [arXiv 2406.17815](https://arxiv.org/html/2406.17815v2)
- **UniAR** (Google Research, blog Nov 2024; paper arXiv 2312.10175) — multimodal model: image + text prompt → attention heatmap, scanpath or preference score; pretrained on WebLI + web/mobile UI images, fine-tuned on 11 public datasets; shows mobile-UI saliency heatmaps; Google says it is a reference, not a replacement for human judgment — [Google Research blog](https://research.google/blog/towards-a-unified-model-for-predicting-human-responses-to-diverse-visual-content/); [arXiv 2312.10175](https://arxiv.org/html/2312.10175v3). No public weights found.
- Earlier mobile-specific: Gupta et al. 2017 "Saliency Prediction for Mobile User Interfaces" (Adobe), element-level denoising autoencoders trained on gaze from 156 Android apps — [arXiv 1711.03726](https://arxiv.org/pdf/1711.03726)
- **UNISAL** — joint image+video saliency, PyTorch, 15.5M params, trained on DHF1K, Hollywood-2, UCF-Sports, SALICON; code at rdroste/unisal (light enough for CPU) — [arXiv 2003.05477](https://arxiv.org/pdf/2003.05477v3.pdf); [DHF1K leaderboard](https://mmcheng.net/videosal/)

### Inferences
- Practical local recipe (Linux, Python, CPU): (1) DeepGaze IIE for a calibrated "where will eyes go" density; (2) UMSI++ from the UEyes repo for UI-trained maps; (3) compare cue vs. no-cue screenshots and measure share of predicted density inside the cue's bounding box (a difference test is more trustworthy than the absolute map).
- Simple classic baselines (Itti-Koch / spectral residual in OpenCV `saliency` contrib) are free and instant but Leiva et al. found classic models fit mobile UI poorly — use only as a sanity check of pure contrast pop-out.

### Gaps
- Could not confirm UMSI/UMSI++ weight downloads or measure CPU run time.
- No open model trained on game UIs / match-3 boards was found.

## Known limitations: static vs. animation, games, children

### Takeaway
Image saliency models ignore motion, which is one of the strongest attention cues (motion onset captures attention), and ignore the player's task; on a game screen the board and goal dominate. Video saliency models (ViNet, UNISAL, TMFI) exist, and gaze datasets for games exist (Atari-HEAD, Fortnite ForGED, NPF-200 cartoons/games), but none target mobile casual games. Children's gaze is somewhat more driven by low-level features, which helps bright cues, but evidence is mixed.

### Cited Findings
- Motion onset (not motion per se) captures attention; a target with motion onset was found faster in visual search (Abrams & Christ 2003) — [Psychonomic/Springer](https://link.springer.com/article/10.3758/BF03193623); a simultaneous new object can suppress capture by motion onset (Christ & Abrams 2008; Smith et al. 2018) — [Springer 2018](https://link.springer.com/article/10.3758%2Fs13414-018-1548-1); critiques that the effect partly reflects jerky 15 Hz displays (Sunny & von Mühlenen 2011) — summarised in same literature search.
- Video saliency open models: ViNet (code + pretrained weights, samyak0210/ViNet, 0.930 AUC-J on DHF1K), UNISAL (0.901 AUC-J, 15.5M params), TMFI (0.9153 AUC-J, 234M params, code location unconfirmed) — [ViNet paper](https://arxiv.org/pdf/2012.06170); [DHF1K leaderboard](https://mmcheng.net/videosal/)
- Game gaze data: Atari-HEAD — 117 h gameplay, 20 games, 328M gaze samples, with a gaze-prediction network — [AAAI-20](https://ojs.aaai.org/index.php/AAAI/article/view/6161/6017); ForGED — 480 × 13 s Fortnite clips, up to 21 observers, NVIDIA noise-aware training, code NVlabs/NAT-saliency — [NVIDIA Research](https://research.nvidia.com/publication/2021-11_noise-aware-video-saliency-prediction); NPF-200 — 100 cartoon + 100 game videos, 20 observers each — [arXiv 2308.12163](https://arxiv.org/pdf/2308.12163)
- Gameplay gaze is task-driven: Atari-HEAD reports that using gaze improves imitation learning by ~115% on average, i.e. gaze follows task-relevant objects — [AAAI-20](https://ojs.aaai.org/index.php/AAAI/article/view/6161/6017)
- Children: fixations of children land on points with highest image feature values (bottom-up), older adults less feature-dependent (Açık et al. 2010) — [Frontiers in Psychology](https://frontiersin.org/articles/10.3389/fpsyg.2010.00207/pdf); children's first five fixations on paintings strongly related to salient features (Walker et al. 2017) — [PMC5479528](https://pmc.ncbi.nlm.nih.gov/articles/PMC5479528); but in films (37 children 6–14 y), semantic content outweighed low-level saliency and gaze variance decreased with age (Coutrot et al.) — [UCL PDF](https://discovery-pp.ucl.ac.uk/id/eprint/10024316/1/Coutrot_1-s2.0-S002209651730588X-main.pdf); a face-based model beat low-level saliency even in the youngest group — [Sci Rep 2023](https://www.nature.com/articles/s41598-023-38854-8)
- Vendors model free viewing of a static image for ~3–5 s (3M) or 5 s (Neurons) — see sources above — which is not the same as a player mid-task.

### Inferences
- For animated cues (pulsing glow, floating gold button), a static heatmap will under-rate them; the honest options are (a) run a video model (ViNet/UNISAL) on a short screen recording, or (b) treat static saliency as a lower bound and rely on the known motion-onset effect: a cue that *starts* moving/appearing captures attention better than one that loops constantly (constant looping animation habituates; onset is what captures).
- Because players stare at the board during play, a cue outside the board competes with task-driven attention that no free-viewing model captures — a quick real-person test (5-second test / watching someone play) is still needed.

### Gaps
- No study found on saliency of animated cues in mobile casual games, or on children viewing mobile game UIs.
- No measured CPU speed for video models.

## How well saliency predicts (first) fixations on mobile UIs

### Takeaway
Weakly out of the box. On mobile UIs, classic models fit poorly and deep models improve substantially only when retrained on UI eye-tracking; people show a strong top-left / text / image bias, and colour and size matter less than one might expect. Vision-language models capture later exploratory gaze, not first fixations.

### Cited Findings
- Leiva et al. (MobileHCI 2020, "Understanding Visual Saliency in Mobile User Interfaces"): first empirical study of saliency in mobile UIs; 193 UIs with eye-tracking; classic parameter-free models fit weakly; data-driven models improved when trained on the mobile data (NSS 0.66 → 0.84); strong bias to top-left, text and images; bottom-up features like colour or size mattered less (excerpt) — [arXiv 2101.09176](https://arxiv.org/abs/2101.09176); [Aalto mobile-saliency PDF](https://userinterfaces.aalto.fi/mobile-saliency/resources/mobile-saliency.pdf)
- UEyes: UI-specific retraining of UMSI raised AUC 0.778 → 0.878 (excerpt) — [UEyes paper](https://orbilu.uni.lu/bitstream/10993/54754/1/ueyes.pdf)
- A 2026 preprint evaluating vision-language models on UEyes gaze: VLMs capture exploratory gaze rather than initial fixations (excerpt only) — [arXiv 2604.26352](https://arxiv.org/html/2604.26352v1)
- Touch points are not equivalent to visual attention (noted in Leiva et al., excerpt) — [arXiv 2101.09176](https://arxiv.org/pdf/2101.09176)

### Inferences
- For the game: a saliency map can tell whether a cue is *visually* the strongest thing on a static frame (colour/contrast/glow), but not whether a busy player will look at it first. Use it comparatively (version A vs B of the same frame), not as proof.
- Using an LLM/VLM ("look at this screenshot and tell me what stands out") is not a valid substitute for first-fixation prediction per the 2026 preprint.

### Gaps
- Could not read full papers (hosts blocked) to verify exact first-fixation metrics; numbers above are from abstracts/excerpts.
- No study found specific to mobile game screens.
