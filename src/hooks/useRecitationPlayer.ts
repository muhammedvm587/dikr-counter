import { useCallback, useEffect, useRef, useState } from 'react';
import {
  chooseBestTextForVoices,
  chunkLongText,
  RecitationTrack,
} from '../utils/speechQueue';

function pickVoiceForLang(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  const prefix = lang.split('-')[0].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.default) ||
    voices[0] ||
    null
  );
}

/**
 * Unified recitation player supporting:
 * - Authentic MP3 Qari audio (when track.audioUrl is provided and device is online)
 * - Automatic chunked Web SpeechSynthesis fallback (offline & for Majlisunnoor / Baith / Dhikrs)
 * - Sequential playlist playback with Prev / Next / Stop / Speed controls
 */
export function useRecitationPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlistTitle, setPlaylistTitle] = useState('');
  const [tracks, setTracks] = useState<RecitationTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rate, setRateState] = useState(0.95);
  const [audioSource, setAudioSource] = useState<'qari' | 'voice'>('voice');

  const tracksRef = useRef<RecitationTrack[]>([]);
  const indexRef = useRef(0);
  const rateRef = useRef(0.95);
  const sessionIdRef = useRef(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const preloadElRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearPlaybackResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    if (preloadElRef.current) {
      preloadElRef.current.src = '';
      preloadElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    clearPlaybackResources();
    tracksRef.current = [];
    setTracks([]);
    setPlaylistTitle('');
    setCurrentIndex(0);
    setIsPlaying(false);
  }, [clearPlaybackResources]);

  const speakChunks = useCallback(
    (
      chunks: string[],
      lang: string,
      sessionId: number,
      onAllChunksDone: () => void
    ) => {
      if (sessionId !== sessionIdRef.current) return;
      if (
        chunks.length === 0 ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        onAllChunksDone();
        return;
      }

      setAudioSource('voice');
      let chunkIdx = 0;

      const speakOne = () => {
        if (sessionId !== sessionIdRef.current) return;
        if (chunkIdx >= chunks.length) {
          onAllChunksDone();
          return;
        }
        const text = chunks[chunkIdx];
        chunkIdx += 1;

        try {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(text);
          utt.lang = lang;
          utt.rate = rateRef.current;
          const voice = pickVoiceForLang(lang);
          if (voice) utt.voice = voice;

          let settled = false;
          const done = () => {
            if (settled || sessionId !== sessionIdRef.current) return;
            settled = true;
            if (timerRef.current !== null) {
              window.clearTimeout(timerRef.current);
              timerRef.current = null;
            }
            timerRef.current = window.setTimeout(speakOne, 140);
          };

          utt.onend = done;
          utt.onerror = done;
          window.speechSynthesis.speak(utt);

          // Safety watchdog so headless or stalled TTS engines never hang a playlist
          const watchdogMs = Math.max(4500, Math.min(20000, text.length * 140));
          timerRef.current = window.setTimeout(done, watchdogMs);
        } catch {
          onAllChunksDone();
        }
      };

      speakOne();
    },
    []
  );

  const playAtIndex = useCallback(
    (idx: number, sessionId: number) => {
      if (sessionId !== sessionIdRef.current) return;
      const list = tracksRef.current;
      if (idx < 0 || idx >= list.length) {
        stop();
        return;
      }

      clearPlaybackResources();
      indexRef.current = idx;
      setCurrentIndex(idx);
      setIsPlaying(true);

      const track = list[idx];
      const nextTrack = list[idx + 1];

      // Preload next Ayah Alafasy MP3 for seamless ayah-by-ayah recitation
      if (nextTrack?.audioUrl && typeof Audio !== 'undefined') {
        try {
          const pre = new Audio();
          pre.preload = 'auto';
          pre.src = nextTrack.audioUrl;
          preloadElRef.current = pre;
        } catch {
          // ignore preload failures
        }
      }

      const advance = () => {
        if (sessionId !== sessionIdRef.current) return;
        if (idx + 1 < tracksRef.current.length) {
          timerRef.current = window.setTimeout(() => {
            playAtIndex(idx + 1, sessionId);
          }, 220);
        } else {
          stop();
        }
      };

      const startVoiceFallback = () => {
        if (sessionId !== sessionIdRef.current) return;
        const voices =
          typeof window !== 'undefined' && 'speechSynthesis' in window
            ? window.speechSynthesis.getVoices().map((v) => v.lang)
            : [];
        const chosen = chooseBestTextForVoices(
          track.arabicText,
          track.fallbackText,
          voices
        );
        const chunks = chunkLongText(chosen.text, 150);
        speakChunks(
          chunks,
          track.lang && chosen.lang === 'ar-SA' ? track.lang : chosen.lang,
          sessionId,
          advance
        );
      };

      const candidateUrls = [track.audioUrl, track.fallbackAudioUrl].filter(
        (u): u is string => Boolean(u)
      );

      const tryAudioUrl = (urlIdx: number) => {
        if (sessionId !== sessionIdRef.current) return;
        if (urlIdx >= candidateUrls.length || typeof Audio === 'undefined') {
          startVoiceFallback();
          return;
        }
        try {
          const el = new Audio(candidateUrls[urlIdx]);
          el.preload = 'auto';
          el.playbackRate = rateRef.current;
          audioElRef.current = el;
          setAudioSource('qari');

          let failed = false;
          const handleFailure = () => {
            if (failed || sessionId !== sessionIdRef.current) return;
            failed = true;
            el.onended = null;
            el.onerror = null;
            audioElRef.current = null;
            tryAudioUrl(urlIdx + 1);
          };

          el.onended = () => {
            if (sessionId === sessionIdRef.current) advance();
          };
          el.onerror = handleFailure;

          const playPromise = el.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(handleFailure);
          }
        } catch {
          tryAudioUrl(urlIdx + 1);
        }
      };

      if (candidateUrls.length > 0 && typeof Audio !== 'undefined') {
        tryAudioUrl(0);
        return;
      }

      startVoiceFallback();
    },
    [clearPlaybackResources, speakChunks, stop]
  );

  const playTracks = useCallback(
    (list: RecitationTrack[], title: string, startIndex = 0) => {
      if (list.length === 0) return;
      sessionIdRef.current += 1;
      const mySession = sessionIdRef.current;
      tracksRef.current = list;
      setTracks(list);
      setPlaylistTitle(title);
      playAtIndex(Math.max(0, Math.min(startIndex, list.length - 1)), mySession);
    },
    [playAtIndex]
  );

  const toggleSingle = useCallback(
    (track: RecitationTrack) => {
      const current = tracksRef.current[indexRef.current];
      if (isPlaying && tracksRef.current.length === 1 && current?.id === track.id) {
        stop();
        return;
      }
      playTracks([track], track.label, 0);
    },
    [isPlaying, playTracks, stop]
  );

  const next = useCallback(() => {
    if (!isPlaying || tracksRef.current.length <= 1) return;
    const nextIdx = indexRef.current + 1;
    if (nextIdx < tracksRef.current.length) {
      playAtIndex(nextIdx, sessionIdRef.current);
    } else {
      stop();
    }
  }, [isPlaying, playAtIndex, stop]);

  const prev = useCallback(() => {
    if (!isPlaying || tracksRef.current.length <= 1) return;
    const prevIdx = Math.max(0, indexRef.current - 1);
    playAtIndex(prevIdx, sessionIdRef.current);
  }, [isPlaying, playAtIndex]);

  const setRate = useCallback((nextRate: number) => {
    rateRef.current = nextRate;
    setRateState(nextRate);
    if (audioElRef.current) {
      audioElRef.current.playbackRate = nextRate;
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      sessionIdRef.current += 1;
      clearPlaybackResources();
    };
  }, [clearPlaybackResources]);

  const activeTrack = isPlaying ? tracks[currentIndex] ?? null : null;

  return {
    isPlaying,
    activeTrack,
    activeTrackId: activeTrack?.id ?? null,
    playlistTitle,
    currentIndex,
    totalTracks: tracks.length,
    rate,
    audioSource,
    playTracks,
    toggleSingle,
    stop,
    next,
    prev,
    setRate,
  };
}

export type RecitationPlayerHandle = ReturnType<typeof useRecitationPlayer>;
