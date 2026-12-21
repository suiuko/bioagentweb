# BioAgent project website

Static project page for **BioAgent: Self-Directed Skill Acquisition and Capability Growth for Long-Horizon Biological Experiments**.

## Edit and preview

Edit `index.html` for the descriptions, architecture, evaluation results, and media markup. Styles are in `assets/site.css`; `assets/site.js` adds video chapter navigation and background playback controls. No package installation or build step is required.

```sh
python3 scripts/preview.py
```

Open <http://127.0.0.1:8765>. The preview server supports byte-range requests so video seeking works before a full download completes. All fonts, videos, posters, and captions are served locally. The text and native video controls remain available without JavaScript. Deployment serves the repository root, including `assets/`, at either `/` or a GitHub Pages project subpath.

## Content and media sources

The October 2026 refresh follows the author's `Bioagent_RAL.pdf` manuscript, the BioAgent source at commit `9b69394798a918caa1613e86166490368db5f29a`, and the reviewed v4 five-minute film. An earlier Markdown manuscript in the code repository describes three protocols and contains unfinished results; that draft is not the source for this page's task scope or numbers.

- **Overview:** the author-supplied `/Volumes/DIPAN1T/下载/BioAgent_submission_v4_5min_1080p.mp4`, resynchronized on 2026-10-23 to `assets/bioagent-overview.mp4` (300 seconds, 1920 × 1080, H.264/AAC). Its SHA-256 is `78a0fa48eb9edb8327595acd43ce8c111cecdc7c52e0bdf39d6d4cf651b0b62f`, identical to the previously published v4 film. Playback, fallback, and download URLs include the content version `?v=78a0fa48eb9e` so clients request this specific release.
- **Teaching sequence:** seconds 200–224 of that overview, showing the capability gap, targeted demonstration, offline update, and independent aspiration. It is an edited demonstration of the lifecycle, not a claim that training finishes within 24 seconds.
- **Background:** source seconds 125–185 of `demo_task_1.mp4`, accelerated 5×, resized to 720p, and exported without audio.
- **Captions:** the author's v4 English subtitles, converted from SRT to WebVTT; teaching captions are shifted to the clip's local timeline. English narration in the source film is synthesized with the Kokoro `af_heart` voice.
- **Posters:** frames extracted from the supplied videos. The teaching footage retains the source film's face mosaic.

The chapter buttons select actual times in the overview. They do not simulate robot progress or success. Section 08 gallery cards open the author-supplied complete task recordings on YouTube in a new tab: Task 1 at https://www.youtube.com/watch?v=iMFg9qOyWTs and Task 2 at https://www.youtube.com/watch?v=SQ2gScMVlKw. Gallery links are independent of the overview player’s chapter controls.

## Public skill-contract example

The skill section presents `assets/atomic-skill-contract.example.yaml`, a compact schema excerpt adapted from BioAgent's `skills/templates/atomic_skill.template.yaml` at the source commit above. An aspiration example illustrates identity and bindings, preconditions, safety, execution, observable outcomes, monitoring, confirmed world effects, failure handling, and validation. The downloadable YAML and displayed code contain the same text. This is a teaching excerpt, not a complete deployable configuration: it stays at `needs_validation`, has no bound checkpoint, and contains no claimed validation successes.

## Evaluation wording

### Growing registry versus evaluated skills

The homepage displays **45+ atomic skill definitions** for the growing repository catalog. The GitHub `main` tree at `9b69394798a918caa1613e86166490368db5f29a`, checked on 2026-10-15, contains 46 files matching `skills/atomic/**/*.atomic_skill.yaml`, with 46 unique `skill_id` values. Excluding the single `deprecated` entry leaves 45 definitions. This count includes eight `planned` candidate skills and four `draft` navigation skills; it is not a claim that every definition is validated or included in the paper's experiments. The plus sign indicates ongoing expansion.

Directory counts before excluding the deprecated entry: 25 laboratory-workflow definitions, five legacy liquid-transfer definitions, four perception definitions, four navigation drafts, and eight candidates. Task packages, skill flows, tool definitions, and template YAML files are not counted as atomic skills.

The experimental results retain the paper's exact **25 evaluated atomic skills** and the original trial denominators. These are an evaluation subset, not the repository-wide catalog count.

Project descriptions frame BioAgent around a growing protocol repertoire and skill reuse across different protocols. The workflow gallery presents the current pretreatment and washing examples; it does not define the full scope of the system. Evaluation wording names those measured workflows explicitly, without implying that additional protocols have already been evaluated.

Manuscript Tables II–III distinguish:

- 25 distinct atomic skills, 50 trials per skill with recovery disabled; success rates 84–100%, with 17 skills at 50/50.
- Task 1: 20 invocations of 20 distinct skills; 27/50 (54%) without recovery and 33/50 (66%) with recovery.
- Task 2: 31 invocations of 24 distinct skills; 20/50 (40%) without recovery and 29/50 (58%) with recovery.
- The evaluated pretreatment and washing protocols share 19 skills. Complete-task evaluations have 50 runs per task and recovery condition; all formal evaluations prohibit human intervention.

Analyzer, Planner, and Monitor describe functional responsibilities. They do not assert separate deployed services. Human teaching and corrective interventions belong to learning; policy updates happen offline and candidates require validation before reuse. The page does not claim measured teaching-cost savings, unrestricted generalization, or online policy training during evaluation.

Project Resources shows **Code Repository — Coming soon** without a code-repository link. The Website Source entry is removed. The navigation's code entry points to Project Resources. Repository access settings are unchanged.

## Paper walkthrough

The team section embeds the BioAgent-World walkthrough in a dark theme. It pairs one requirement with the existing teaching film and identifies each role's input, decision and handoff. The first encounter and a second pass with a populated skill library illustrate the paper’s method. The recorded event reviews remain in the expandable section below.

## Recorded model reviews

The [interactive trace](https://suiuko.github.io/bioagentweb/#agent-trace) replays two GPT-5.4 mini reviews of six synthetic event records. The team trace is a projection of an 11.882-second journal, including the original event order, offsets and dependency edges. The shorter run was transcribed from the displayed event history. Its intermediate times have 0.1-second resolution and the end time has 0.01-second resolution. Role labels and English summaries are editorial. The public JSON includes the original Chinese assignments, handoffs and report text for the team run. Each timing bar connects a recorded specialist start to its reply. The site never calls a model.

Run `python3 scripts/check_replay.py` and `node --check assets/trace.js` to check the interaction order, event counts, dependencies and original film references. The original caption files remain available for the videos.
