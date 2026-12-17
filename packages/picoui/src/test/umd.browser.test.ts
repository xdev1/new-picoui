import { expect, it, onTestFinished, vi } from 'vitest';

// The built file: `npm run test:browser` builds it first.
import umdSource from '../../dist/picoui.umd.js?raw';

// A page's own script, as an app without a bundler writes it.
const pageScript = `
  const dialogs = picoui.createDialogsController();
  document.querySelector('ui-button').addEventListener('click', () => dialogs.info({ content: 'Ready.' }));
  document.querySelector('ui-app-root').theme = picoui.createUiTheme({ borderRadius: '9px' });
`;

function runScript(source: string): void {
  const script = document.createElement('script');

  script.textContent = source;
  document.head.append(script);
}

it('registers every element and is the global `picoui`, by a plain script', async () => {
  const onError = vi.fn();

  window.addEventListener('error', onError);
  onTestFinished(() => window.removeEventListener('error', onError));
  document.body.innerHTML = `
    <ui-app-root>
      <form><ui-text-field name="city" label="City" value="Berlin"></ui-text-field></form>
      <ui-button>Show</ui-button>
    </ui-app-root>
  `;
  expect(customElements.get('ui-text-field')).toBeUndefined();

  runScript(umdSource);
  runScript(pageScript);

  expect(document.querySelector(':not(:defined)')).toBeNull();
  expect(new FormData(document.querySelector('form')!).get('city')).toBe('Berlin');

  const globals = (window as unknown as { picoui: Readonly<Record<string, unknown>> }).picoui;

  for (
    const name of [
      'createDialogsController',
      'createToastsController',
      'createMenu',
      'createDatePicker',
      'createDataTableController',
      'createFileUploadClass',
      'createUiTheme',
      'createFluentTheme',
      'createMantineTheme',
      'TextFieldElement',
    ]
  ) {
    expect(globals[name], name).toBeTypeOf('function');
  }

  document.querySelector<HTMLElement>('ui-button')!.click();
  await vi.waitFor(() => expect(document.body.innerText).toContain('Ready.'));
  expect(onError).not.toHaveBeenCalled();
});
