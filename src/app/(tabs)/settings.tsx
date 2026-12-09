import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { alpha, C, R, S } from '@/constants/theme';
import { confirm } from '@/lib/confirm';
import { playComplete } from '@/lib/feedback';
import { cancelAllReminders, getPermissionStatus, requestPermission, syncReminders } from '@/lib/reminders';
import { useStore } from '@/lib/store';

export default function SettingsScreen() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetAll = useStore((s) => s.resetAll);
  const habits = useStore((s) => s.habits);
  const entries = useStore((s) => s.entries);
  const [perm, setPerm] = useState<string>('…');

  useFocusEffect(
    useCallback(() => {
      getPermissionStatus().then(setPerm);
    }, []),
  );

  const enableNotifications = async () => {
    if (perm === 'denied') {
      Linking.openSettings();
      return;
    }
    const ok = await requestPermission();
    setPerm(ok ? 'granted' : 'denied');
    if (ok) habits.forEach((h) => syncReminders(h));
  };

  const permLabel: Record<string, string> = {
    granted: 'Allowed',
    denied: 'Blocked — tap to open settings',
    undetermined: 'Tap to allow',
    unsupported: 'Not available on web',
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Settings</Text>

        <Text style={styles.section}>Feedback</Text>
        <View style={styles.card}>
          <Row label="Completion sound" hint="A soft chime when you check a habit off">
            <Switch
              testID="toggle-sound"
              value={settings.sound}
              onValueChange={(sound) => updateSettings({ sound })}
              trackColor={{ true: C.accent, false: C.cardHigh }}
              thumbColor="#fff"
            />
          </Row>
          <View style={styles.divider} />
          <Row label="Haptics" hint="Gentle vibration on taps and completions">
            <Switch
              value={settings.haptics}
              onValueChange={(haptics) => updateSettings({ haptics })}
              trackColor={{ true: C.accent, false: C.cardHigh }}
              thumbColor="#fff"
            />
          </Row>
          <View style={styles.divider} />
          <Pressable onPress={() => playComplete(false)} style={styles.linkRow}>
            <Text style={styles.link}>Preview feedback</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>Reminders</Text>
        <View style={styles.card}>
          <Pressable onPress={enableNotifications} disabled={perm === 'granted' || perm === 'unsupported'}>
            <Row label="Notifications" hint={permLabel[perm] ?? perm}>
              <View style={[styles.dot, { backgroundColor: perm === 'granted' ? C.success : perm === 'denied' ? C.danger : C.textFaint }]} />
            </Row>
          </Pressable>
          <View style={styles.divider} />
          <Text style={styles.note}>Set a reminder time per habit when creating or editing it.</Text>
        </View>

        <Text style={styles.section}>Data</Text>
        <View style={styles.card}>
          <Row label="Habits" hint={`${habits.filter((h) => !h.archived).length} active · ${entries.filter((e) => e.status === 'done').length} check-ins`} />
          <View style={styles.divider} />
          <Pressable
            style={styles.linkRow}
            onPress={() =>
              confirm('Reset all data?', 'Every habit and its history will be deleted. This cannot be undone.', 'Reset', () => {
                cancelAllReminders();
                resetAll();
              })
            }>
            <Text style={[styles.link, { color: C.danger }]}>Reset all data</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>Habits · v1.0 {Platform.OS === 'web' ? '· web preview' : ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: S.lg, paddingBottom: 120, gap: S.sm },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: S.sm, marginBottom: S.md },
  section: { color: C.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: S.lg },
  card: { backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: R.md, paddingHorizontal: S.lg },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: S.md + 2, gap: S.md },
  rowLabel: { color: C.text, fontSize: 15, fontWeight: '500' },
  rowHint: { color: C.textDim, fontSize: 12 },
  divider: { height: 1, backgroundColor: C.border },
  linkRow: { paddingVertical: S.md + 2 },
  link: { color: C.accent, fontSize: 15, fontWeight: '600' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  note: { color: C.textFaint, fontSize: 12, paddingVertical: S.md },
  footer: { color: alpha(C.textFaint, 0.8), fontSize: 12, textAlign: 'center', marginTop: S.xl },
});
