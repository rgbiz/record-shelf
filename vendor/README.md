# vendor/

Outside code, copied in once and never changed. Nothing here is installed or updated by a tool: no npm, no build step.
Each folder is named for the exact version it holds and keeps its license.

| Folder | What it does | Where it came from | License |
|---|---|---|---|
| `quagga2-1.14.1/` | Reads record barcodes from the camera in shopping mode, only on browsers without their own barcode reader (iPhone Safari). Android Chrome never loads it. | `@ericblade/quagga2` 1.14.1, `dist/quagga.min.js` from the npm registry tarball (integrity sha512-zTkoJTiL4zY0dnAggtdeH0InEI9TlZgUTx0qWc5raSD64B7NQ+O2V9vAfZ4b9g2FkD1L4rQQVUPJnuy36cjTFw==) | MIT, see its `LICENSE` |

To replace a file, add a new folder for the new version, point the code at it, and delete the old folder in the same change.
