"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { extractYouTubeVideoId, isHtml5VideoUrl, toYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { loadYouTubeIframeApi } from "@/lib/loadYouTubeIframeApi";
import { VideoTimeline, type TimelineNoteMarker } from "@/app/components/learn/learn-ui/VideoTimeline";

export type VideoPlayerHandle = {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number) => void;
  isReady: () => boolean;
};

type Props = {
  url: string | null | undefined;
  title: string;
  noteMarkers?: TimelineNoteMarker[];
};

export const VideoPlayer = forwardRef<VideoPlayerHandle, Props>(function VideoPlayer(
  { url, title, noteMarkers = [] },
  ref,
) {
  const containerId = useId().replace(/:/g, "");
  const videoRef = useRef<HTMLVideoElement>(null);
  const ytPlayerRef = useRef<YT.Player | null>(null);

  const [ready, setReady] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const youtubeId = extractYouTubeVideoId(url);
  const html5 = !youtubeId && isHtml5VideoUrl(url);
  const embedFallback = !youtubeId && !html5 ? toYouTubeEmbedUrl(url) : null;

  const syncFromNative = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (Number.isFinite(v.duration) && v.duration > 0) {
      setDuration(v.duration);
    }
  }, []);

  const seekTo = useCallback(
    (seconds: number) => {
      const t = Math.max(0, seconds);
      if (ytPlayerRef.current) {
        ytPlayerRef.current.seekTo(t, true);
        setCurrentTime(t);
        return;
      }
      const v = videoRef.current;
      if (v) {
        v.currentTime = t;
        setCurrentTime(t);
      }
    },
    [],
  );

  const getCurrentTime = useCallback(() => {
    if (ytPlayerRef.current) {
      try {
        return ytPlayerRef.current.getCurrentTime() ?? currentTime;
      } catch {
        return currentTime;
      }
    }
    return videoRef.current?.currentTime ?? currentTime;
  }, [currentTime]);

  const getDuration = useCallback(() => {
    if (ytPlayerRef.current) {
      try {
        const d = ytPlayerRef.current.getDuration();
        return d > 0 ? d : duration;
      } catch {
        return duration;
      }
    }
    const d = videoRef.current?.duration;
    return d && Number.isFinite(d) ? d : duration;
  }, [duration]);

  useImperativeHandle(
    ref,
    () => ({
      getCurrentTime,
      getDuration,
      seekTo,
      isReady: () => ready,
    }),
    [getCurrentTime, getDuration, seekTo, ready],
  );

  useEffect(() => {
    setReady(false);
    setDuration(0);
    setCurrentTime(0);
    ytPlayerRef.current?.destroy();
    ytPlayerRef.current = null;
  }, [url, youtubeId]);

  useEffect(() => {
    if (!youtubeId) return;
    let cancelled = false;
    const hostId = `yt-${containerId}`;

    void loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !window.YT?.Player) return;
        const host = document.getElementById(hostId);
        if (!host) return;

        ytPlayerRef.current?.destroy();
        ytPlayerRef.current = new window.YT.Player(hostId, {
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: {
            rel: 0,
            modestbranding: 1,
            origin: typeof window !== "undefined" ? window.location.origin : "",
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const d = event.target.getDuration();
              if (d > 0) setDuration(d);
              setReady(true);
            },
            onStateChange: () => {
              if (cancelled || !ytPlayerRef.current) return;
              try {
                const d = ytPlayerRef.current.getDuration();
                if (d > 0) setDuration((prev) => (prev > 0 ? prev : d));
              } catch {
                /* ignore */
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });

    return () => {
      cancelled = true;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
    };
  }, [youtubeId, containerId]);

  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      if (ytPlayerRef.current) {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          const d = ytPlayerRef.current.getDuration();
          if (Number.isFinite(t)) setCurrentTime(t);
          if (d > 0) setDuration(d);
        } catch {
          /* ignore */
        }
        return;
      }
      syncFromNative();
    }, 250);
    return () => window.clearInterval(id);
  }, [ready, syncFromNative]);

  if (!url?.trim()) return null;

  if (embedFallback && !youtubeId && !html5) {
    let src: string;
    try {
      const u = new URL(embedFallback);
      u.searchParams.set("rel", "0");
      src = u.toString();
    } catch {
      src = embedFallback;
    }
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 shadow-md">
        <div className="relative aspect-video w-full">
          <iframe
            src={src}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-950 shadow-md">
      <div className="relative aspect-video w-full bg-black">
        {youtubeId ? (
          <div id={`yt-${containerId}`} className="absolute inset-0 h-full w-full" title={title} />
        ) : (
          <video
            ref={videoRef}
            src={url}
            className="absolute inset-0 h-full w-full"
            controls
            playsInline
            preload="metadata"
            title={title}
            onLoadedMetadata={syncFromNative}
            onTimeUpdate={syncFromNative}
            onDurationChange={syncFromNative}
            onCanPlay={() => setReady(true)}
          />
        )}
      </div>
      {ready && duration > 0 ? (
        <VideoTimeline
          duration={duration}
          currentTime={currentTime}
          markers={noteMarkers}
          onSeek={seekTo}
        />
      ) : null}
    </div>
  );
});
