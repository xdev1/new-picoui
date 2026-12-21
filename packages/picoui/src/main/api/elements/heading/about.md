# The heading and the text

- `HeadingElement` (`<ui-heading>`): a heading of the page's outline. `level` (1 to 6, `2` by default, reflected): its
  level for assistive tech (`role="heading"` and `aria-level` of its internals: no `<h1>` in a shadow root, no
  attributes on the host) and its size, the theme's `heading1FontSize` … `heading6FontSize`, in its
  `headingFontWeight`, line height `1.3`. Its text in the default slot. No `size` apart from the level until a page needs
  one.
- `TextElement` (`<ui-text>`): a text, a block like a paragraph. `size` (`TextSize`: `small`, `medium` the default,
  `large`; reflected): the theme's `smallFontSize`, `fontSize`, `largeFontSize`, line height `1.5`. Its content in the
  default slot (links, emphasis). No tone, no line clamp until a page needs them.
- Both: the theme's `textColor`, `margin: 0`; invalid attributes are the default, invalid properties throw; no texts.
- The theme's heading keys: the design language's tokens (`--ui-font-size-heading-1` … `-6`,
  `--ui-font-weight-heading`), Mantine's `--mantine-h1-font-size` … and `--mantine-heading-font-weight`, Fluent UI's
  font sizes (`--fontSizeHero800` to `--fontSizeBase300`) and `--fontWeightSemibold`.
- React and Vue: `Heading` (`level`) and `Text` (`size`), their content as children; React's on the server only their
  content.
- Tests: `src/test/components/heading/` (the role in jsdom, the sizes in the browser), `src/test/components/text/`,
  `src/test/react/typography.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Typography"
  (`src/explorer/components/typography/typography.md`, in the folder "Layout").
