---
title: "codeBlock"
sidebar:
  label: "codeBlock"
description: "Writes a text as a fenced Markdown code block that the text itself cannot close: the fence is longer than any run of ba…"
version: "3.1.13"
---

Writes a text as a fenced Markdown code block that the text itself cannot close: the fence is
longer than any run of backticks it holds. Use it for logs, generated code or a diff in a
comment, a release note or a prompt.

> Available since v3.1.13

## Import

```ts
import { codeBlock } from '@helpers4/markdown';
// or, from the all-in-one package (same code, one install):
import { codeBlock } from 'helpers4/markdown';
```

## Signature


```ts
codeBlock(code: string, language: string): string
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `code` | `string` | The content, shown as it is\. One line break at its end is not doubled\. |
| `language` | `string` | The language after the opening fence, a single word \(`'ts'`, `'json'`\): spaces   and backticks are left out |

## Returns

`string` — The block, ending with a line break

## Examples

### Put code in a comment

Fences the code, with its language for the colors.

```ts
codeBlock('const a = 1;', 'ts')
// => '```ts\nconst a = 1;\n```\n'
```

### Quote Markdown that has code blocks

The fence is made longer than the ones in the text, so the text cannot close it.

```ts
codeBlock('```\nnested\n```')
// => '````\n```\nnested\n```\n````\n'
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/markdown/codeBlock.ts)
