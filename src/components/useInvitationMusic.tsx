import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

export function useInvitationMusic(className: string) {
  const audio = useRef<HTMLAudioElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  // Keep play() in the original user gesture for mobile Safari.
  function startMusic() {
    setStarted(true);
    void audio.current?.play().catch(() => setPlaying(false));
  }

  const player = (
    <>
      <audio
        ref={audio}
        src="/audio/bollywood.mp3"
        preload="none"
        loop
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {started && (
        <button
          type="button"
          className={className}
          aria-label={playing ? "Pause music" : "Play music"}
          onClick={() => (playing ? audio.current?.pause() : startMusic())}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      )}
    </>
  );
  return { startMusic, player };
}
