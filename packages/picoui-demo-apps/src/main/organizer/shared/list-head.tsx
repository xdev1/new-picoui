import type { ReactNode } from 'react';

import { TextField } from 'picoui/react';

import { appIcons } from './icons.js';

export { ListHead };

type ListHeadProps = {
  title: string;
  /** How many entries the list has, e.g. "7 messages", or its pagination. */
  count: ReactNode;
  /** What the search is for, e.g. "Search messages". */
  searchLabel: string;
  /** The searched text. */
  text: string;
  onTextChange: (text: string) => void;
  /** More below the search, e.g. a filter. */
  children?: ReactNode;
};

// What stays above a list: its name, the number of its entries, the search.
function ListHead({ title, count, searchLabel, text, onTextChange, children }: ListHeadProps) {
  return (
    <div className="organizer__list-head">
      <div className="organizer__row">
        <h2 className="organizer__title">{title}</h2>
        {typeof count === 'string' ? <span className="organizer__count">{count}</span> : count}
      </div>
      <TextField
        className="organizer__unlabeled"
        label={searchLabel}
        placeholder={searchLabel}
        clearable
        startContent={<span className="organizer__search-icon">{appIcons.search}</span>}
        value={text}
        onChange={onTextChange}
      />
      {children}
    </div>
  );
}
