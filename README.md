# Double Take — Case Files

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/yangzhid2020-ai/spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/yangzhid2020-ai/spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An entry for make.fun's "Make the best spot the difference game" bounty:
a detective bureau of visual evidence. Two photographs are taped to the
case folder — Exhibit A, the original, and Exhibit B, the suspect copy.
One of them is lying. Find every forgery before the case clock runs out.

## The six cases

1. **Harbor Town** — a fishing port at dawn, lighthouse and sailboats (5 differences)
2. **Mountain Village** — postcard chalets under snowy peaks (6)
3. **Night Market** — lantern strings, food stalls, a ferris wheel (7)
4. **The Old Zoo** — giraffe, elephant, monkeys and penguins (8)
5. **Snow Camp** — igloo, tents and a snowman at dusk (9)
6. **Orbital Station** — domes, robots and aliens under ringed planets (10)

Every scene is a dense procedural illustration of 60+ hand-drawn Canvas
objects. Forgeries come in seven kinds: things **vanish**, **swap colour**,
**shift**, **mirror**, **resize**, **change their lettering**, or **appear**
from nowhere. Each visit re-plants them from a fresh seed.

## How to play

- **Click** a difference in either photograph — both copies get ringed.
- Wrong clicks cost 40 points and **5 seconds** off the case clock.
- Fast consecutive finds build a **combo** worth bonus points.
- **H** spends a hint (the magnifier glints over one spot), **M** toggles
  the hover **magnifier**, **P** pauses, **S** toggles sound.
- Clear a case to unlock the next; accuracy and speed earn up to **3 stars**.
  Stars, best scores and unlocks persist in `localStorage`.

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Static files only, no build step, no network: `game/index.html` plus the
ES modules in `game/src/` (element painters, case builders, state, desk
rendering, screens, input, synthesised WebAudio — no libraries).

Screenshot scenes: `?shot=play|map|win|hint&seed=N` stages a frozen,
deterministic frame of each moment.

MIT licensed — see [LICENSE](LICENSE).
