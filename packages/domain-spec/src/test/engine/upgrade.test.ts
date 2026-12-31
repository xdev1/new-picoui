import { describe, expect, it } from 'vitest';

import { changesOf, drop, rename } from '../../main/engine/index.js';
import { defineModel, entity, id, longText, number, text } from '../../main/index.js';
import { domainToJson } from '../../main/wire/index.js';
import { domain } from '../board-manager.js';
import { later, sooner } from './upgrade-domains.js';

describe('the changes from an installed domain', () => {
  const installed = domainToJson(sooner);

  it('are all new without one', () => {
    expect(changesOf(undefined, later.model)).toEqual({
      changes: [{ kind: 'addEntity', entity: 'todo' }, { kind: 'addEntity', entity: 'label' }],
      refused: [],
    });
  });

  it('are none for the same domain', () => {
    expect(changesOf(domainToJson(domain), domain.model)).toEqual({ changes: [], refused: [] });
  });

  it('refuse what is installed and gone, until a step says what became of it', () => {
    expect(changesOf(installed, later.model).refused).toEqual([
      'The entity "task" is installed and no longer in the domain: rename("task", …) or drop("task").',
      'The entity "place" is installed and no longer in the domain: rename("place", …) or drop("place").',
    ]);
    expect(changesOf(installed, later.model, [rename('task', 'todo'), drop('place')]).refused).toEqual([
      '"todo.topic" is installed and no longer in the domain: rename("todo.topic", …) or drop("todo.topic").',
      '"todo.room" is installed and no longer in the domain: rename("todo.room", …) or drop("todo.room").',
      '"todo.place" is installed and no longer in the domain: rename("todo.place", …) or drop("todo.place").',
    ]);
  });

  it('have the entities first, then the fields, then what is new', () => {
    const steps = [
      rename('todo.topic', 'subject'),
      drop('todo.room'),
      drop('todo.place'),
      rename('task', 'todo'),
      drop('place'),
    ];
    const { changes, refused } = changesOf(installed, later.model, steps);

    expect(refused).toEqual([]);
    expect(changes).toEqual([
      { kind: 'renameEntity', from: 'task', to: 'todo' },
      { kind: 'dropEntity', entity: 'place' },
      { kind: 'renameField', entity: 'todo', from: 'topic', to: 'subject', installed: expect.anything() },
      { kind: 'dropField', entity: 'todo', field: 'room', installed: expect.objectContaining({ kind: 'text' }) },
      { kind: 'dropField', entity: 'todo', field: 'place', installed: expect.objectContaining({ kind: 'belongsTo' }) },
      { kind: 'addField', entity: 'todo', field: 'points' },
      { kind: 'addEntity', entity: 'label' },
    ]);
  });

  it('leave a step alone whose name is not installed, or still in the domain', () => {
    const steps = [rename('task', 'todo'), drop('place'), rename('todo.topic', 'subject'), drop('todo.room')];
    const again = changesOf(domainToJson(later), later.model, [...steps, drop('todo.subject'), drop('label')]);

    expect(again).toEqual({ changes: [], refused: [] });
  });

  it('refuse a field whose values are kept in another form, also a renamed one', () => {
    const TaskId = id('task');
    const model = defineModel([
      entity(TaskId, { fields: { title: text(), topic: number(), size: longText(), note: text() } }),
      entity(id('place'), { fields: { name: text() } }),
    ]);

    expect(changesOf(installed, model, [rename('task.room', 'size'), drop('task.done'), drop('task.place')]).refused)
      .toEqual([
        '"task.topic" was a text and is a number now: its values cannot be kept.',
      ]);
    expect(changesOf(installed, model, [rename('task.room', 'topic')]).refused).toContain(
      'rename("task.room", "topic"): "topic" is no new field of "task".',
    );
  });

  it('are refused as a whole where the installed form is another one, or not told', () => {
    const { format, ...without } = installed;

    expect(format).toBe(1);
    expect(changesOf({ ...installed, format: 2 }, later.model)).toEqual({
      changes: [],
      refused: ['The installed domain has the format 2; this version reads 1.'],
    });
    expect(changesOf(without as never, later.model).refused).toEqual([
      'The installed domain has no format; this version reads 1.',
    ]);
  });

  it('take no step that names neither an entity nor a field', () => {
    expect(() => drop('a.b.c')).toThrow('A step names an entity');
    expect(() => rename('task.topic', 'task.subject')).toThrow('The new name is a name alone');
  });
});
