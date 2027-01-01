# The heading and the text

- `HeadingElement` (`<ui-heading>`): a heading of the page's outline. `level` (`HeadingLevel`: 1 to 6, `2` by default,
  reflected): its level for assistive tech (`role="heading"` and `aria-level` of its internals: no `<h1>` in a shadow
  root, no attributes on the host) and its size, the theme's `heading1FontSize` … `heading6FontSize`, in its
  `headingFontWeight` and `textColor`, line height `1.3`. Its text in the default slot.
  - `size` (`HeadingLevel | null`, `null` by default, reflected): the level whose size it has, whatever its own level
    (a page's title, a level 1, that looks like a level 3); `null`: its own level's. Only the look: the level for
    assistive tech stays. A property of the element, as the app's CSS cannot read the theme's heading sizes.
  - Levels 1 to 6 only, like `<h1>` to `<h6>`: the theme has six sizes.
- `TextElement` (`<ui-text>`): a text, a block like a paragraph. `size` (`TextSize`: `small`, `medium` the default,
  `large`; reflected): the theme's `smallFontSize`, `fontSize`, `largeFontSize`, line height `1.5`. Its content in the
  default slot (links, emphasis). No line clamp until a page needs one.
  - `tone` (`TextTone`, reflected): what its color says. `neutral` (the default) the theme's `textColor`, `muted` its
    `mutedTextColor` (a secondary text), `danger` its `dangerColor`, `success` and `warning` the design language's
    status colors (the badge's, `shared/badge-styles.ts`). The app's CSS cannot read these colors.
  - No `info`: a text in the accent would read as a link.
- Both: `margin: 0`; invalid attributes are the default, invalid properties throw; no texts.
- The theme's heading keys: the design language's tokens (`--ui-font-size-heading-1` … `-6`,
  `--ui-font-weight-heading`), Mantine's `--mantine-h1-font-size` … and `--mantine-heading-font-weight`, Fluent UI's
  font sizes (`--fontSizeHero800` to `--fontSizeBase300`) and `--fontWeightSemibold`.
- React and Vue: `Heading` (`level`, `size`) and `Text` (`size`, `tone`), their content as children; React's on the
  server only their content.
- Tests: `src/test/components/heading/` (the role in jsdom, the sizes in the browser), `src/test/components/text/`
  (the tones' colors in the browser),
  `src/test/react/typography.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Typography"
  (`src/explorer/components/typography/typography.md`, in the folder "Layout").
