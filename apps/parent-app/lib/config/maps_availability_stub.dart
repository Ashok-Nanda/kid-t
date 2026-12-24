/// On non-web targets (Android/iOS/headless VM tests), GoogleMap is available
/// unless explicitly disabled by a test flag.
bool get isGoogleMapsWebSdkReady => true;
