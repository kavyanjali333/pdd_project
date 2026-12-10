import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

function isoToEmoji(code) {
  const upper = String(code || 'US').toUpperCase();
  if (upper.length !== 2) return '🌍';
  return String.fromCodePoint(...[...upper].map((c) => 127397 + c.charCodeAt(0)));
}

export default function CountryFlagBadge({ isoCode = 'US', size = 40 }) {
  const [failed, setFailed] = useState(false);
  const code = String(isoCode || 'US').toLowerCase();
  const height = Math.round(size * 0.68);

  if (failed) {
    return (
      <View style={[styles.fallback, { width: size, height }]}>
        <Text style={styles.emoji}>{isoToEmoji(code)}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: `https://flagcdn.com/w80/${code}.png` }}
      onError={() => setFailed(true)}
      style={[styles.image, { width: size, height }]}
      resizeMode="cover"
    />
  );
}

const styles = StyleSheet.create({
  image: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.slate100,
  },
  fallback: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.sky50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 16,
  },
});
