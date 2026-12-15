# Setup

Use this implementation when project readiness is uncertain.

## Package Check

Confirm `@mekari/pixel3` and `@mekari/pixel3-postcss` are installed.

| Situation                 | Action                                                                      |
| ------------------------- | --------------------------------------------------------------------------- |
| Both installed            | Proceed                                                                     |
| Missing, existing project | `get-docs("setup pixel3 nuxt")` or `get-docs("setup pixel3 vue vite")`      |
| New project from scratch  | `get-template("general starter")` or `get-template("general starter nuxt")` |

## Project scan

| Check                   | How                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Pixel version           | Read `@mekari/pixel3` in `package.json`. `2.x` is Pixel 3 v2 (needs Node 22.12+). Upgrading from `1.x`: `migrate-to-pixel-v2`. |
| Token mode (2.1 vs 2.4) | Search `setNextTheme` in `main.ts`, `app.vue`, or any `*.ts`/`*.vue`. If `true`, token is 2.4. Ask only if no signal found.    |
| Existing blocks         | Scan `pixel-blocks/`, `src/pixel-blocks/`, `app/pixel-blocks/`. Note names — don't duplicate.                                  |
| Existing layouts        | Scan `layouts/default.vue`, `src/layouts/`, `app/layouts/`. Check if `Navbar`, `Sidebar`, `SidebarChild` are already present.  |

Pixel version and token mode are separate checks: Pixel 3 v2 is the style engine, token 2.4 is the token set. v2
keeps `usePixelTheme` / `setNextTheme`, and migrating to v2 does not change token mode.
