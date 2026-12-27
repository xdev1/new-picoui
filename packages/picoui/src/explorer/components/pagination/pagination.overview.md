# Pagination

The pages of a list too long for one: previous, the page numbers, next. Optionally with the range of the items
shown and a menu of the page sizes. The data table's footer is this element.

## Live demo

```html live
<ui-pagination page="3" page-size="25" total="1370" show-range></ui-pagination>
```

```ts live
import 'picoui/pagination';

document.querySelector('ui-pagination')!.pageSizeOptions = [10, 25, 50];
```

## When to use

- Below a list, a grid of cards or search results that the app shows page by page.
- Wherever the app pages itself: the element only needs the page, the page size and the total.

When not:

- Rows in a table: the [data table](#data-table) has its pagination built in.
- A few views to switch between: [tabs](#tabs).

## Features

- **Pages**: a button per page, with gaps where there are many. See [Pages](#pagination/pages).
- **The choice**: an event with the page and the page size. See [Following the choice](#pagination/following-the-choice).
- **Range and page size**: "26-50 of 1,370" and "25 per page". See
  [Range and page size](#pagination/range-and-page-size).
- **Compact and minimal**: "3 of 14", or only the arrows. See [Compact and minimal](#pagination/compact-and-minimal).
- **Loading**: the chosen page is marked while the app loads it. See [Loading a page](#pagination/loading-a-page).

## Keyboard

| Key          | What it does                                                 |
| ------------ | ------------------------------------------------------------ |
| Tab          | To the next button: previous, each page, next, the page size |
| Enter, Space | Goes to the page; opens the menu of the page sizes           |

## Good to know

- It takes its width from its container: where it is narrower than `28em`, "3 of 14" replaces the numbers.
  A `minimal` one is only as wide as its content.
- The pages keep their width while paging: every number has the room of the largest.
- An app that loads a page before showing it cancels `change` and sets `page` once the items are there.
