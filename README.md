# Recrate

**When a volunteer cancels at closing time, which supplies can still make it to a community group?**

[Open the dispatch board](https://aniketgrimdall-cell.github.io/recrate/) · [Agent manifest](web/agent-manifest.json) · [Network](web/recrate.network.json) · [Reusable planner](web/planner.js)

At a makers fair, Maya has room for ten crates of art supplies. She cancels. Sam is available but can only carry eight. Recrate checks the whole board. Dev can take the art supplies if Sam takes Dev’s notebooks. In the included fictional event this restores coverage from 14 to 24 crates. The plan has no slack at Studio North.

## Try it in a minute

1. Choose **Run cancellation drill**. Inspect the three tool results. The preview leaves the roster alone.
2. Choose **Mark Maya unavailable**. Open **Art supplies** to see why Sam cannot do that trip. Dev finishes unloading at 17:55.
3. Choose **Review plan**, approve locally, save the receipt and check it with **Toolkit → Verify receipt**. Change any assignment in the file to see a mismatch.
4. For a hard case, change Studio North’s closing time to 17:54 in **Edit event**, save, then switch Maya off again. The ten crates cannot fit. The board leaves them unassigned.

## Run locally

Use Node 24. The board, planner, tests and browser runtime need no installation, login or API key. From the repo root run `npm start` and visit [the local page](http://127.0.0.1:4192/). Run `npm test` for unit tests. The release workflow additionally installs Playwright Core on a hosted Ubuntu runner for a Chrome test and screenshot artifacts.

## How the network works

The [reference runtime](web/runtime/index.js) loads a public Neuro SAN graph, manifest and local tool registry. The coordinator reads the board, delegates alternatives to Recovery and compatibility checks to Receiver, and can stage an explicit availability change on the page. A stale revision stops the change. Only the human can approve. Changes clear approval. No calls to messaging, maps or dispatch services.

The drill invokes the actual runtime action registry directly. It uses deterministic routing and requires no inference. For natural language, open **Agent desk**, set a compatible provider, model and your own API key. Try “What happens if Maya cancels?” and “Mark Maya unavailable.” Chat sends prompts and requested board facts to that provider and may incur charges. Use aliases, avoid sensitive information and never commit keys. No publisher key or Otari account is required.

A peer can discover the network at `https://aniketgrimdall-cell.github.io/recrate/recrate` using the [manifest](https://aniketgrimdall-cell.github.io/recrate/agent-manifest.json). The [action bridge](web/bridge/bridge-actions.js) exposes only three read tools over the public example. A peer never gets a visitor’s active roster or permission to change it. This site makes no outbound peer calls.

## Call Recrate from another origin

With `npm start` running, open [the partner page on localhost](http://127.0.0.1:4192/partner.html). Allow one lookup to the public Recrate site. The [caller](web/partner.js) retrieves the manifest, checks the network name and bridge path, discovers the read-only tools and compares a cancellation. Inspect the receipt below the result. The [hosted example](https://aniketgrimdall-cell.github.io/recrate/partner.html) runs on the same origin. CI checks two different origins using separate local ports.

## Reuse the solver

Import `solve`, `compare`, `inspect` or `verifyReceipt` from [planner.js](web/planner.js). The module has no dependencies or DOM access. Start with [example.json](web/example.json). Each group lists accepted zero-based lot indices. The editor displays these starting at 1. All times count minutes from local midnight on the same day. Drive time is a one-way estimate in minutes. The map is schematic.

```js
import { compare } from './web/planner.js'
import { readFileSync } from 'node:fs'
const board = JSON.parse(readFileSync('web/example.json'))
const { kept, recovered, plan } = compare(board, [0])
console.log(kept, recovered, plan.crates) // 14 10 24
```

One pickup location, up to six intact lots, six groups and eight volunteers, one trip per volunteer and at most one lot per group. A trip takes five minutes to load, the supplied drive time, any waiting until the group opens, and five minutes to unload. Loading and unloading must finish inside the corresponding windows. Drivers begin at the pickup location. The solver filters feasible triples and uses dynamic programming over occupied driver and group sets. It maximizes crates, then groups served, then minimizes the sum of finish times. A separate exhaustive implementation checks all 16 absence patterns on 64 small boards in [the tests](tests/planner.test.js).

Approval creates a local JSON receipt. Verification recomputes the plan against the attached inputs. It cannot establish authorship, actual delivery or the truth of those inputs. Files can include the full roster. Keep them private. Refresh clears board state. All examples are simulations. No real impact or field deployment is claimed.

## Source and credits

New entry for the Open Agentic Web Challenge by Aniket Varshnney with AI assistance in engineering, design, tests and writing. The original board, exact planner, cancellation drill, replay format, public tool adapters and network are MIT licensed. Cognizant’s [reference runtime and bridge template](https://github.com/cognizant-ai-labs/agentic-web/tree/287d599e180256b79786e30e5a435ef6de88050e/skills/agentify-website) retain [Apache 2.0](web/runtime/LICENSE.txt). See the [event specification](https://github.com/cognizant-ai-labs/agentic-web/blob/e4a8727d5c6807233b8976f28494bbdac7bc1c6e/docs/worldwide_agentic_web_mvp_spec.md).

From the [organizer repository](https://github.com/cognizant-ai-labs/agentic-web/tree/287d599e180256b79786e30e5a435ef6de88050e), run `node conformance/check_site.mjs https://aniketgrimdall-cell.github.io/recrate/ --scripted-only`. This exercises the browser with scripted responses. It skips confirmation by a live model.
