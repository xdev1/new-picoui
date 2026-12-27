# Timeline

What happened, entry by entry, each a marker on one line from top to bottom: a record's history, the steps of an order,
an activity feed.

## Live demo

```html live
<ui-timeline label="History of the order">
  <ui-timeline-item heading="Order placed" time="Dec 21, 9:12 AM">Three items, paid by card.</ui-timeline-item>
  <ui-timeline-item heading="Payment received" time="Dec 21, 9:13 AM" tone="success"></ui-timeline-item>
  <ui-timeline-item heading="Delivery delayed" time="Yesterday" tone="warning">
    The carrier expects it two days later.
  </ui-timeline-item>
  <ui-timeline-item heading="Order shipped" time="2 hours ago" tone="info">Handed to the carrier.</ui-timeline-item>
</ui-timeline>
```

## When to use

- The history of a record: who changed what, and when.
- The steps something went through: an order, a deployment, an application.
- An activity feed.

When not:

- Entries to choose from, with their content beside them: a [list with detail](#list-detail).
- Events on days and hours: an [event calendar](#event-calendar).
- Rows to sort, filter and page through: a [data table](#data-table).

## Features

- **Entries**: a heading and any content. See [Entries](#timeline/entries).
- **Time**: when it was, in the app's words. See [Time](#timeline/time).
- **Tones**: the marker's color. See [Tones](#timeline/tones).
- **Icons**: an icon or a small avatar as the marker. See [Icons](#timeline/icons).

## Good to know

- The order is the app's: the newest first or last.
- It formats no dates: the `time` is a text.
- The color alone says nothing to a screen reader: say it in the heading.
