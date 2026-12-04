import React, { useEffect, useMemo, useState } from "react";
import { BackHandler, Linking, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  checkAnswer, createSession, finishSession, getPhrase, guidePhrase, nextExercise, noteAt,
  noteName, putCell, removeCell, revealAnswer, reviewIds, startPractice,
  type AnswerError, type Cell, type CompletedSession, type Exercise, type Phrase,
} from "@seorilabs/product-core";
import { pitchAudio, phraseAudio } from "./audio-sources";
import { createTranslator, detectDeviceLocale } from "./i18n";
import { HistoryBanner, usePracticePlatform } from "./platform";
import { emptyPractice, usePracticeStorage } from "./practice-storage";
import { Action, Fretboard, Notice, TextAction, styles, type Translate } from "./ui";
import { usePracticeAudio } from "./usePracticeAudio";

type Screen = "home" | "practice" | "history" | "result" | "settings";
type Audio = ReturnType<typeof usePracticeAudio>;
const privacyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/en/apps/fretrelay/privacy/";

function Comparison({ phrase, exercise, audio, t }: { phrase: Phrase; exercise: Exercise; audio: Audio; t: Translate }) {
  const source = phraseAudio[phrase.id];
  const index = source && audio.playing ? Math.floor(audio.elapsedMs / source.stepMs) : -1;
  return <>
    <Text accessibilityRole="header" style={styles.title}>{t("practice.compare")}</Text>
    <Text style={styles.body}>{phrase.pitches.map(noteName).join("  ·  ")}</Text>
    {(["first", "second"] as const).map((side, group) => <View key={side} style={styles.card}>
      <Text accessibilityRole="header" style={styles.brand}>{t(group === 0 ? "practice.first" : "practice.second")}</Text>
      <Text style={styles.body}>{t(exercise.revealedZones.includes(side) ? "practice.example" : "practice.yours")}</Text>
      <View style={styles.steps}>
        {exercise[side].map((cell, i) => <Text key={i} style={[styles.step, audio.cue === side && index === i && styles.stepActive]}>
          {t("practice.cell", { string: cell.string, fret: cell.fret })}
        </Text>)}
      </View>
      <Action secondary label={t("practice.playFingering")} onPress={() => audio.play(source?.asset, side)} />
    </View>)}
    <TextAction label={t("practice.replay")} onPress={() => audio.play(source?.asset, "melody")} />
  </>;
}

function PracticeView({ phrase, exercise, index, total, leftHanded, error, audio, t, onTap, onUndo, onCheck, onReveal, onNext }: {
  phrase: Phrase;
  exercise: Exercise;
  index: number;
  total: number;
  leftHanded: boolean;
  error?: AnswerError;
  audio: Audio;
  t: Translate;
  onTap: (cell: Cell) => void;
  onUndo: () => void;
  onCheck: () => void;
  onReveal: () => void;
  onNext: () => void;
}) {
  if (exercise.phase === "comparison") return <>
    <Comparison phrase={phrase} exercise={exercise} audio={audio} t={t} />
    {audio.failed ? <Notice><Text style={styles.alertText}>{t("practice.audioError")}</Text></Notice> : null}
    <Action label={t(index === total ? "practice.finish" : "practice.next")} onPress={onNext} />
  </>;
  const selected = exercise[exercise.phase];
  const source = phraseAudio[phrase.id];
  const zone = phrase.zones[exercise.phase === "first" ? 0 : 1];
  return <>
    <View style={styles.row}>
      <Text style={styles.eyebrow}>{t("practice.progress", { index, total })}</Text>
      <Text style={styles.eyebrow}>{t("practice.frets", { low: zone[0], high: zone[1] })}</Text>
    </View>
    <Text accessibilityRole="header" style={styles.title}>{t(exercise.phase === "first" ? "practice.first" : "practice.second")}</Text>
    <Text style={styles.body}>{t(exercise.phase === "first" ? "practice.prompt" : "practice.shift")}</Text>
    <Action secondary label={t(audio.cue === "melody" ? "practice.stop" : "practice.play")} onPress={() => {
      if (audio.cue === "melody") audio.stop();
      else audio.play(source?.asset, "melody");
    }} />
    {audio.failed ? <Notice><Text style={styles.alertText}>{t("practice.audioError")}</Text></Notice> : null}
    <Fretboard zone={zone} selected={selected} errorIndex={error?.index} leftHanded={leftHanded} onSelect={onTap} t={t} />
    <View style={styles.row}>
      <View style={styles.steps} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {phrase.pitches.map((_, i) => <Text key={i} style={[
          styles.step, i < selected.length && styles.stepActive, i === error?.index && styles.stepError,
        ]}>{i < selected.length ? i + 1 : "·"}</Text>)}
      </View>
      <TextAction label={t("practice.undo")} onPress={onUndo} disabled={!selected.length} />
    </View>
    <Text style={styles.eyebrow} accessibilityLiveRegion="polite">{t("practice.count", { count: selected.length, total: phrase.pitches.length })}</Text>
    {error ? <Notice>
      <Text style={styles.alertText}>{t(error.kind === "octave" ? "practice.octave" : "practice.wrong", { number: error.index + 1 })}</Text>
      <View style={styles.row}>
        <TextAction label={t("practice.playYourNote")} onPress={() => audio.play(pitchAudio[error.actual], "your-note")} />
        <TextAction label={t("practice.playTargetNote")} onPress={() => audio.play(pitchAudio[error.expected], "target-note")} />
      </View>
    </Notice> : null}
    <Action label={t("practice.check")} onPress={onCheck} disabled={selected.length !== phrase.pitches.length} />
    <TextAction label={t("practice.reveal")} onPress={onReveal} />
  </>;
}

