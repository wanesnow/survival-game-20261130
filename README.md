# Lanternwake — The Salt Orchard

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/wanesnow/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/wanesnow/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original, offline survival game about keeping a small light alive in a drowned salt orchard. Gather by daylight, build a refuge, and turn your scarce fuel into safety when the fog wakes.

## Run it

```sh
node serve.ts --port 8080
```

Open the local server in a desktop browser. No installation, network assets, engine, or build step is required.

## Keep the light

- **Move:** WASD or arrows. **Sprint:** Shift. **Gather/tend:** hold E.
- **Fight:** mouse to aim, click or hold Space to strike. **Eat:** F.
- **Ember flare:** Q burns a rescue ember to push creatures back and warm you for four seconds.
- **Temper hearth:** U beside a hearth spends 2 saltglass and 1 ember for a wider defensive ward.
- **Craft:** 1–6 or the recipe buttons; click nearby dry ground to place a structure.
- **Pause:** P/Esc. **Field guide:** H. **Chart:** Tab. **Sound:** M.

A day lasts three minutes. Daylight is for gathering; dusk is your warning to prepare. Night wakes hushlings and fog striders, while rising tides slow water crossings and rain burns fuel faster.

The tide readout predicts exactly when the next low-water window begins or closes. Plan which wreck to reach before the tide rises, and which supplies to bring home before night. The Crown's low bell warns before its stomp; a separate impact sound and salt-dust burst make dodges and hits read clearly.

Build a hearth lantern and feed it driftwood to repel the fog. A reed refuge beside a lit hearth lets you rest and heal, spending food. Sunfruit cooked by the hearth restores more hunger and health than a cold meal. Craft a spear for reach, bell snares for crowd control, and a dew catcher for renewable provisions.

Spent snares are reusable: hold E beside one to spend one reed per restored charge, up to three. Nearby tending prompts show the exact wood or reed cost before you spend it. Escape cancels a placement; from a paused vigil it returns to play, even with a placement pending.

A refuge within 120 paces also shelters your hearth from rain, reducing fuel consumption. Orange rings telegraph enemy attacks: use the warning to sprint, strike, or burn an emergency flare. Light visibly reveals safe ground; creature eyes and edge markers warn you before the fog reaches you.

Your hearth slowly produces embers. Recover a unique **bellglass heart from each of the three tide wrecks**: every beacon lens consumes one heart, three saltglass, two wood and one ember. The chart, objective and recipe show the route and the hearts ready to fit. At the old ferry beacon, fit all three lenses, then spend four driftwood to light its signal. The signal also wakes the fog: survive three telegraphed creature waves during the ferry's 24-second crossing. Save snares and a flare for the last defense. Failure has a restart; success has an ending. Your vigil autosaves locally and can be continued from the title screen.

Keep within the visible beacon circle to guide the ferry; leaving it pauses the crossing, not your hunger or the creatures. The first signal wave wakes the **Orchard Crown**, an original three-eyed saltglass-and-root guardian. Its orange bell-stomp ellipse shows the exact danger area: sprint outside it, trap the Crown, or spend an ember on a flare. Ordinary fire cannot repel it; a tempered hearth slows it. Spear hits hurt it but do not interrupt its stomp, and hitting a trapped creature no longer wastes the trap's stun.

Three original wrecks hold their hearts, provisions and saltglass. Find them on your chart and hold E to salvage only when the tide is low. Opening a wreck wakes its brineback guardian; an emptied wreck cannot supply a second heart. Plan daytime journeys, return before your hearth goes out, and choose which recovered supplies to spend on safety. A saltglass ward repels fog striders that can press through ordinary firelight, but it spends glass and an ember that also buy rescue. A ferry visibly approaches once your beacon is charged.

All terrain, creatures, architecture, effects, interface, and synthesised sound are original procedural work. The game uses Canvas 2D, browser ES modules, and Web Audio, with no external game library or asset.

## Hand in

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The entrypoint copies the static game and its real browser screenshots, then writes the deterministic dossier with the unchanged kit library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
