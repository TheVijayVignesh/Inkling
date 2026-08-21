# Source and verification

Upstream: [Multer issue #814](https://github.com/expressjs/multer/issues/814), fixed by [PR #1124](https://github.com/expressjs/multer/pull/1124), merged commit `95aef4c407a2da0108bf6328986dcd6bb20d300a`. Snapshot parent: `f8e759fd8b0bc6b3cbf2367846ae7f87d161a3f5`. Multer is MIT licensed; the original `files/LICENSE` and copyright notice are preserved.

The reporter found that request-local context disappeared after multipart uploads, while ordinary request handlers retained it. The merged fix creates a Node `AsyncResource` for each middleware invocation and invokes downstream callbacks inside that resource's scope. It forwards the error argument through `runInAsyncScope`.

The snapshot keeps original paths for the public middleware setup, stream parser path, storage engines, helper modules, package metadata, and the upstream file-upload tests and fixture. It contains 16 files. No runtime source was adapted. The regression test `test/functionality.js` was added by the fixing PR and uses `AsyncLocalStorage` with the retained `test/files/small0.dat` fixture.

Trace: `Multer.prototype.single` → `_makeMiddleware` → `makeMiddleware` → `multerMiddleware` → `indicateDone` → `done`. The multipart parser's `close` event marks input as finished, then the completion helper invokes the downstream callback.

Rubric evidence (paths relative to `files/`): root-cause points rc1–rc3 are grounded in `lib/make-middleware.js` lines 40–82 and 252–259, where stream-event completion eventually calls the original downstream callback. Fix points fx1–fx3 are shown by the upstream diff at the start of `multerMiddleware`: create the async resource, route callbacks through `runInAsyncScope`, and pass the error value to the original callback. Regression points rt1–rt3 are in `test/functionality.js` lines 138–159; they exercise the upload inside a request-local context and assert that the value remains available afterward.
