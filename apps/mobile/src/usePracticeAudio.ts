import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";

type Playback = { cue: string; playing: boolean; elapsedMs: number };
type ActiveSound = {
  player: ReturnType<typeof createAudioPlayer>;
  subscription?: { remove: () => void };
};
const idle = { cue: undefined, playing: false, elapsedMs: 0 };

export function usePracticeAudio() {
  const active = useRef<ActiveSound | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  const [failed, setFailed] = useState(false);

  const dispose = useCallback(() => {
    const sound = active.current;
    if (!sound) return;
    active.current = null;
    sound.subscription?.remove();
    sound.player.pause();
    sound.player.release();
  }, []);

  const stop = useCallback(() => {
    dispose();
    setPlayback(undefined);
  }, [dispose]);

  useEffect(() => {
    void setAudioModeAsync({ shouldPlayInBackground: false, interruptionMode: "doNotMix" }).catch(() => setFailed(true));
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") stop();
    });
    return () => { subscription.remove(); dispose(); };
  }, [dispose, stop]);

  const play = useCallback((asset: number | undefined, cue: string) => {
    stop();
    setFailed(false);
    if (asset === undefined) {
      setFailed(true);
      return;
    }
    try {
      const player = createAudioPlayer(asset, { updateInterval: 45 });
      const sound: ActiveSound = { player };
      active.current = sound;
      setPlayback({ cue, playing: false, elapsedMs: 0 });
      sound.subscription = player.addListener("playbackStatusUpdate", (status) => {
        if (active.current !== sound) return;
        if (status.error) {
          setFailed(true);
          stop();
          return;
        }
        // Expo can resume a paused player when Android returns transient audio focus.
        if (status.didJustFinish || (status.currentTime > 0 && !status.playing && !status.isBuffering)) {
          stop();
          return;
        }
        setPlayback({ cue, playing: status.playing, elapsedMs: status.currentTime * 1000 });
      });
      player.play();
    } catch {
      stop();
      setFailed(true);
    }
  }, [stop]);

  return { play, stop, failed, ...(playback ?? idle) };
}
