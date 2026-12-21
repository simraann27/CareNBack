import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { RADII } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

type TextFieldProps = TextInputProps & {
  label: string;
  helperText?: string;
  isPassword?: boolean;
};

export function TextField({
  label,
  helperText,
  isPassword = false,
  style,
  ...props
}: TextFieldProps) {
  const { colors } = useAppTheme();
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
          },
        ]}
      >
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword ? hidden : false}
          style={[styles.input, { color: colors.text }, style]}
          {...props}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setHidden((prev) => !prev)}
            style={styles.toggleBtn}
          >
            <Text style={[styles.toggleText, { color: colors.primary }]}>
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {helperText ? (
        <Text style={[styles.helper, { color: colors.textMuted }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.sm,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 11,
  },
  toggleBtn: {
    paddingLeft: 10,
    paddingVertical: 6,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
});
