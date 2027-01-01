# Pixel Garden

A top-down pixel zombie game with no blood in it. You are a sunflower and your petals are your health. Zombies come apart into petals, vines, roots and cauliflower, and flowers grow where they fall. Your score is the garden you leave behind.

```sh
bun install
bun run dev      # play it
bun run build    # dist/, plain static files
```

**Controls:** WASD or arrows to move, mouse to aim and fire, space to dash, P to pause, M for sound. Leave the mouse alone and it aims for you. On a phone, drag to move and tap Dash.

| File | What is in it |
| --- | --- |
| `src/art.ts` | Every sprite, drawn from rows of letters |
| `src/world.ts` | The lawn, paths, pond, graves and trees |
| `src/game.ts` | Movement, waves, dismemberment, drawing |
| `src/picks.ts` | The seed packets you choose between waves |
| `src/sound.ts` | All sound, made with Web Audio |
| `src/main.ts` | Screens, input and the clock |

`window.garden` can stop the clock and step the game by hand (`garden.step(60)`), which is how it is tested. `garden.game.bot = true` makes it play itself.
