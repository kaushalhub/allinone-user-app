import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../constants/theme';

type Props = {
  title?: string;
  description?: string;
  kicker?: string;
  ctaLabel?: string;
  imageUrl?: string | null;
  targetUrl?: string | null;
  /** When true, banner is full width (default horizontal list item uses fixed width) */
  fullWidth?: boolean;
  /** Edge-to-edge (no side radius) for home hero strip */
  fullBleed?: boolean;
};

export function OfferBanner({
  title = '',
  description = 'Experience premium deep cleaning with verified professionals.',
  kicker = 'LIMITED TIME OFFER',
  ctaLabel = 'Book Now',
  imageUrl,
  targetUrl,
  fullWidth = true,
  fullBleed = false,
}: Props) {
  const openLink = () => {
    if (targetUrl) {
      void Linking.openURL(targetUrl);
    }
  };

  const inner = (
    <>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{description}</Text>
      <Pressable style={styles.cta} onPress={openLink}>
        <Text style={styles.ctaText}>{ctaLabel}</Text>
      </Pressable>
    </>
  );

  if (imageUrl) {
    const wrapStyle = [
      styles.bannerImageWrap,
      fullBleed ? styles.bannerImageBleed : null,
      fullWidth ? null : styles.bannerCompact,
    ];
    const img = (
      <Image
        source={{ uri: imageUrl }}
        style={styles.bannerImageOnly}
        resizeMode="cover"
        accessibilityLabel={title || 'Promotional banner'}
      />
    );
    if (targetUrl) {
      return (
        <Pressable onPress={openLink} style={wrapStyle}>
          {img}
        </Pressable>
      );
    }
    return <View style={wrapStyle}>{img}</View>;
  }

  return (
    <View style={[styles.banner, fullBleed ? styles.bannerSolidBleed : null, fullWidth ? null : styles.bannerCompact]}>
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#0057D2',
    borderRadius: 32,
    padding: 32,
    gap: 8,
    minHeight: 274,
    overflow: 'hidden',
  },
  bannerCompact: {
    width: 320,
    marginRight: 12,
  },
  bannerImageWrap: {
    borderRadius: 32,
    minHeight: 274,
    height: 274,
    overflow: 'hidden',
    width: '100%',
    backgroundColor: 'transparent',
  },
  bannerImageBleed: {
    borderRadius: 0,
  },
  bannerSolidBleed: {
    borderRadius: 0,
  },
  bannerImageOnly: {
    width: '100%',
    height: '100%',
  },
  kicker: {
    color: '#F9F8FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  title: { color: Colors.white, fontSize: 30, fontWeight: '800', lineHeight: 38, maxWidth: 260 },
  desc: { color: 'rgba(249,248,255,0.9)', fontSize: 14, lineHeight: 20, maxWidth: 260 },
  cta: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  ctaText: { color: '#0057D2', fontWeight: '700', fontSize: 16 },
});
