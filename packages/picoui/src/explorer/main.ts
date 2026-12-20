// Inter, the font the default theme names first (the files are part of the build, no font service is asked).
import '@fontsource-variable/inter';
// The design language first, so the explorer's own CSS comes after it.
import './ui/ui.css';
import { UiExplorer } from './ui-explorer.js';

customElements.define('ui-explorer', UiExplorer);
