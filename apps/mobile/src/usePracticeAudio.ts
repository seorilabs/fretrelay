import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";

export function usePracticeAudio() {
  const player = useAudioPlayer(null, { updateInterval: 45 });
  const status = useAudioPlayerStatus(player);
  const [cue, setCue] = useState<string>();
  const [failed, setFailed] = useState(false);

  const stop = useCallback(() => {
    player.pause();
    setCue(undefined);
  }, [player]);

  useEffect(() => {
    void setAudioModeAsync({ shouldPlayInBackground: false, interruptionMode: "doNotMix" }).catch(() => setFailed(true));
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") stop();
    });
    return () => subscription.remove();
  }, [stop]);

  useEffect(() => {
    if (status.error && cue) {
      setFailed(true);
      stop();
    }
    if (status.didJustFinish) setCue(undefined);
  }, [cue, status.didJustFinish, status.error, stop]);

  const play = useCallback((asset: number | undefined, nextCue: string) => {
    stop();
    setFailed(false);
    if (asset === undefined) {
      setFailed(true);
      return;
    }
    try {
      player.replace(asset);
      player.play();
      setCue(nextCue);
    } catch {
      setFailed(true);
    }
  }, [player, stop]);

  return { play, stop, failed, cue, playing: status.playing, elapsedMs: status.currentTime * 1000 };
}
