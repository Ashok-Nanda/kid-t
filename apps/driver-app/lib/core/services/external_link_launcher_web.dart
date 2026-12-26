import 'dart:js_interop';
import 'dart:js_interop_unsafe';

@JS('globalThis')
external JSObject get _globalThis;

bool openExternalUrl(String url) {
  try {
    _globalThis.callMethodVarArgs<JSAny?>(
      'open'.toJS,
      <JSAny?>[url.toJS, '_blank'.toJS],
    );
    return true;
  } catch (_) {
    return false;
  }
}
