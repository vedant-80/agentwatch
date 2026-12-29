# AgentWatch coding rules

## Function documentation

Every function, method, and React component you write or modify must have a
docstring. Keep it accurate when you change the implementation. This rule
applies throughout the repository, including tests and helper functions.

Use a JSDoc block immediately above the declaration in TypeScript and
JavaScript. In Python, use a triple-quoted docstring inside the function.
Use these four headings in order.

- **Name** — Give the function's name as written in the code. Give anonymous
  callbacks a descriptive name when documenting them.
- **Purpose** — Explain what the function does and any important side effects.
- **Inputs** — List each parameter separately with its name, type and meaning.
  Include optionality, defaults and units where relevant. Write `- None` if
  there are no inputs.
- **Output** — List each output with its type and meaning. For an async
  function, describe the resolved value. For a function that returns nothing,
  write `- None (void)` and describe its effects under Purpose.

### TypeScript example

```ts
/**
 * Name: add
 * Purpose: Add two decimal numbers.
 * Inputs:
 *   - operand1: A number representing the first operand.
 *   - operand2: A number representing the second operand.
 *
 * Output:
 *   - A number representing the sum of operand1 and operand2.
 */
function add(operand1: number, operand2: number): number {
  return operand1 + operand2;
}
```

## Delivery workflow

Work in milestone order. Keep one feature branch per milestone. Open PRs against the preceding branch while it is unmerged. Leave merging to the owner.

For each feature, request separate high-reasoning reviews for refactoring and independent test quality. Verify the result after handoff. Preserve regression cases and observable assertions. Investigate failures instead of loosening expectations. Record decisions in docs/decisions, unresolved questions in docs/open-questions.md and verification links in docs/Development Milestones.md.
