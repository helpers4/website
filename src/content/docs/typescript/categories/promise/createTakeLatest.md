---
title: "createTakeLatest"
sidebar:
  label: "createTakeLatest"
description: "Creates a runner that keeps only the answer of the newest call: for a search as you type, a preview or a page load, whe…"
version: "3.1.13"
---

Creates a runner that keeps only the answer of the newest call: for a search as you type, a
preview or a page load, where an old, slower answer must not replace a newer one.

All tasks run (nothing is queued, see createMutex for that, nor delayed, see
`debounce`): a task that can stop early does it with LatestCall.onStale.

> Available since v3.1.13

## Import

```ts
import { createTakeLatest } from '@helpers4/promise';
// or, from the all-in-one package (same code, one install):
import { createTakeLatest } from 'helpers4/promise';
```

## Signature


```ts
createTakeLatest(): TakeLatest
```

## Returns

`TakeLatest` — A TakeLatest

## Examples

### Ignore an old answer that arrives late

The first search is slower than the second one: its answer is dropped.

```ts
const search = createTakeLatest();
const first = search.run(() => wait(20, 'results for "a"'));
const second = search.run(() => wait(5, 'results for "ab"'));
await first // => { latest: false }
await second // => { latest: true, value: 'results for "ab"' }
```

### Stop the work of a replaced call

`onStale` runs as soon as a newer call starts, or on `cancel()`.

```ts
await search.run(({ onStale }) => {
  const controller = new AbortController();
  onStale(() => controller.abort());
  return fetch(url, { signal: controller.signal });
});
```

## Related Types

### `LatestCall`

What a task given to TakeLatest knows about its own call.

```ts
interface LatestCall {
  isLatest(): boolean;
  onStale(listener: function): void;
}
```

### `TakeLatest`

A runner created by createTakeLatest.

```ts
interface TakeLatest {
  cancel(): void;
  run<T>(task: function): Promise<LatestResult<T>>;
}
```

### `LatestResult`

How a call ended: with its value, or replaced by a newer one.

```ts
type LatestResult<T> = { latest: true; value: T } | { latest: false }
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/promise/createTakeLatest.ts)
