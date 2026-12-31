import type { StoreOperand, StoreOperator, StoreTest, StoreValue } from '../api/index.js';

export type { Answer };
export { all, always, compare, constant, id, never, not, testOf };

/** Yes or no for every row, else what is asked of each. */
type Answer = boolean | StoreTest;

const id: StoreValue = Object.freeze({ kind: 'id' });
const always: StoreTest = Object.freeze({ kind: 'and', tests: [] });
const never: StoreTest = Object.freeze({ kind: 'or', tests: [] });

const constant = (values: readonly unknown[]): StoreOperand => ({ kind: 'constant', values });

const compare = (value: StoreValue, operator: StoreOperator, operand: StoreOperand): StoreTest => ({
  kind: 'compare',
  value,
  operator,
  with: operand,
});

const not = (answer: Answer): Answer => (typeof answer === 'boolean' ? !answer : { kind: 'not', test: answer });

/** An answer as a test. */
const testOf = (answer: Answer): StoreTest => (answer === true ? always : answer === false ? never : answer);

/** Whether all of them hold. */
function all(answers: readonly Answer[]): Answer {
  if (answers.includes(false)) {
    return false;
  }

  const tests = answers
    .filter((each) => typeof each === 'object')
    .flatMap((each) => (each.kind === 'and' ? each.tests : [each]));
  const [first] = tests;

  return first === undefined ? true : tests.length === 1 ? first : { kind: 'and', tests };
}
