# ATLAS 1.0 · One crew, one hour

[Try the decision brief](https://atlasopslab.com/) · [Full simulator](https://atlasopslab.com/simulator.html) · [Scenario data](https://atlasopslab.com/stress.csv)

I built this independent simulation with AI assistance to explain a shift lead’s decision. Repairing packing earns a modeled $32 when dispatch has room. Cap dispatch at 72 units/hour and the same repair costs $8 with no extra shipments.

## Where the planner fails

Against a rule that fixes the smaller station count and waits on ties, the planner won 296 times, tied 2,688 and lost 88 across 3,072 equally weighted synthetic shifts. Its total advantage was $128, about $0.04 per hour. This narrow margin gives little reason to replace that rule on financial grounds alone. With seven receiving and eight packing stations and a forecast dispatch limit of 84, ATLAS waits. If dispatch actually allows 108 and relief is immediate, waiting misses $38.

Run `npm test` with Node 22 or later. `stress.mjs` locks each choice before replaying 12 disruptions per baseline condition. It checks the no-surprise cases against the planner. `npm install && npm run build` produces dist. The home page uses public/flow.js. The deeper simulator is a separate exercise.

## Human evaluation protocol

Recruit 3–5 consenting operations leads for a pilot. Start with the timed trial before explaining the answers. Each person tackles one repair, one coverage and one wait case per condition. The starting condition and case direction are randomized. Use a single uninterrupted session per person. Collect only voluntarily shared JSON. Report each person’s guided minus unaided optimal-choice count and mean seconds, including regressions. Record interruptions separately. Ask which missing constraint would change each decision. These are small practice tasks with visible recommendations and possible learning effects. No human outcomes have been established.

![ATLAS Robotics Operations Lab](public/ATLAS.png)

# ATLAS | Robotics Operations Lab

**[Run the live demo](https://atlasopslab.com/)** · Antonio Martino · Robotics operations and workforce planning

What should a shift lead do when a station is down and its operator is away? Repairing the equipment may recover zero output. ATLAS makes that dependency visible and compares actions before the lead commits.

## Start here

Open the full simulator and select **Start guided demo** to see a repair, a coverage assignment and the resulting recovery without editing your shift. Then try **Apply next step** on the live simulation. Inspect **Industry cases** for two short exercises based on public reports.

| Decision | How ATLAS evaluates it | What the reviewer can check |
| --- | --- | --- |
| Cover an absence or repair a fault | Rank immediately recovered stations and multiply by remaining time | A station blocked twice contributes only one loss |
| Service equipment | Compare planned service with a later failure | Service duration changes the break-even point |
| Increase receiving speed | Limit throughput by the slower stage | Faster receiving can shift the bottleneck to packing |
| Transfer responsibility | Save an incident owner, cause and timed handoff | Reload in the same browser and inspect progress |

## Decisions behind the design

I built ATLAS as an independent portfolio project with AI coding assistance, drawing on my experience moving from robotics operator to operations lead. The demo uses simulated shifts and synthetic operator IDs. It contains no workplace records. Reported company results belong to the linked sources. All ATLAS financial and throughput examples are illustrative.

The optional hosted model selects a type of analysis. The browser ranks actions, calculates units and displays assumptions. The recommendation is a single-step comparison and does not solve a full scheduling problem. A manager chooses whether to apply it.

- [BMW Group, Regensburg maintenance](https://newsroom.bmwgroup.com/global/smart-maintenance-using-artificial-intelligence) inspired the downtime exercise.
- [Amazon, Sequoia](https://assets.aboutamazon.com/11/d9/f4aaa67e48ed802c0bb4f2908c10/amz-df23-factsheet-final.pdf#page=3) inspired the throughput exercise.

## Two-minute walkthrough
1. On Live lab choose Day, pause and reset the simulated shift. A fresh run starts with 110 of 120 stations running.
2. Select S004 from the station list and repair it. It is also missing its operator, so repair alone recovers zero throughput. Assign relief and observe two stations returning to production.
3. Advance five minutes. At $60 per station-hour, eight idle stations cost $40 and two covered stations avoid $10 of additional loss.
4. Inspect S008 for wear. Compare immediate service against waiting 40 more running minutes. Assign an incident owner and record a cause only if established.
5. Save a snapshot or download the handoff. Explore other shifts without affecting the first. Use a separate browser profile for a fresh demo.

## Architecture
- simulator.html loads browser scripts from public. The operations, render, challenges, review and floor scripts implement the browser simulation, Canvas projection, IndexedDB snapshots, and independent legacy exercises. A visible live tab advances one minute per ten seconds until minute 480. Reset replaces one shift. Up to twelve handoffs are stored. Browser storage can be cleared, and simultaneous tabs can overwrite one another.
- netlify/functions/copilot.mjs invokes gateway.mjs with the existing Netlify AI gateway and a conditional Blobs quota reservation. director.mjs validates a bounded snapshot and maps an optional model response to an allowlisted analysis. Calculations stay local. Use synthetic questions only. When unavailable, local keyword analysis remains active.
- Role selection demonstrates differences in controls. It provides no authentication or server authorization. A production installation would need identity, an audited shared database, calibrated sensors and validated cost assumptions.
- Schedules use 60 people per shift across 12 projects. A present operator can cover one extra pair in the same project. A fault overrides absence when counting idle capacity. Projection holds present status fixed. The stress test bounds capacity before project constraints. The baseline uses generated 90-day history. Monthly relief value extrapolates the current pace over 30 shifts.
- Wear grows deterministically while running. Alerts begin at 85%, a ticket opens at 100%, and service is instantaneous. This is a scenario rule, not a trained failure predictor. Manual fault categories use relative weights 19/18/39 from [UCI Robot Execution Failures, LP1](https://archive.ics.uci.edu/ml/machine-learning-databases/robotfailure-mld/robotfailure.data.html), Seabra Lopes and Camarinha-Matos, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The sample is not a plant failure rate.

## Development
Use Node 22+ and run the following from the repository root.

```sh
node --test test.mjs
node smoke.cjs
npm install
npm run build
```

The Node suite mocks provider replies. The smoke test uses a DOM stub. Neither validates a browser layout. For local viewing serve the directory on localhost with public as the static assets root using Vite. For hosted AI deploy with netlify.toml and Netlify AI Gateway configured, and update the exact origin allowlist in gateway.mjs if the domain changes. Never include credentials in browser code or a deployment ZIP.

## Model validation

[Download the business case](public/ATLAS-Case.pdf) · [Training code](public/train.py)

Download train_FD001.txt from the source listed in the script. Run `python3 public/train.py train_FD001.txt`. NASA C-MAPSS is a simulation of turbofan degradation. Engines 1–80 train a standardized nearest-centroid model with ten sensor channels. Engines 81–100 supply 4,493 evaluation readings. The target is fewer than 30 cycles remaining. The threshold-zero classifier catches 573 of 600 late readings and incorrectly flags 380 of 3,893 earlier readings. The UI replays four samples with rounded coefficients. Threshold comparisons are exploratory and repeated cycles are correlated. The model has no validated application to actual robot maintenance.

## Usability protocol

Start the timed review in Model lab. Follow the repair and relief sequence, then adjust the threshold until 532 late readings are caught. Record completion time, navigation errors and whether the reviewer can explain the two blockers. The timer runs locally. Human feedback has not yet been collected.

## Decision Lab · v0.17

[Watch the 60-second walkthrough](https://atlasopslab.com/ATLAS-60.webm) · [Benchmark data](public/benchmark.csv)

The one-hour Decision Lab compares wait, cover receiving and repair packing. All stages must process every shipment. No intermediate inventory is assumed. At 8 receiving and 6 packing stations, packing limits output to 72 units per hour. A ten-minute repair restores ten units over the remaining 50 minutes. At $4 contribution per unit and $8 cost, that yields $32. When dispatch caps throughput at 72, waiting wins. This separate example has a different time horizon from the 30-minute PDF.

The planner ranks three deterministic counterfactuals. The optional hosted assistant maps natural-language questions to analyses. It never changes a staffing decision. The browser computes the answer, including sensitivity to another 15 minutes of delay.

Run `node study.mjs` to regenerate the CSV. Receiving and packing each range from 6 to 9 stations. Relief arrives in 0, 15, 30 or 45 minutes. Dispatch permits 84, 96, 108 or 120 shipments per hour. Each combination gets equal weight. An independent minute-step implementation checks all 768 action values. Across 256 cases the planner beat always assigning relief in 176, tying in 80. Mean gain was $16.875 per simulated hour. The baseline is one of the options, so the planner cannot underperform it under perfect information. This benchmark does not measure actual savings or human decision quality.

### Code map

- public/flow.js implements the planning equations. public/decision.js binds controls and explains alternatives.
- public/operations.js and public/render.js handle the original simulation and graphics.
- public/challenges.js and public/review.js implement decision exercises and review.
- public/floor.js coordinates shift state, the animated cell, the classifier and the assistant.
- Run npm test for the model gateway, dashboard smoke checks and benchmark. Use npm install and npx vite for local viewing.
