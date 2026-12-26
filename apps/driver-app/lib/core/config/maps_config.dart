import 'package:google_maps_flutter/google_maps_flutter.dart';

/// Key-ready Google Maps configuration for Kid T Auto Driver App.
///
/// Never commit real API keys to Git. Pass your key at build/run time:
///   flutter run --dart-define=GOOGLE_MAPS_API_KEY=your_key_here
/// or place `GOOGLE_MAPS_API_KEY=your_key_here` in `android/local.properties`.
class MapsConfig {
  const MapsConfig._();

  static const String _placeholder = 'YOUR_GOOGLE_MAPS_API_KEY';

  static const String apiKey = String.fromEnvironment(
    'GOOGLE_MAPS_API_KEY',
    defaultValue: _placeholder,
  );

  /// True only when a non-placeholder Google Maps API key has been provided.
  static bool get hasGoogleMapsKey =>
      apiKey.trim().isNotEmpty && apiKey.trim() != _placeholder;

  /// Default initial camera target (Bengaluru center) used until GPS lock.
  static const LatLng defaultCenter = LatLng(12.9762, 77.5991);

  static const double defaultZoom = 14.5;
}
