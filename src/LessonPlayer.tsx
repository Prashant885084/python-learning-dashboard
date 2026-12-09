import { useEffect, useRef, useState } from "react";
import { ExternalLink, MonitorPlay } from "lucide-react";
import { clockTime, mergeIntervals } from "./toolData";
import type { Interval, Segment } from "./toolData";

type Player = {
  getCurrentTime: () => number;
  getPlayerState: () => number;
  getPlaybackRate: () => number;
  seekTo: (time: number, allowSeekAhead: boolean) => void;
  pauseVideo: () => void;
  getIframe: () => HTMLIFrameElement;
  destroy: () => void;
};
type YouTube = {
  Player: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => Player;
};
declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}
let loading: Promise<YouTube> | null = null;

function loadAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!loading)
    loading = new Promise<YouTube>((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        loading = null;
        reject(new Error("Player unavailable"));
      };
      const timeout = window.setTimeout(fail, 14000);
      window.onYouTubeIframeAPIReady = () => {
        if (!window.YT?.Player) return fail();
        clearTimeout(timeout);
        resolve(window.YT);
      };
      script.onerror = fail;
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
    });
  return loading;
}

type Props = {
  id: string;
  jump: { time: number } | null;
  segment: Segment;
  position: number;
  intervals: Interval[];
  onSave: (position: number, intervals: Interval[], elapsed: number) => void;
};
export default function LessonPlayer({
  id,
  segment,
  position,
  intervals,
  onSave,
  jump,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const activePlayer = useRef<Player | null>(null);
  const jumpTarget = useRef<{ time: number } | null>(null);
  useEffect(() => {
    jumpTarget.current = jump;
    if (jump) activePlayer.current?.seekTo(jump.time, true);
  }, [jump]);
  const [status, setStatus] = useState("Loading the YouTube player…");
  const save = useRef(onSave);
  const initial = useRef({ position, intervals });
  useEffect(() => {
    save.current = onSave;
  }, [onSave]);
  const { start, end } = segment;
  useEffect(() => {
    let stopped = false;
    let player: Player | undefined;
    let previous: number | null = null;
    let lastAt = 0;
    let ranges = initial.current.intervals;
    let ready = false;
    let interval = 0;
    let startup = 0;
    const saved = initial.current.position;
    const begin =
      saved >= start && (end === null || saved < end - 1) ? saved : start;
    const sample = (playing: boolean) => {
      if (!ready || !player) return;
      const curr = player.getCurrentTime();
      if (!Number.isFinite(curr) || curr < start - 1) {
        previous = null;
        return;
      }
      const now = performance.now();
      const elapsed = (now - lastAt) / 1000;
      const point = Math.max(start, Math.min(curr, end ?? curr));
      let studied = 0;
      if (
        previous !== null &&
        point > previous &&
        elapsed < 4 &&
        point - previous <= elapsed * (player.getPlaybackRate() || 1) + 0.65
      ) {
        ranges = mergeIntervals(ranges, [previous, point]);
        studied = Math.min(
          elapsed,
          (point - previous) / (player.getPlaybackRate() || 1),
        );
      }
      if (previous !== null || playing) save.current(point, ranges, studied);
      previous = playing ? point : null;
      lastAt = now;
      if (end !== null && curr >= end && playing) player.pauseVideo();
    };
    const unavailable = () => {
      if (!stopped)
        setStatus(
          "The embedded player is unavailable. Open the lesson on YouTube below.",
        );
    };
    loadAPI()
      .then((api) => {
        if (stopped || !host.current) return;
        const target = document.createElement("div");
        host.current.replaceChildren(target);
        startup = window.setTimeout(unavailable, 13000);
        player = new api.Player(target, {
          videoId: id,
          width: "100%",
          height: "100%",
          playerVars: {
            start: Math.floor(begin),
            ...(end !== null ? { end } : {}),
            origin: window.location.origin,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              if (stopped) return;
              ready = true;
              activePlayer.current = player ?? null;
              if (jumpTarget.current)
                player?.seekTo(jumpTarget.current.time, true);
              clearTimeout(startup);
              setStatus("");
              player
                ?.getIframe()
                .setAttribute("title", "Python course lesson video");
            },
            onStateChange: (event: { data: number }) => {
              if (!stopped) sample(event.data === 1);
            },
            onError: unavailable,
          },
        });
        interval = window.setInterval(() => {
          if (!stopped && ready && player?.getPlayerState() === 1) sample(true);
        }, 1000);
      })
      .catch(unavailable);
    return () => {
      stopped = true;
      clearInterval(interval);
      clearTimeout(startup);
      sample(false);
      activePlayer.current = null;
      player?.destroy();
    };
  }, [id, start, end]);
  return (
    <section className="tl-player panel">
      <div className="tl-player-box">
        <div className="tl-video-host" ref={host} />
        {status && (
          <div className="tl-player-msg" role="status">
            <MonitorPlay size={32} />
            <span>{status}</span>
          </div>
        )}
      </div>
      <div className="tl-player-footer">
        <span>
          {clockTime(start)} – {end === null ? "end of video" : clockTime(end)}
        </span>
        <a
          href={
            "https://www.youtube.com/watch?v=" +
            id +
            "&t=" +
            Math.floor(
              position >= start && (end === null || position < end)
                ? position
                : start,
            ) +
            "s"
          }
          target="_blank"
          rel="noreferrer"
        >
          Open on YouTube <ExternalLink size={14} />
        </a>
      </div>
    </section>
  );
}