function ResultView({ result, t }: { result: CompletedSession; t: Translate }) {
  const independent = result.exercises.filter((exercise) => !exercise.wrong && !exercise.revealed).length;
  const assisted = result.exercises.filter((exercise) => exercise.revealed).length;
  return <>
    <Text accessibilityRole="header" style={styles.title}>{t("result.title")}</Text>
    <View style={styles.hero}>
      <Text style={styles.heroTitle}>{independent} / {result.exercises.length}</Text>
      <Text style={styles.heroBody}>{t("result.independent")}</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.body}>{t("result.assisted", { count: assisted })}</Text>
      {result.exercises.map((exercise, index) => <View key={exercise.phraseId} style={styles.row}>
        <Text style={styles.eyebrow}>{t("practice.phraseNumber", { number: index + 1 })}</Text>
        <Text style={styles.body}>{t(exercise.revealed ? "result.example" : exercise.wrong ? "result.retried" : "result.correct")}</Text>
      </View>)}
    </View>
  </>;
}

function PracticeApp() {
  const locale = useMemo(detectDeviceLocale, []);
  const t = useMemo(() => createTranslator(locale), [locale]);
  const platform = usePracticePlatform();
  const storage = usePracticeStorage(platform);
  const audio = usePracticeAudio();
  const [screen, setScreen] = useState<Screen>("home");
  const [error, setError] = useState<AnswerError>();
  const [resultId, setResultId] = useState<string>();
  const [confirmClear, setConfirmClear] = useState(false);

  const snapshot = storage.snapshot;
  const session = snapshot?.active;
  const phrase = session && getPhrase(session.current.phraseId);
  const history = snapshot?.history ?? [];
  const review = reviewIds(history);
  const result = history.find(({ id }) => id === resultId);
  const guide = !history.some(({ kind }) => kind === "guide");
  const go = (next: Screen) => {
    audio.stop();
    setError(undefined);
    setConfirmClear(false);
    setScreen(next);
  };

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen === "home") return false;
      audio.stop();
      setError(undefined);
      setConfirmClear(false);
      setScreen("home");
      return true;
    });
    return () => sub.remove();
  }, [audio.stop, screen]);

  function start(asReview = false) {
    storage.update((current) => {
      if (current.active) return current;
      const guideNeeded = !current.history.some(({ kind }) => kind === "guide");
      const ids = asReview ? reviewIds(current.history) : guideNeeded ? [guidePhrase.id] : startPractice(current.history).map(({ id }) => id);
      if (!ids.length) return current;
      const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      return { ...current, active: createSession(id, asReview ? "review" : guideNeeded ? "guide" : "practice", ids) };
    });
    go("practice");
  }

  function updateExercise(change: (exercise: Exercise) => Exercise) {
    storage.update((current) => {
      const active = current.active;
      if (!active) return current;
      const next = change(active.current);
      return next === active.current ? current : { ...current, active: { ...active, current: next } };
    });
  }

  function onNext() {
    audio.stop();
    if (!session || session.current.phase !== "comparison") return;
    if (session.previous.length + 1 < session.phraseIds.length) {
      storage.update((current) => current.active ? { ...current, active: nextExercise(current.active) } : current);
      return;
    }
    storage.update((current) => {
      if (!current.active) return current;
      const finished = finishSession(current.history, current.active, new Date().toISOString());
      return finished === current.history ? current : { ...current, active: null, history: finished };
    });
    setResultId(session.id);
    go("result");
  }

  let body;
  if (!snapshot) {
    body = storage.readFailed ? <Notice>
      <Text style={styles.alertText}>{t("storage.readError")}</Text>
      <TextAction label={t("common.retry")} onPress={() => void storage.reload()} />
    </Notice> : <Text style={styles.body}>{t("common.loading")}</Text>;
  } else if (screen === "practice" && session && phrase && session.phraseIds.every(getPhrase)) {
    body = <PracticeView key={phrase.id} phrase={phrase} exercise={session.current}
      index={session.previous.length + 1} total={session.phraseIds.length} leftHanded={snapshot.leftHanded}
      error={error} audio={audio} t={t}
      onTap={(cell) => {
        if (session.current.phase === "comparison" || session.current[session.current.phase].length >= phrase.pitches.length) return;
        updateExercise((exercise) => putCell(exercise, cell));
        setError(undefined);
        audio.play(pitchAudio[noteAt(cell)], "input");
      }}
      onUndo={() => { updateExercise(removeCell); setError(undefined); }}
      onCheck={() => {
        audio.stop();
        const answer = checkAnswer(session.current);
        setError(answer.error);
        updateExercise(() => answer.exercise);
      }}
      onReveal={() => { audio.stop(); setError(undefined); updateExercise(revealAnswer); }}
      onNext={onNext} />;
  } else if (screen === "practice" && session) {
    body = <Notice>
      <Text style={styles.alertText}>{t("practice.unavailable")}</Text>
      <Action label={t("practice.endSet")} onPress={() => {
        storage.update((current) => ({ ...current, active: null }));
        go("home");
      }} />
    </Notice>;
  } else if (screen === "result" && result) {
    body = <>
      <ResultView result={result} t={t} />
      <Action label={t(session ? "home.resume" : review.length ? "history.review" : "home.start")} onPress={() => start(!session && Boolean(review.length))} />
      <TextAction label={t("home.history")} onPress={() => go("history")} />
    </>;
  } else if (screen === "history") {
    body = <>
      <Text accessibilityRole="header" style={styles.title}>{t("home.history")}</Text>
      {session ? <Action label={t("home.resume")} onPress={() => start()} /> : review.length > 0 ? (
        <Action label={t("history.review")} onPress={() => start(true)} />
      ) : null}
      {history.length === 0 ? <Text style={styles.body}>{t("history.empty")}</Text> : history.map((record) => <View key={record.id} style={styles.card}>
        <Text style={styles.eyebrow}>{new Date(record.completedAt).toLocaleDateString(locale)}</Text>
        <Text style={styles.body}>{t("history.completed", { count: record.exercises.length })}</Text>
        <TextAction label={t("history.open")} onPress={() => { setResultId(record.id); go("result"); }} />
      </View>)}
    </>;
  } else if (screen === "settings") {
    body = <>
      <Text accessibilityRole="header" style={styles.title}>{t("settings.title")}</Text>
      <Action secondary label={t(snapshot.leftHanded ? "settings.rightHand" : "settings.leftHand")} onPress={() =>
        storage.update((current) => ({ ...current, leftHanded: !current.leftHanded }))} />
      {platform.consent.isPrivacyOptionsRequired ? <TextAction label={t("settings.privacyOptions")} onPress={() => void platform.openPrivacyOptions()} /> : null}
      <TextAction label={t("settings.privacyPolicy")} onPress={() => void Linking.openURL(privacyUrl)} />
      {confirmClear ? <Notice>
        <Text style={styles.alertText}>{t("settings.deleteConfirmBody")}</Text>
        <Action secondary label={t("settings.deleteConfirmAction")} onPress={() => {
          storage.update(emptyPractice);
          go("home");
        }} />
        <TextAction label={t("settings.cancel")} onPress={() => setConfirmClear(false)} />
      </Notice> : <TextAction label={t("settings.deleteAll")} onPress={() => setConfirmClear(true)} />}
    </>;
  } else {
    body = <>
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.heroTitle}>{t("home.title")}</Text>
        <Text style={styles.heroBody}>{t("home.intro")}</Text>
        <View style={styles.steps} accessible={false}>
          {["G", "A", "B", "D"].map((note) => <Text key={note} style={[styles.step, styles.stepActive]}>{note}</Text>)}
        </View>
      </View>
      <Action label={t(session ? "home.resume" : "home.start")} onPress={() => start()} />
      <Text style={styles.body}>{t(guide && !session ? "home.guide" : "home.set")}</Text>
      <Action secondary label={t("home.history")} onPress={() => go("history")} />
    </>;
  }

  return <SafeAreaView style={styles.root}>
    <StatusBar style="dark" />
    <ScrollView key={screen} style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        {screen === "home" ? <Text style={styles.brand}>FretRelay</Text> : <TextAction label={t("common.back")} onPress={() => go("home")} />}
        {screen === "home" ? <TextAction label={t("home.settingsButton")} onPress={() => go("settings")} /> : null}
      </View>
      {storage.writeFailed ? <Notice>
        <Text style={styles.alertText}>{t("storage.writeError")}</Text>
        <TextAction label={t("common.retry")} onPress={storage.retry} />
      </Notice> : null}
      {body}
    </ScrollView>
    {screen === "history" && <HistoryBanner canRequestAds={platform.consent.canRequestAds} />}
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><PracticeApp /></SafeAreaProvider>;
}
