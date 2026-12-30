---
title: "Node Helpers"
sidebar:
  label: "≡ Overview"
  order: 0
---

Utility functions for working with node operations.

## Functions

| Function | Description |
|----------|-------------|
| [`isBuffer`](./isbuffer/) | Checks if a value is a Node\.js Buffer instance\. |
| [`isNodeStream`](./isnodestream/) | Checks if a value is a Node\.js stream \(has a `.pipe()` method\)\. |
| [`isSharedArrayBuffer`](./issharedarraybuffer/) | Checks if a value is a `SharedArrayBuffer` instance\. |
| [`readLicenseFiles`](./readlicensefiles/) | Reads the licence texts a package ships \(licence, notice and copyright files, and the `LICENSES` folder of the REUSE co… |
| [`safeReadJsonFile`](./safereadjsonfile/) | Reads a file and parses its contents as JSON, returning `null` \(or a fallback\) on any failure — a missing/unreadable fi… |
| [`serveFolder`](./servefolder/) | Serves the files of a folder over HTTP, for end\-to\-end tests, a link checker, screenshots or a local preview\. |
| [`withTempDir`](./withtempdir/) | Creates a fresh temporary directory under the OS temp root, runs `fn` with its path, and always removes it \(recursively… |
| [`writeFolderAtomic`](./writefolderatomic/) | Writes a whole folder in one step: the files are written aside, next to it, then the folder is moved into place\. |

