# flicks

A movie tracker and a suggestion machine for one person. Live state: [STATE.md](STATE.md). Decision trail: [DECISIONS.md](DECISIONS.md). Read both before working.

## what it is

An app that answers one question in under a minute: what are we watching tonight. It replaced three weeks of rating films in chat. Single user, local first, no accounts, no server.

Working name only. `APP_NAME` in [src/config.js](src/config.js) is the one place to change it.

## the cast

- **Nevil** · final word, always. He runs the real nights and says which picks are wrong.
- **Fable session** · judgment. Direction, briefs, gates, rulings.
- **Opus session** · builds and long execution.
- **Sonnet subagents** · mechanical fan-out only.

## the ux contract

**Rank with numbers, explain in sentences.** No match percentage, no score, no confidence bar ever reaches the screen. A why line cites his own ratings by title and number, or it does not get written.

Keyboard first everywhere. Targets 44px and up. The map and log fit a 13 inch screen with no scrolling.

## the facts law

- **The 118 seeded ratings are his own**, copied verbatim from the chat that built them. Never edit a score.
- **Runtimes and credits were typed by hand**, not pulled from a database. Anything missing is `null` and shows as **owed**. Never guess one.
- **Outside links are site searches, not guessed article urls.** A guessed slug is a 404. Ebert only on films from 2013 or earlier; he died in April of that year.
- **Never invent a number, a name, a date or a quote.** A missing fact gets a visible `owed ·` slot.

## where the code is

| what | where |
|---|---|
| every tunable number | [src/config.js](src/config.js) |
| ratings, metadata, candidate pool, critics | [src/seed.js](src/seed.js) |
| gates, ranking, why lines | [src/engine.js](src/engine.js) |
| state, localstorage, export and import | [src/store.js](src/store.js) |
| the channel: tv solver, show table, the voyage | [src/channel.js](src/channel.js) · [src/shows.js](src/shows.js) · [src/voyage.js](src/voyage.js) |
| one file per surface | [src/views/](src/views/) |
| ui direction sheets | [ui/](ui/) |

**No build step.** No node, so no vite. Plain es modules served by [tools/serve.py](tools/serve.py) on 8124. Start it by hand, from the repo root:

```
python3 tools/serve.py
```

`.claude/launch.json` attaches to that running server, it does not start one.

## the work loop

1. Plan on Fable.
2. Build on Opus.
3. Refute with a subagent before you believe the result.
4. Update [STATE.md](STATE.md) and append to [DECISIONS.md](DECISIONS.md).
5. Commit.
