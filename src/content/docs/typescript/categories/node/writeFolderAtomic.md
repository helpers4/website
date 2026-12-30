---
title: "writeFolderAtomic"
sidebar:
  label: "writeFolderAtomic"
description: "Writes a whole folder in one step: the files are written aside, next to it, then the folder is moved into place."
version: "3.1.13"
---

Writes a whole folder in one step: the files are written aside, next to it, then the folder is
moved into place. A program that is stopped half-way, or two that write the same folder at once,
never leave it with some of its files missing. Made for caches and generated output.

With `overwrite`, the old folder is moved away just before the new one takes its place, and is
put back if that fails: for that instant, there is no folder.

> Available since v3.1.13

## Import

```ts
import { writeFolderAtomic } from '@helpers4/node';
// or, from the all-in-one package (same code, one install):
import { writeFolderAtomic } from 'helpers4/node';
```

## Signature


```ts
writeFolderAtomic(dir: string, files: Iterable<readonly [string, string | Uint8Array<ArrayBufferLike>]>, options: WriteFolderAtomicOptions): Promise<boolean>
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `dir` | `string` | The folder to create\. Its parents are created too\. |
| `files` | `Iterable<readonly [string, string \| Uint8Array<ArrayBufferLike>]>` | The files, by path inside the folder \(a `Map`, or `Object.entries(...)`\) |
| `options` | `WriteFolderAtomicOptions` | See WriteFolderAtomicOptions |

## Returns

`Promise<boolean>` — `true` if the folder was written, `false` if it already existed with files in it and was
  left as it is

## Examples

### Fill a cache folder that several programs share

The folder is there with all its files, or not at all. The first one to finish wins.

```ts
const files = new Map([['index.json', '{}'], ['layers/0.svg', '<svg/>']]);
await writeFolderAtomic('cache/3f2a', files) // => true
await writeFolderAtomic('cache/3f2a', files) // => false, it is there already
```

## Related Types

### `WriteFolderAtomicOptions`

Options of writeFolderAtomic.

```ts
interface WriteFolderAtomicOptions {
  overwrite?: boolean;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/node/writeFolderAtomic.ts)
