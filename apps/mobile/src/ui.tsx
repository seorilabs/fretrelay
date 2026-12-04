import React, { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { fretsIn, strings, type Cell, type Zone } from "@seorilabs/product-core";
import type { createTranslator } from "./i18n";

export type Translate = ReturnType<typeof createTranslator>;
export const color = {
  paper: "#F6F3E8", white: "#FFFCF2", ink: "#142B25", soft: "#465E50", edge: "#BCC7B9",
  leaf: "#DCE7D8", lime: "#D8EEA6", gold: "#DBA770", rust: "#9D402B", brass: "#B1A374",
};

export function Action({ label, onPress, secondary = false, disabled = false, style }: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, secondary && styles.secondary, disabled && styles.disabled, pressed && styles.pressed, style]}>
    <Text style={[styles.actionText, secondary && styles.secondaryText]}>{label}</Text>
  </Pressable>;
}

export function TextAction({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} accessibilityState={{ disabled }} style={styles.textAction}>
    <Text style={[styles.link, disabled && styles.disabled]}>{label}</Text>
  </Pressable>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <View accessibilityLiveRegion="polite" style={styles.notice}>{children}</View>;
}

export function Fretboard({ zone, selected, leftHanded, errorIndex, onSelect, t }: {
  zone: Zone;
  selected: readonly Cell[];
  leftHanded: boolean;
  errorIndex?: number;
  onSelect: (cell: Cell) => void;
  t: Translate;
}) {
  const frets = fretsIn(zone);
  if (leftHanded) frets.reverse();
  return <View style={styles.board}>
    <View style={styles.boardRow} accessible={false}>
      <View style={styles.stringLabel} />
      {frets.map((fret) => <Text key={fret} style={styles.fretLabel}>{fret}</Text>)}
    </View>
    {strings.map((string) => <View key={string} style={styles.boardRow}>
      <Text style={styles.stringLabel}>{string}</Text>
      {frets.map((fret) => {
        const entries = selected.flatMap((cell, index) => cell.string === string && cell.fret === fret ? [index] : []);
        const marked = entries.length > 0;
        const wrong = errorIndex !== undefined && entries.includes(errorIndex);
        const mark = entries.map((index) => index + 1).join("·");
        const label = t("practice.cell", { string, fret });
        return <Pressable key={fret} accessibilityRole="button"
          accessibilityLabel={marked ? `${label}. ${t("practice.selected", { mark })}` : label}
          onPress={() => onSelect({ string, fret })}
          testID={`string-${string}-fret-${fret}`}
          style={({ pressed }) => [styles.cell, pressed && styles.pressed]}>
          <View pointerEvents="none" style={[styles.stringLine, { height: string > 3 ? 2 : 1 }]} />
          {marked ? <Text style={[styles.mark, wrong && styles.wrongMark]}>{mark}</Text> : null}
        </Pressable>;
      })}
    </View>)}
  </View>;
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper },
  scroll: { width: "100%", maxWidth: 540, alignSelf: "center", flex: 1 },
  content: { paddingHorizontal: 17, paddingTop: 12, paddingBottom: 28, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" },
  brand: { color: color.ink, fontSize: 21, fontWeight: "800", letterSpacing: -0.75 },
  title: { color: color.ink, fontSize: 28, fontWeight: "800", letterSpacing: -0.7 },
  body: { color: color.soft, fontSize: 15, lineHeight: 21 },
  eyebrow: { color: color.soft, fontSize: 13, fontWeight: "700", letterSpacing: 0.35 },
  card: { backgroundColor: color.white, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: color.edge, gap: 9 },
  hero: { backgroundColor: color.ink, borderRadius: 24, padding: 22, gap: 14 },
  heroTitle: { color: color.white, fontSize: 35, lineHeight: 39, fontWeight: "800", letterSpacing: -1.45 },
  heroBody: { color: color.leaf, fontSize: 15, lineHeight: 22 },
  accent: { color: color.lime, fontSize: 14, fontWeight: "800" },
  action: { backgroundColor: color.ink, minHeight: 49, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  actionText: { color: color.white, fontSize: 16, fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: color.leaf, borderColor: color.edge, borderWidth: 1 },
  secondaryText: { color: color.ink },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.78 },
  textAction: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 4, paddingVertical: 4 },
  link: { color: color.ink, fontWeight: "700", fontSize: 14 },
  notice: { backgroundColor: "#F7E6D8", borderLeftWidth: 3, borderColor: color.rust, padding: 12, borderRadius: 8, gap: 4 },
  alertText: { fontSize: 14, color: color.rust, fontWeight: "600" },
  board: { borderRadius: 15, backgroundColor: color.ink, paddingHorizontal: 5, paddingTop: 6, paddingBottom: 8 },
  boardRow: { flexDirection: "row", alignItems: "stretch" },
  stringLabel: { width: 22, color: color.leaf, textAlign: "center", textAlignVertical: "center", alignSelf: "center", fontSize: 12, fontWeight: "600" },
  fretLabel: { flex: 1, minWidth: 0, color: color.gold, fontSize: 12, fontWeight: "700", textAlign: "center", paddingVertical: 4 },
  cell: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center", alignItems: "center", borderRightWidth: 1, borderColor: "#657F6A" },
  stringLine: { position: "absolute", width: "100%", backgroundColor: color.brass, opacity: 0.75 },
  mark: { color: color.ink, backgroundColor: color.lime, fontWeight: "800", fontSize: 13, borderRadius: 50, minWidth: 24, textAlign: "center", paddingHorizontal: 3, paddingVertical: 3 },
  wrongMark: { backgroundColor: "#FFC7AB" },
  steps: { flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" },
  step: { minWidth: 32, borderColor: color.edge, borderWidth: 1, paddingVertical: 4, paddingHorizontal: 5, borderRadius: 7, textAlign: "center", color: color.ink, fontWeight: "800" },
  stepActive: { backgroundColor: color.lime, borderColor: color.ink },
  stepError: { backgroundColor: "#FFE4D5", borderColor: color.rust },
});
