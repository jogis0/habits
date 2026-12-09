import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useStore } from './store';

let player: AudioPlayer | null = null;

function getPlayer(): AudioPlayer | null {
  if (player) return player;
  try {
    // Sound effects should mix with whatever else is playing, never interrupt it.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    player = createAudioPlayer(require('@/assets/sounds/complete.wav'));
    player.volume = 0.55;
  } catch {
    player = null;
  }
  return player;
}

/** Preload the chime so the first completion plays without delay. */
export function warmUpFeedback() {
  getPlayer();
}

export function playComplete(allDone: boolean) {
  const { sound, haptics } = useStore.getState().settings;
  if (haptics && Platform.OS !== 'web') {
    if (allDone) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  }
  if (sound) {
    const p = getPlayer();
    if (p) {
      p.seekTo(0)
        .then(() => p.play())
        .catch(() => {});
    }
  }
}

export function tapFeedback() {
  if (useStore.getState().settings.haptics && Platform.OS !== 'web') {
    Haptics.selectionAsync().catch(() => {});
  }
}
