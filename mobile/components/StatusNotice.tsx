import { StyleSheet, Text, View } from 'react-native';
import { RADII } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

type NoticeKind = 'info' | 'success' | 'error' | 'warning';

type StatusNoticeProps = {
  kind?: NoticeKind;
  title?: string;
  message: string;
};

export function StatusNotice({
  kind = 'info',
  title,
  message,
}: StatusNoticeProps) {
  const { colors } = useAppTheme();

  const palette = (() => {
    switch (kind) {
      case 'error':
        return {
          bg: colors.dangerBg,
          border: colors.dangerBorder,
          text: colors.dangerText,
        };
      case 'success':
        return {
          bg: colors.successBg,
          border: colors.successBorder,
          text: colors.successText,
        };
      case 'warning':
        return {
          bg: colors.warningBg,
          border: colors.warningBorder,
          text: colors.warningText,
        };
      case 'info':
      default:
        return {
          bg: colors.surfaceSage,
          border: colors.borderStrong,
          text: colors.text,
        };
    }
  })();

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.box,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      {title ? (
        <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      ) : null}
      <Text style={[styles.message, { color: palette.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: RADII.sm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
  },
});
