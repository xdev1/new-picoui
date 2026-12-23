// Inter, the font the default theme names first (the files are part of the build, no font service is asked).
import '@fontsource-variable/inter';
import { CodeBlock } from './code-block.js';
import { UiExplorer } from './ui-explorer.js';

customElements.define('ui-code-block', CodeBlock);
customElements.define('ui-explorer', UiExplorer);
