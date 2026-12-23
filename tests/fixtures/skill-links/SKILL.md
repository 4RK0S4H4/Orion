# A known-bad skill (tests the link check, scripts/check-skill-links.mjs)

Read [the setup](references/ok.md) first, then [a reference that is not shipped](references/missing.md).
A file only the repo has, linked on GitHub, is fine: [build.mjs](https://github.com/4RK0S4H4/Orion/blob/main/scripts/build.mjs).
The sample app is in `examples/installed-web-app`, which the skill does not ship.

```html
<link rel="stylesheet" href="markup-to-copy-is-not-a-pointer.css">
```
