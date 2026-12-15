import React from 'react';
import {
  Pressable,
  Text,
  View,
  TextInput,
  Platform,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  type TextInputProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
type SFSymbol = string;
import { Icon } from './device';
import { Logo } from './Logo';

export const light = {
  bg: '#ffffff',
  ink: '#09090b',
  text: '#171719',
  secondary: '#525256',
  placeholder: '#64646a',
  faint: '#f5f5f7',
  field: '#eeeef0',
  line: '#dcdce0',
  red: '#bd2029',
  dim: '#85858c',
  accent: '#09090b',
};
export const dark = {
  bg: '#101012',
  ink: '#ffffff',
  text: '#f9f9fa',
  secondary: '#c2c2c7',
  placeholder: '#b8b8bf',
  faint: '#1b1b1e',
  field: '#29292d',
  line: '#39393e',
  red: '#ff746d',
  dim: '#9f9fa7',
  accent: '#fafafa',
};
export const usePalette = () => (useColorScheme() === 'dark' ? dark : light);
export const s = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  edge: { paddingHorizontal: 18 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 42, fontWeight: '700', letterSpacing: -1.3 },
  h2: { fontSize: 22, fontWeight: '700', letterSpacing: -0.45 },
  name: { fontSize: 19, letterSpacing: -0.38, fontWeight: '700' },
  body: { fontSize: 17, letterSpacing: -0.22 },
  sub: { fontSize: 16, letterSpacing: -0.14 },
  hint: { fontSize: 15, lineHeight: 21 },
  tiny: { fontSize: 14, fontWeight: '500' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 53,
    paddingHorizontal: 17,
    paddingVertical: 13,
    borderRadius: 16,
    gap: 9,
  },
  actionBar: { paddingTop: 10, paddingBottom: 16, paddingHorizontal: 18 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  group: { borderRadius: 15, paddingHorizontal: 15 },
  item: { minHeight: 55, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', gap: 12 },
  icon: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
export const touch = ({ pressed }: { pressed: boolean }) => ({ opacity: pressed ? 0.48 : 1 });
export function IconButton({
  label,
  name,
  onPress,
  round = false,
  disabled = false,
  size = 21,
  heavy = false,
  style,
}: {
  label: string;
  name: SFSymbol;
  onPress: () => void;
  round?: boolean;
  disabled?: boolean;
  size?: number;
  heavy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={(state) => [s.icon, touch(state), style]}
    >
      <View
        style={[
          s.center,
          round && { width: 39, height: 39, borderRadius: 20, backgroundColor: c.field },
        ]}
      >
        <Icon name={name} size={size} color={disabled ? c.dim : c.ink} heavy={heavy} />
      </View>
    </Pressable>
  );
}
export function Button({
  label,
  icon,
  onPress,
  disabled = false,
}: {
  label: string;
  icon?: SFSymbol;
  onPress: () => void;
  disabled?: boolean;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(state) => [s.cta, { backgroundColor: disabled ? c.dim : c.accent }, touch(state)]}
    >
      {icon && <Icon name={icon} color={c.bg} size={20} heavy />}
      <Text style={{ fontWeight: '700', fontSize: 19, color: c.bg, flexShrink: 1, textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}
export function TextButton({
  label,
  onPress,
  danger = false,
  bold = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  bold?: boolean;
  disabled?: boolean;
}) {
  const c = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      style={(state) => [{ minHeight: 44, minWidth: 44, paddingHorizontal: 12 }, s.center, touch(state)]}
      onPress={onPress}
    >
      <Text
        style={[
          s.body,
          { color: disabled ? c.dim : danger ? c.red : c.ink, fontWeight: bold ? '600' : '400' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Page({ children }: { children: React.ReactNode }) {
  const c = usePalette(),
    inset = useSafeAreaInsets();
  return <View style={[s.flex, { backgroundColor: c.bg, paddingTop: inset.top }]}>{children}</View>;
}
export function Brand({ right }: { right?: React.ReactNode }) {
  const c = usePalette();
  const { width, fontScale } = useWindowDimensions();
  const small = width / fontScale < 350;
  return (
    <View style={[s.between, { paddingTop: 6, paddingBottom: 10 }]}>
      <View style={[s.row, { flexShrink: 1, gap: small ? 8 : 11 }]}>
        <Logo color={c.ink} size={small ? 38 : 47} />
        <Text
          allowFontScaling={false}
          style={{
            fontFamily: Platform.OS === 'web' ? 'Georgia, "Times New Roman", serif' : 'Georgia-Bold',
            fontWeight: Platform.OS === 'web' ? '700' : undefined,
            fontSize: small ? 18 : 22,
            letterSpacing: -0.7,
            color: c.ink,
          }}
        >
          AV Barber Shop
        </Text>
      </View>
      {right}
    </View>
  );
}
export function Title({ children }: { children: string }) {
  const c = usePalette();
  return (
    <Text accessibilityRole="header" style={[s.title, { color: c.ink }]}>
      {children}
    </Text>
  );
}
export function Search({
  value,
  change,
  placeholder = 'Cerca cliente',
  focus = false,
}: {
  value: string;
  change: (v: string) => void;
  placeholder?: string;
  focus?: boolean;
}) {
  const c = usePalette();
  return (
    <View
      style={[
        s.row,
        {
          paddingLeft: 12,
          paddingRight: 4,
          gap: 9,
          backgroundColor: c.field,
          borderRadius: 12,
          minHeight: 45,
        },
      ]}
    >
      <Icon name="magnifyingglass" size={18} color={c.secondary} />
      <TextInput
        value={value}
        onChangeText={change}
        placeholder={placeholder}
        autoFocus={focus}
        placeholderTextColor={c.placeholder}
        selectionColor={c.ink}
        accessibilityLabel={placeholder}
        clearButtonMode="never"
        autoCorrect={false}
        returnKeyType="search"
        autoCapitalize="words"
        style={[s.flex, s.body, { paddingVertical: 10, color: c.ink, minHeight: 44 }]}
      />
      {!!value && (
        <IconButton
          name="xmark.circle.fill"
          label="Cancella ricerca"
          size={18}
          onPress={() => change('')}
        />
      )}
    </View>
  );
}
export function Empty({
  icon,
  title,
  body,
  action,
}: {
  icon: SFSymbol;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  const c = usePalette();
  return (
    <View style={[s.center, { gap: 9, paddingVertical: 32, paddingHorizontal: 12, flexGrow: 1 }]}>
      <View style={{ marginBottom: 4 }}>
        <Icon name={icon} size={39} color={c.secondary} />
      </View>
      <Text style={[s.name, { color: c.ink, textAlign: 'center' }]}>{title}</Text>
      <Text style={[s.sub, { color: c.secondary, lineHeight: 22, textAlign: 'center', maxWidth: 302 }]}>
        {body}
      </Text>
      {action}
    </View>
  );
}
export function Field({ label, helper, ...input }: { label: string; helper?: string } & TextInputProps) {
  const c = usePalette();
  return (
    <View style={{ gap: 7 }}>
      <Text style={[s.sub, { color: c.text, fontWeight: '600' }]}>{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={c.placeholder}
        selectionColor={c.ink}
        style={[
          s.body,
          {
            color: c.text,
            backgroundColor: c.field,
            borderRadius: 12,
            paddingHorizontal: 13,
            paddingVertical: 12,
            minHeight: input.multiline ? 76 : 48,
            textAlignVertical: input.multiline ? 'top' : 'center',
          },
          input.style,
        ]}
      />
      {helper && <Text style={[s.hint, { color: c.secondary }]}>{helper}</Text>}
    </View>
  );
}
export function RowAction({
  name,
  title,
  onPress,
  disabled,
  danger = false,
}: {
  name: SFSymbol;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const c = usePalette();
  const color = disabled ? c.dim : danger ? c.red : c.text;
  return (
    <Pressable
      style={(state) => [s.item, touch(state)]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
    >
      <Icon name={name} size={20} color={color} />
      <Text style={[s.body, s.flex, { color }]}>{title}</Text>
      {!danger && <Icon name="chevron.right" size={14} color={c.secondary} heavy />}
    </Pressable>
  );
}
export function Line() {
  const c = usePalette();
  return <View style={[s.line, { borderColor: c.line }]} />;
}

