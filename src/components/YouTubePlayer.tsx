import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { COLORS, RADIUS } from '../theme/colors';
import { getYoutubeWatchUrl } from '../utils/format';

interface YouTubePlayerProps {
  youtubeId: string;
}

export function YouTubePlayer({ youtubeId }: YouTubePlayerProps) {
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?playsinline=1&rel=0&modestbranding=1&autoplay=0`;

  const htmlContent = useMemo(
    () => `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <meta name="referrer" content="strict-origin-when-cross-origin" />
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            html, body { width: 100%; height: 100%; background: #000000; overflow: hidden; }
            iframe { width: 100%; height: 100%; border: 0; display: block; }
          </style>
        </head>
        <body>
          <iframe
            src="${embedUrl}"
            title="VibeTube Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
        </body>
      </html>
    `,
    [embedUrl]
  );

  const handleOpenExternal = () => {
    Linking.openURL(getYoutubeWatchUrl(youtubeId));
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        {React.createElement('iframe', {
          src: embedUrl,
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
          },
          allow:
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
          allowFullScreen: true,
          title: 'VibeTube YouTube Player',
        })}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!hasError ? (
        <WebView
          key={youtubeId}
          source={{ html: htmlContent, baseUrl: 'https://www.youtube.com' }}
          style={styles.webview}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setHasError(true);
          }}
        />
      ) : (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={38} color={COLORS.primary} />
          <Text style={styles.errorTitle}>Không thể tải trình phát nhúng</Text>
          <Text style={styles.errorSub}>
            Kiểm tra kết nối mạng hoặc mở trực tiếp trên YouTube.
          </Text>
          <Pressable style={styles.retryBtn} onPress={handleOpenExternal}>
            <Ionicons name="logo-youtube" size={18} color={COLORS.white} />
            <Text style={styles.retryBtnText}>Mở trên YouTube</Text>
          </Pressable>
        </View>
      )}

      {loading && !hasError && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Đang tải video YouTube...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    position: 'relative',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  errorTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  errorSub: {
    color: '#CCCCCC',
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  retryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
