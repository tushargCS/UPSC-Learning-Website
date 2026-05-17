"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import type { LearnLesson } from "@/lib/learnCurriculum";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { ContentBlock } from "@/app/components/learn/learn-ui/ContentBlock";
import { LessonContentTabs } from "@/app/components/learn/learn-ui/LessonContentTabs";
import { VideoPlayer, type VideoPlayerHandle } from "@/app/components/learn/learn-ui/VideoPlayer";
import { NotesPanel } from "@/app/components/learn/notes/NotesPanel";
import { useNotes } from "@/hooks/useNotes";

type Props = {
  subject: PracticeSubjectSlug;
  lesson: LearnLesson;
  isAuthed: boolean;
  loginHref: string;
};

export function LearnLectureSection({ subject, lesson, isAuthed, loginHref }: Props) {
  const videoRef = useRef<VideoPlayerHandle>(null);
  const notesApi = useNotes({
    courseId: subject,
    lectureId: lesson.id,
    enabled: isAuthed,
  });

  const [playbackTime, setPlaybackTime] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = videoRef.current?.getCurrentTime();
      if (typeof t === "number" && Number.isFinite(t)) {
        setPlaybackTime(t);
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [lesson.id]);

  const noteMarkers = useMemo(
    () =>
      notesApi.notes.map((n) => ({
        id: n.id,
        timestamp: n.timestamp,
        content: n.content,
      })),
    [notesApi.notes],
  );

  return (
    <>
      <VideoPlayer
        ref={videoRef}
        url={lesson.videoUrl}
        title={lesson.title}
        noteMarkers={noteMarkers}
      />

      <LessonContentTabs
        overview={
          <ContentBlock paragraphs={lesson.paragraphs} callouts={lesson.callouts} />
        }
        notes={
          <NotesPanel
            courseId={subject}
            lectureId={lesson.id}
            isAuthed={isAuthed}
            loginHref={loginHref}
            videoRef={videoRef}
            activeTimestamp={playbackTime}
            notesApi={notesApi}
          />
        }
      />
    </>
  );
}
