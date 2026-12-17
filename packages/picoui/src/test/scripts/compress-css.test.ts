import { parseSync } from 'vite';
import { describe, expect, it } from 'vitest';

import { compressCss, compressCssSources } from '../../../scripts/compress-css.js';

describe('compressCss', () => {
  it('takes out the comments and the indentation', () => {
    expect(
      compressCss([
        '\n  /* It\'s a "note". */\n  .a > .b {\n    color: red;\n\n    &:hover { margin: 0  1px; }\n  }\n',
      ]),
    )
      .toEqual([' .a > .b{color: red;&:hover{margin: 0 1px;}}']);
  });

  it('keeps the spaces that mean something', () => {
    expect(compressCss(['.a :hover, .b /* c */ .d { width: calc(1px + 2px); }']))
      .toEqual(['.a :hover, .b .d{width: calc(1px + 2px);}']);
  });

  it('keeps strings and addresses as they are', () => {
    const css = `a{content: "/* no  comment */ { ; }";b: '  ';c: url(data:x;a/*b*/  c)}`;

    expect(compressCss([css])).toEqual([css]);
  });

  it('keeps the pieces around the values of a template', () => {
    expect(compressCss(['a { b: ', ' 1px;  ', ' }'])).toEqual(['a{b: ', ' 1px;', '}']);
    expect(() => compressCss(['a { /* ', ' */ }'])).toThrow('${…}');
  });
});

describe('compressCssSources', () => {
  const compress = (code: string) => compressCssSources(code, (source) => parseSync('a.ts', source).program);

  it('changes the marked templates only, also one inside a value of another', () => {
    const code = [
      '// css`',
      'const a: string = /* css */ `',
      '  .a {  ${x ? /* css */ `b:  c;` : `d:  e`}  }',
      '`;',
      'const b = css`  .b  { }`;',
      'const c = `',
      '  text  `;',
    ].join('\n');

    expect(compress(code)).toBe([
      '// css`',
      'const a: string = /* css */ ` .a{${x ? /* css */ `b: c;` : `d:  e`}}`;',
      'const b = css` .b{}`;',
      'const c = `',
      '  text  `;',
    ].join('\n'));
  });
});
