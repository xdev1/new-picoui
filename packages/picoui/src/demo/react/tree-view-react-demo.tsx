import { useState } from 'react';

import { AppRoot, Button, TreeView } from '../../main/react/index.js';
import { FOLDER_IDS, FOLDERS } from '../tree-view/data.js';
import { reactRootElement } from './react-root-element.js';

export { TreeViewReactDemo };

function Tree() {
  const [selected, setSelected] = useState('logos');
  const [expanded, setExpanded] = useState<readonly string[]>(['share', 'marketing', 'brand']);
  const [result, setResult] = useState('Nothing happened yet');

  return (
    <>
      <p className="ui-note">
        <code>TreeView</code>: the tree with its <code>selected</code> node and its <code>expanded</code>{' '}
        nodes as state (<code>onSelect</code>, <code>onToggle</code>); left out, the element keeps them itself.
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <Button type="button" size="small" onClick={() => setExpanded(FOLDER_IDS)}>Expand all</Button>
        <Button type="button" size="small" onClick={() => setExpanded([])}>Collapse all</Button>
      </form>
      <div className="tree-view-demo__frame">
        <TreeView
          nodes={FOLDERS}
          label="Folders"
          selected={selected}
          expanded={expanded}
          onSelect={(id) => {
            setSelected(id);
            setResult(`select: ${id}`);
          }}
          onToggle={(ids) => {
            setExpanded(ids);
            setResult(`toggle: ${ids.join(', ') || 'none expanded'}`);
          }}
        />
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Tree view": the Vanilla side's tree as `TreeView`, controlled.
const TreeViewReactDemo = reactRootElement(() => (
  <AppRoot>
    <Tree />
  </AppRoot>
));
