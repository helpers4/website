---
title: "answerWorkerRequests"
sidebar:
  label: "answerWorkerRequests"
description: "The worker's side of requestWorker: calls `handler` with each request posted to the worker, and posts what it returns,…"
version: "3.1.13"
---

The worker's side of requestWorker: calls `handler` with each request posted to the
worker, and posts what it returns, its progress, or the message of the error it throws. Call it
once, at the top level of the worker's script.

A result that cannot be sent (a function, a DOM node) is answered as an error, so the page never
waits for nothing. `requestWorker` starts a worker for one request; a worker you keep can answer
several, but its replies do not say which request they are for: send one at a time.

> Available since v3.1.13

## Import

```ts
import { answerWorkerRequests } from '@helpers4/browser';
// or, from the all-in-one package (same code, one install):
import { answerWorkerRequests } from 'helpers4/browser';
```

## Signature


```ts
answerWorkerRequests<Request, Result, Progress = never>(handler: function, options: AnswerWorkerRequestsOptions<Result>): function
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `handler` | `function` | Does the job\. Gets the request and a function that reports progress\. |
| `options` | `AnswerWorkerRequestsOptions<Result>` | Transferables and cancellation, see AnswerWorkerRequestsOptions |

## Returns

`function` — A function that stops answering

## Examples

### Write the worker of requestWorker

Returns a result, reports progress and turns a thrown error into a rejection on the page.

```ts
// count.js, started with requestWorker('/count.js', 'some text')
answerWorkerRequests<string, number>((text) => text.split(' ').length);
```

## Related Types

### `AnswerWorkerRequestsOptions`

Options of answerWorkerRequests.

```ts
interface AnswerWorkerRequestsOptions<Result> {
  signal?: AbortSignalLike;
  transfer?: function;
}
```

## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/main/helpers/browser/answerWorkerRequests.ts)
