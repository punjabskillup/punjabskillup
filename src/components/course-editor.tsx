"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  CirclePlus,
  GripVertical,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { CourseThumbnailMediaField } from "@/components/course-thumbnail-media-field";
import { BunnyVideoUpload } from "@/components/bunny-video-upload";
import { calculateCourseReadiness } from "@/lib/courses/readiness";
import { formatCoursePrice } from "@/lib/courses";

type EditorRole = "owner" | "instructor" | "assistant" | "admin";
type LessonType = "video" | "text" | "quiz" | "assignment" | "material";

type EditorCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail_path: string | null;
  duration_label: string | null;
  medium: string | null;
  batch_start_date: string | null;
  price_inr: number;
  is_published: boolean;
  workflow_status: "draft" | "pending_review" | "published";
};

type EditorChapter = {
  id: string;
  course_id: string;
  title: string;
  description: string;
  position: number;
};

type EditorLesson = {
  id: string;
  course_id: string;
  chapter_id: string;
  title: string;
  description: string;
  position: number;
  lesson_type: LessonType;
  video_provider: "youtube" | "bunny" | null;
  video_ref: string | null;
  text_content: string | null;
  material_url: string | null;
  is_free: boolean;
  is_published: boolean;
  duration_seconds: number | null;
};

type CourseMember = {
  user_id: string;
  role: "owner" | "instructor" | "assistant";
};

type CourseEditorProps = {
  course: EditorCourse;
  chapters: EditorChapter[];
  lessons: EditorLesson[];
  members: CourseMember[];
  role: EditorRole;
  thumbnailUrl: string | null;
};

type EditorTab = "details" | "content" | "instructors" | "settings";

function isLessonType(value: string): value is LessonType {
  return ["video", "text", "quiz", "assignment", "material"].includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function postMutation(courseId: string, payload: Record<string, unknown>) {
  const response = await fetch(`/api/courses/${encodeURIComponent(courseId)}/mutations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.message === "string"
        ? body.message
        : "The course change could not be saved.";
    throw new Error(message);
  }
  if (!isRecord(body)) {
    throw new Error("The server returned an invalid course response.");
  }
  return body;
}

function parseChapter(
  value: Record<string, unknown>,
  courseId: string,
): EditorChapter {
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.description !== "string" ||
    typeof value.position !== "number"
  ) {
    throw new Error("The server returned invalid chapter details.");
  }
  return {
    id: value.id,
    course_id: courseId,
    title: value.title,
    description: value.description,
    position: value.position,
  };
}

function parseLesson(
  value: Record<string, unknown>,
  fallback: Omit<EditorLesson, "id">,
): EditorLesson {
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.position !== "number" ||
    typeof value.chapter_id !== "string"
  ) {
    throw new Error("The server returned invalid lesson details.");
  }
  return {
    ...fallback,
    id: value.id,
    title: value.title,
    position: value.position,
    chapter_id: value.chapter_id,
    description:
      typeof value.description === "string" ? value.description : fallback.description,
    lesson_type:
      value.lesson_type === "video" ||
      value.lesson_type === "text" ||
      value.lesson_type === "quiz" ||
      value.lesson_type === "assignment" ||
      value.lesson_type === "material"
        ? value.lesson_type
        : fallback.lesson_type,
    video_provider:
      value.video_provider === "youtube" || value.video_provider === "bunny"
        ? value.video_provider
        : null,
    video_ref: typeof value.video_ref === "string" ? value.video_ref : null,
    text_content: typeof value.text_content === "string" ? value.text_content : null,
    material_url: typeof value.material_url === "string" ? value.material_url : null,
    is_free: typeof value.is_free === "boolean" ? value.is_free : fallback.is_free,
    is_published:
      typeof value.is_published === "boolean"
        ? value.is_published
        : fallback.is_published,
  };
}

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : "The change could not be saved.";
}

function reorder<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

export function CourseEditor({
  course: initialCourse,
  chapters: initialChapters,
  lessons: initialLessons,
  members: initialMembers,
  role,
  thumbnailUrl,
}: CourseEditorProps) {
  const router = useRouter();
  const canEdit = role !== "assistant";
  const canManage = role === "owner" || role === "admin";
  const [course, setCourse] = useState(initialCourse);
  const [chapters, setChapters] = useState(initialChapters);
  const [lessons, setLessons] = useState(initialLessons);
  const [members, setMembers] = useState(initialMembers);
  const [activeTab, setActiveTab] = useState<EditorTab>("content");
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [collapsedChapters, setCollapsedChapters] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [draggedChapterId, setDraggedChapterId] = useState<string | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);
  const [lessonFormType, setLessonFormType] = useState<LessonType>("text");
  const [lessonVideoProvider, setLessonVideoProvider] = useState<"youtube" | "bunny">("youtube");
  const panelRef = useRef<HTMLElement>(null);
  const videoRefInput = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const selectedLesson =
    lessons.find((lesson) => lesson.id === selectedLessonId) ?? null;
  const readiness = useMemo(
    () => calculateCourseReadiness(course, lessons),
    [course, lessons],
  );

  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (selectedLessonId && isMobile) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      panelRef.current?.focus();
    } else {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [selectedLessonId, isMobile]);

  function report(error: unknown) {
    setNotice(messageFromError(error));
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;
    setBusy(true);
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const durationLabel = String(formData.get("duration_label") ?? "").trim();
    const medium = String(formData.get("medium") ?? "").trim();
    const batchStartDate = String(formData.get("batch_start_date") ?? "").trim();
    const priceValue = String(formData.get("price_inr") ?? "");
    const payload: Record<string, unknown> = {
      type: "course.update",
      title,
      description,
      duration_label: durationLabel || null,
      medium: medium || null,
      batch_start_date: batchStartDate || null,
    };
    if (canManage) payload.price_inr = Number(priceValue);

    try {
      await postMutation(course.id, payload);
      setCourse((current) => ({
        ...current,
        title,
        description,
        duration_label: durationLabel || null,
        medium: medium || null,
        batch_start_date: batchStartDate || null,
        ...(canManage ? { price_inr: Number(priceValue) } : {}),
      }));
      setNotice("Course details saved.");
      router.refresh();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function createChapter() {
    if (!canEdit) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await postMutation(course.id, {
        type: "chapter.create",
        title: "New chapter",
        position: chapters.length + 1,
      });
      const chapter = parseChapter(response, course.id);
      setChapters((current) => [...current, chapter]);
      setCollapsedChapters((current) => current.filter((id) => id !== chapter.id));
      setNotice("Chapter added.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function renameChapter(chapter: EditorChapter, title: string) {
    if (!canEdit || !title.trim()) return;
    try {
      await postMutation(course.id, {
        type: "chapter.update",
        chapter_id: chapter.id,
        title: title.trim(),
      });
      setChapters((current) =>
        current.map((item) =>
          item.id === chapter.id ? { ...item, title: title.trim() } : item,
        ),
      );
    } catch (error) {
      report(error);
    }
  }

  async function removeChapter(chapter: EditorChapter) {
    if (!canEdit) return;
    if (lessons.some((lesson) => lesson.chapter_id === chapter.id)) {
      setNotice("Move or delete its lessons before removing this chapter.");
      return;
    }
    if (!window.confirm(`Delete “${chapter.title}”?`)) return;
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "chapter.delete",
        chapter_id: chapter.id,
      });
      const next = chapters.filter((item) => item.id !== chapter.id);
      if (next.length > 0) {
        await saveChapterOrder(next);
      } else {
        setChapters([]);
      }
      setNotice("Chapter deleted.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function saveChapterOrder(next: EditorChapter[]) {
    await postMutation(course.id, {
      type: "chapter.reorder",
      chapter_ids: next.map((chapter) => chapter.id),
    });
    setChapters(next.map((chapter, index) => ({ ...chapter, position: index + 1 })));
  }

  async function moveChapter(chapterId: string, to: number) {
    const from = chapters.findIndex((chapter) => chapter.id === chapterId);
    if (from < 0 || to < 0 || to >= chapters.length || from === to) return;
    setBusy(true);
    setNotice("");
    try {
      await saveChapterOrder(reorder(chapters, from, to));
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function createLesson(chapterId: string) {
    if (!canEdit) return;
    const nextPosition =
      Math.max(
        0,
        ...lessons.map((lesson) => lesson.position),
      ) + 1;
    const fallback: Omit<EditorLesson, "id"> = {
      course_id: course.id,
      chapter_id: chapterId,
      title: "New lesson",
      description: "",
      position: nextPosition,
      lesson_type: "text",
      video_provider: null,
      video_ref: null,
      text_content: "",
      material_url: null,
      is_free: false,
      is_published: false,
      duration_seconds: null,
    };
    setBusy(true);
    setNotice("");
    try {
      const response = await postMutation(course.id, {
        type: "lesson.create",
        chapter_id: chapterId,
        title: fallback.title,
        description: fallback.description,
        position: fallback.position,
        lesson_type: fallback.lesson_type,
        text_content: "",
        is_published: false,
        is_free: false,
      });
      const lesson = parseLesson(response, fallback);
      setLessons((current) => [...current, lesson]);
      setLessonFormType("text");
      setLessonVideoProvider("youtube");
      setSelectedLessonId(lesson.id);
      setNotice("Lesson added. Add its content and save.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || !selectedLesson) return;
    setBusy(true);
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const lessonType = lessonFormType;
    const chapterId = String(formData.get("chapter_id") ?? selectedLesson.chapter_id);
    const videoProvider = String(formData.get("video_provider") ?? "");
    const videoRef = String(formData.get("video_ref") ?? "").trim();
    const textContent = String(formData.get("text_content") ?? "");
    const materialUrl = String(formData.get("material_url") ?? "").trim();
    const isFree = formData.get("is_free") === "on";
    const isPublished = formData.get("is_published") === "on";
    const payload: Record<string, unknown> = {
      type: "lesson.update",
      lesson_id: selectedLesson.id,
      chapter_id: chapterId,
      title,
      description,
      lesson_type: lessonType,
      is_free: isFree,
      is_published: isPublished,
    };
    if (lessonType === "video") {
      payload.video_provider = videoProvider;
      payload.video_ref = videoRef;
    } else if (lessonType === "text") {
      payload.text_content = textContent;
    } else if (lessonType === "material") {
      payload.material_url = materialUrl || null;
    }

    try {
      const response = await postMutation(course.id, payload);
      const updated = parseLesson(response, {
        ...selectedLesson,
        chapter_id: chapterId,
        title,
        description,
        lesson_type: lessonType,
        video_provider:
          lessonType === "video" &&
          (videoProvider === "youtube" || videoProvider === "bunny")
            ? videoProvider
            : null,
        video_ref: lessonType === "video" ? videoRef : null,
        text_content: lessonType === "text" ? textContent : null,
        material_url: lessonType === "material" ? materialUrl || null : null,
        is_free: isFree,
        is_published: isPublished,
      });
      setLessons((current) =>
        current.map((lesson) => (lesson.id === updated.id ? updated : lesson)),
      );
      setNotice("Lesson saved.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function deleteLesson(lesson: EditorLesson) {
    if (!canEdit) return;
    if (!window.confirm(`Delete “${lesson.title}”?`)) return;
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "lesson.delete",
        lesson_id: lesson.id,
      });
      setLessons((current) => current.filter((item) => item.id !== lesson.id));
      setSelectedLessonId(null);
      setNotice("Lesson deleted.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function moveLesson(lessonId: string, chapterId: string, to: number) {
    const inChapter = lessons
      .filter((lesson) => lesson.chapter_id === chapterId)
      .sort((a, b) => a.position - b.position);
    const from = inChapter.findIndex((lesson) => lesson.id === lessonId);
    if (from < 0 || to < 0 || to >= inChapter.length || from === to) return;
    const moved = reorder(inChapter, from, to);
    const positionById = new Map(
      moved.map((lesson, index) => [lesson.id, inChapter[index].position]),
    );
    const ordered = lessons
      .map((lesson) => ({
        ...lesson,
        position: positionById.get(lesson.id) ?? lesson.position,
      }))
      .sort((a, b) => a.position - b.position);
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "lesson.reorder",
        lesson_ids: ordered.map((lesson) => lesson.id),
      });
      setLessons(ordered.map((lesson, index) => ({ ...lesson, position: index + 1 })));
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function saveMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const userId = String(formData.get("user_id") ?? "").trim();
    const memberRole = String(formData.get("role") ?? "instructor");
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "course.member.add",
        user_id: userId,
        role: memberRole,
      });
      setMembers((current) => {
        const remaining = current.filter((member) => member.user_id !== userId);
        return [
          ...remaining,
          {
            user_id: userId,
            role: memberRole === "assistant" ? "assistant" : "instructor",
          },
        ];
      });
      form.reset();
      setNotice("Course member saved.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member: CourseMember) {
    if (!canManage || member.role === "owner") return;
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "course.member.remove",
        user_id: member.user_id,
      });
      setMembers((current) => current.filter((item) => item.user_id !== member.user_id));
      setNotice("Course member removed.");
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  async function changeWorkflow() {
    if (!canEdit) return;
    const nextStatus =
      course.workflow_status === "draft"
        ? "pending_review"
        : course.workflow_status === "pending_review"
          ? "published"
          : "draft";
    if (nextStatus !== "draft" && !readiness.isReady) return;
    setBusy(true);
    setNotice("");
    try {
      await postMutation(course.id, {
        type: "course.workflow",
        workflow_status: nextStatus,
      });
      setCourse((current) => ({
        ...current,
        workflow_status: nextStatus,
        is_published: nextStatus === "published",
      }));
      setNotice(
        nextStatus === "published"
          ? "Course published."
          : nextStatus === "pending_review"
            ? "Course submitted for review."
            : "Course moved to draft.",
      );
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }

  function renderMobileFooter() {
    return (
      <div className="course-editor-mobile-footer">
        <button
          className="course-editor-mobile-save"
          type="submit"
          form={activeSaveFormId}
          disabled={busy || !activeSaveFormId}
        >
          Save draft
        </button>
        <button
          className="course-editor-submit"
          type="button"
          disabled={busy || (course.workflow_status !== "published" && !readiness.isReady)}
          onClick={() => void changeWorkflow()}
        >
          {course.workflow_status === "draft"
            ? "Submit for review"
            : course.workflow_status === "pending_review"
              ? "Publish course"
              : "Unpublish"}
        </button>
      </div>
    );
  }

  function toggleChapter(chapterId: string) {
    setCollapsedChapters((current) =>
      current.includes(chapterId)
        ? current.filter((id) => id !== chapterId)
        : [...current, chapterId],
    );
  }

  function handleChapterDrop(event: DragEvent<HTMLLIElement>, targetId: string) {
    event.preventDefault();
    if (!draggedChapterId || draggedChapterId === targetId) return;
    const from = chapters.findIndex((chapter) => chapter.id === draggedChapterId);
    const to = chapters.findIndex((chapter) => chapter.id === targetId);
    setDraggedChapterId(null);
    if (from !== to) void moveChapter(draggedChapterId, to);
  }

  function handleLessonDrop(
    event: DragEvent<HTMLLIElement>,
    targetLesson: EditorLesson,
  ) {
    event.preventDefault();
    if (!draggedLessonId || draggedLessonId === targetLesson.id) {
      setDraggedLessonId(null);
      return;
    }
    const draggedLesson = lessons.find((lesson) => lesson.id === draggedLessonId);
    if (!draggedLesson || draggedLesson.chapter_id !== targetLesson.chapter_id) {
      setDraggedLessonId(null);
      return;
    }
    const group = lessons
      .filter((lesson) => lesson.chapter_id === targetLesson.chapter_id)
      .sort((a, b) => a.position - b.position);
    const to = group.findIndex((lesson) => lesson.id === targetLesson.id);
    setDraggedLessonId(null);
    void moveLesson(draggedLessonId, targetLesson.chapter_id, to);
  }

  const tabs: { id: EditorTab; label: string }[] = [
    { id: "details", label: "Details" },
    { id: "content", label: "Content" },
    { id: "instructors", label: "Instructors" },
    { id: "settings", label: "Settings" },
  ];

  const activeTabHeading = {
    details: "Course details",
    content: "Course content",
    instructors: "Course instructors",
    settings: "Course settings",
  }[activeTab];
  const activeSaveFormId =
    activeTab === "details"
      ? "course-editor-details-form"
      : activeTab === "content" && selectedLesson
        ? "course-editor-lesson-form"
        : undefined;

  return (
    <div className="course-editor-shell">
      <aside className="course-editor-sidebar">
        <Link className="course-editor-brand" href="/instructor">
          Punjab<span>Skill</span>Up
        </Link>
        <span className="course-editor-sidebar-label">INSTRUCTOR</span>
        <nav aria-label="Instructor navigation">
          <Link href="/instructor">Overview</Link>
          <Link className="is-current" href="/instructor">My courses</Link>
        </nav>
        <Link className="course-editor-account" href="/dashboard">Account · Dashboard</Link>
      </aside>

      <section className="course-editor-main">
        <header className="course-editor-top">
          <div className="course-editor-breadcrumbs">
            <Link href="/instructor">My courses</Link>
            <span aria-hidden="true">›</span>
            <span>{course.title}</span>
            <span aria-hidden="true">›</span>
            <strong>Edit</strong>
          </div>
          <div className="course-editor-mobile-heading">
            <Link href="/instructor" aria-label="Back to my courses">
              <ArrowLeft aria-hidden="true" />
            </Link>
            <strong>{course.title}</strong>
            <span className="course-editor-status">{course.workflow_status.replace("_", " ")}</span>
          </div>
          <div className="course-editor-title-row">
            <div className="course-editor-title-wrap">
              <h1>{course.title}</h1>
              <span className="course-editor-status">{course.workflow_status.replace("_", " ")}</span>
              <span className="course-editor-role">You: {role === "admin" ? "Admin" : role}</span>
            </div>
            <div className="course-editor-actions">
              {canEdit && (
                <Link
                  className="course-editor-secondary"
                  href={`/instructor/courses/${course.id}/live-classes`}
                >
                  Live classes
                </Link>
              )}
              {course.is_published ? (
                <Link className="course-editor-secondary" href={`/courses/${course.id}`}>
                  Preview
                </Link>
              ) : (
                <span className="course-editor-preview-disabled" title="Publish this course to preview it.">
                  Preview
                </span>
              )}
              {canEdit && (
                <button
                  className="course-editor-submit"
                  type="button"
                  disabled={busy || (course.workflow_status !== "published" && !readiness.isReady)}
                  onClick={() => void changeWorkflow()}
                >
                  {course.workflow_status === "draft"
                    ? "Submit for review"
                    : course.workflow_status === "pending_review"
                      ? "Publish course"
                      : "Unpublish"}
                </button>
              )}
            </div>
          </div>
        </header>

        <nav className="course-editor-tabs" aria-label="Edit course sections">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={activeTab === tab.id ? "is-active" : ""}
              aria-current={activeTab === tab.id ? "page" : undefined}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === "content" && (
          <section className="course-editor-content-tab" aria-labelledby="course-editor-content-heading">
            <h2 className="course-editor-visually-hidden" id="course-editor-content-heading">{activeTabHeading}</h2>
            <section className="course-editor-readiness" aria-label="Course readiness">
              <div>
                <strong>Ready to submit · {readiness.completedCount} of 2</strong>
                <span className="course-editor-progress" aria-hidden="true">
                  <span style={{ width: `${readiness.completedCount * 50}%` }} />
                </span>
              </div>
              <ul>
                <li className={readiness.details ? "is-ready" : ""}>Details</li>
                <li className={readiness.price ? "is-ready" : ""}>Price</li>
                <li>Thumbnail and lessons are optional</li>
              </ul>
            </section>

            <div className={`course-editor-content-grid${selectedLesson ? " has-selected-lesson" : ""}`}>
              <section className="course-outline-card" aria-labelledby="course-outline-heading">
                <div className="course-outline-header">
                  <h2 id="course-outline-heading">Course outline</h2>
                  {canEdit && (
                    <button
                      type="button"
                      className="course-editor-outline-add"
                      onClick={() => void createChapter()}
                      disabled={busy}
                    >
                      <Plus aria-hidden="true" /> Chapter
                    </button>
                  )}
                </div>
                {chapters.length === 0 ? (
                  <div className="course-editor-empty">
                    <p>Add a chapter to start building the course outline.</p>
                    {canEdit && (
                      <button type="button" onClick={() => void createChapter()} disabled={busy}>
                        <CirclePlus aria-hidden="true" /> Add chapter
                      </button>
                    )}
                  </div>
                ) : (
                  <ol className="course-editor-chapter-list">
                    {chapters.map((chapter, chapterIndex) => {
                      const chapterLessons = lessons
                        .filter((lesson) => lesson.chapter_id === chapter.id)
                        .sort((a, b) => a.position - b.position);
                      const collapsed = collapsedChapters.includes(chapter.id);
                      return (
                        <li
                          className="course-editor-chapter"
                          key={chapter.id}
                          draggable={canEdit}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("text/plain", chapter.id);
                            event.dataTransfer.effectAllowed = "move";
                            setDraggedChapterId(chapter.id);
                          }}
                          onDragEnd={() => setDraggedChapterId(null)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => handleChapterDrop(event, chapter.id)}
                        >
                          <div className="course-editor-chapter-heading">
                            {canEdit && (
                              <span className="course-editor-drag-handle" aria-label="Drag to reorder chapter">
                                <GripVertical aria-hidden="true" />
                              </span>
                            )}
                            <button
                              className="course-editor-collapse"
                              type="button"
                              aria-label={`${collapsed ? "Expand" : "Collapse"} ${chapter.title}`}
                              aria-expanded={!collapsed}
                              onClick={() => toggleChapter(chapter.id)}
                            >
                              <ChevronDown aria-hidden="true" />
                            </button>
                            <div className="course-editor-chapter-label">
                              <small>CHAPTER {chapterIndex + 1}</small>
                              {canEdit ? (
                                <input
                                  aria-label={`Chapter ${chapterIndex + 1} title`}
                                  defaultValue={chapter.title}
                                  maxLength={160}
                                  onBlur={(event) => {
                                    if (event.currentTarget.value !== chapter.title) {
                                      void renameChapter(chapter, event.currentTarget.value);
                                    }
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") event.currentTarget.blur();
                                  }}
                                />
                              ) : (
                                <strong>{chapter.title}</strong>
                              )}
                            </div>
                            <span className="course-editor-lesson-count">
                              {chapterLessons.length} {chapterLessons.length === 1 ? "lesson" : "lessons"}
                            </span>
                            {canEdit && (
                              <div className="course-editor-reorder-buttons">
                                <button
                                  type="button"
                                  aria-label={`Move ${chapter.title} up`}
                                  disabled={busy || chapterIndex === 0}
                                  onClick={() => void moveChapter(chapter.id, chapterIndex - 1)}
                                >
                                  <ArrowUp aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move ${chapter.title} down`}
                                  disabled={busy || chapterIndex === chapters.length - 1}
                                  onClick={() => void moveChapter(chapter.id, chapterIndex + 1)}
                                >
                                  <ArrowDown aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${chapter.title}`}
                                  onClick={() => void removeChapter(chapter)}
                                >
                                  <Trash2 aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>
                          {!collapsed && (
                            <>
                              <ol className="course-editor-lesson-list">
                                {chapterLessons.map((lesson, lessonIndex) => (
                                  <li
                                    key={lesson.id}
                                    draggable={canEdit}
                                    className={selectedLessonId === lesson.id ? "is-selected" : ""}
                                    onDragStart={(event) => {
                                      event.stopPropagation();
                                      event.dataTransfer.setData("text/plain", lesson.id);
                                      event.dataTransfer.effectAllowed = "move";
                                      setDraggedLessonId(lesson.id);
                                    }}
                                    onDragEnd={() => setDraggedLessonId(null)}
                                    onDragOver={(event) => event.preventDefault()}
                                    onDrop={(event) => {
                                      event.stopPropagation();
                                      handleLessonDrop(event, lesson);
                                    }}
                                  >
                                    {canEdit && (
                                      <span className="course-editor-drag-handle" aria-label="Drag to reorder lesson">
                                        <GripVertical aria-hidden="true" />
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="course-editor-lesson-select"
                                      aria-pressed={selectedLessonId === lesson.id}
                                      onClick={() => {
                                        setLessonFormType(lesson.lesson_type);
                                        setLessonVideoProvider(lesson.video_provider ?? "youtube");
                                        setSelectedLessonId(lesson.id);
                                      }}
                                    >
                                      <span className="course-editor-lesson-type">{lesson.lesson_type}</span>
                                      <strong>{lesson.title}</strong>
                                      {lesson.is_free && <span className="course-editor-free-badge">Free preview</span>}
                                      {lesson.is_published && <span className="course-editor-published-dot">Published</span>}
                                    </button>
                                    {canEdit && (
                                      <div className="course-editor-reorder-buttons">
                                        <button
                                          type="button"
                                          aria-label={`Move ${lesson.title} up`}
                                          disabled={busy || lessonIndex === 0}
                                          onClick={() => void moveLesson(lesson.id, chapter.id, lessonIndex - 1)}
                                        >
                                          <ArrowUp aria-hidden="true" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Move ${lesson.title} down`}
                                          disabled={busy || lessonIndex === chapterLessons.length - 1}
                                          onClick={() => void moveLesson(lesson.id, chapter.id, lessonIndex + 1)}
                                        >
                                          <ArrowDown aria-hidden="true" />
                                        </button>
                                      </div>
                                    )}
                                  </li>
                                ))}
                              </ol>
                              {canEdit && (
                                <button
                                  className="course-editor-add-lesson"
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void createLesson(chapter.id)}
                                >
                                  <Plus aria-hidden="true" /> Add lesson
                                </button>
                              )}
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
                {canEdit && chapters.length > 0 && (
                  <button
                    className="course-editor-add-chapter"
                    type="button"
                    disabled={busy}
                    onClick={() => void createChapter()}
                  >
                    <Plus aria-hidden="true" /> Add chapter
                  </button>
                )}
              </section>

              {selectedLesson ? (
                <section
                  ref={panelRef}
                  className="course-editor-lesson-panel"
                  aria-labelledby="course-editor-lesson-heading"
                  role={isMobile ? "dialog" : undefined}
                  aria-modal={isMobile || undefined}
                  tabIndex={isMobile ? -1 : undefined}
                  onKeyDown={(event) => {
                    if (isMobile && event.key === "Escape") setSelectedLessonId(null);
                    if (isMobile && event.key === "Tab") {
                      const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
                        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
                      );
                      const first = focusable[0];
                      const last = focusable[focusable.length - 1];
                      if (first && last && event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                      } else if (
                        first &&
                        last &&
                        event.shiftKey &&
                        document.activeElement === event.currentTarget
                      ) {
                        event.preventDefault();
                        last.focus();
                      } else if (last && !event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                      }
                    }
                  }}
                >
                  <div className="course-editor-panel-heading">
                    <div>
                      <small>EDITING LESSON · CHAPTER {chapters.findIndex((item) => item.id === selectedLesson.chapter_id) + 1}</small>
                      <h2 id="course-editor-lesson-heading">{selectedLesson.title}</h2>
                    </div>
                    <button
                      type="button"
                      className="course-editor-panel-close"
                      aria-label="Close lesson editor"
                      onClick={() => setSelectedLessonId(null)}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                  {canEdit ? (
                    <form
                      id="course-editor-lesson-form"
                      key={selectedLesson.id}
                      className="course-editor-lesson-form"
                      onSubmit={saveLesson}
                    >
                      <label>
                        Title
                        <input name="title" defaultValue={selectedLesson.title} required maxLength={120} />
                      </label>
                      <label>
                        Chapter
                        <select name="chapter_id" defaultValue={selectedLesson.chapter_id}>
                          {chapters.map((chapter) => (
                            <option key={chapter.id} value={chapter.id}>{chapter.title}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Lesson type
                        <select
                          name="lesson_type"
                          value={lessonFormType}
                          onChange={(event) => {
                            if (isLessonType(event.currentTarget.value)) {
                              setLessonFormType(event.currentTarget.value);
                            }
                          }}
                        >
                          <option value="video">Video</option>
                          <option value="text">Text</option>
                          <option value="quiz">Quiz · Phase 6</option>
                          <option value="assignment">Assignment · Phase 7</option>
                          <option value="material">Material</option>
                        </select>
                      </label>
                      {lessonFormType === "video" && (
                        <>
                          <label>
                            Video source
                            <select
                              name="video_provider"
                              value={lessonVideoProvider}
                              onChange={(event) => {
                                if (event.currentTarget.value === "youtube" || event.currentTarget.value === "bunny") {
                                  setLessonVideoProvider(event.currentTarget.value);
                                }
                              }}
                            >
                              <option value="youtube">YouTube</option>
                              <option value="bunny">Bunny Stream</option>
                            </select>
                          </label>
                          <label>
                            Video ID or link
                            <input
                              name="video_ref"
                              type="text"
                              ref={videoRefInput}
                              defaultValue={selectedLesson.video_ref ?? ""}
                              placeholder="Video ID or URL"
                            />
                          </label>
                          {lessonVideoProvider === "bunny" && (
                            <BunnyVideoUpload
                              courseId={course.id}
                              lessonTitle={selectedLesson.title}
                              onUploaded={(videoId) => {
                                if (videoRefInput.current) videoRefInput.current.value = videoId;
                              }}
                            />
                          )}
                        </>
                      )}
                      {lessonFormType === "text" && (
                        <label>
                          Lesson content
                          <textarea
                            name="text_content"
                            rows={8}
                            maxLength={50000}
                            defaultValue={selectedLesson.text_content ?? ""}
                          />
                        </label>
                      )}
                      {lessonFormType === "material" && (
                        <label>
                          Material URL
                          <input
                            name="material_url"
                            type="url"
                            defaultValue={selectedLesson.material_url ?? ""}
                            placeholder="https://"
                          />
                        </label>
                      )}
                      {(lessonFormType === "quiz" ||
                        lessonFormType === "assignment") && (
                        <p className="course-editor-placeholder">
                          {lessonFormType === "quiz"
                            ? "Quiz building will be available in Phase 6."
                            : "Assignment activities will be available in Phase 7."}
                        </p>
                      )}
                      <label>
                        Description
                        <textarea
                          name="description"
                          rows={3}
                          maxLength={2000}
                          defaultValue={selectedLesson.description}
                        />
                      </label>
                      <label className="course-editor-toggle">
                        <input
                          name="is_free"
                          type="checkbox"
                          defaultChecked={selectedLesson.is_free}
                        />
                        <span>
                          <strong>Free preview</strong>
                          <small>Anyone signed in can watch this lesson before enrolling.</small>
                        </span>
                      </label>
                      <label className="course-editor-toggle">
                        <input
                          name="is_published"
                          type="checkbox"
                          defaultChecked={selectedLesson.is_published}
                        />
                        <span>
                          <strong>Published</strong>
                          <small>Visible to enrolled students.</small>
                        </span>
                      </label>
                      <div className="course-editor-lesson-actions">
                        <button
                          type="button"
                          className="course-editor-danger-link"
                          disabled={busy}
                          onClick={() => void deleteLesson(selectedLesson)}
                        >
                          Delete lesson
                        </button>
                        <button className="course-editor-save" type="submit" disabled={busy}>
                          <Save aria-hidden="true" />
                          {busy ? "Saving..." : "Save lesson"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <dl className="course-editor-readonly">
                      <div><dt>Type</dt><dd>{selectedLesson.lesson_type}</dd></div>
                      <div><dt>Description</dt><dd>{selectedLesson.description || "No description provided."}</dd></div>
                      <div><dt>Visibility</dt><dd>{selectedLesson.is_published ? "Published" : "Draft"}</dd></div>
                    </dl>
                  )}
                  {canEdit && renderMobileFooter()}
                </section>
              ) : (
                <section className="course-editor-lesson-empty">
                  <ImagePlus aria-hidden="true" />
                  <h2>Select a lesson</h2>
                  <p>Choose a lesson in the course outline to view or edit its details.</p>
                </section>
              )}
            </div>
          </section>
        )}

        {activeTab === "details" && (
          <section className="course-editor-tab-panel">
            <h2>{activeTabHeading}</h2>
            {canEdit ? (
              <>
                <form
                  id="course-editor-details-form"
                  className="course-editor-details-form"
                  key={`${course.id}:${course.title}:${course.duration_label ?? ""}:${course.medium ?? ""}:${course.batch_start_date ?? ""}:${course.description}`}
                  onSubmit={saveCourse}
                >
                  <label>
                    Course title
                    <input name="title" defaultValue={course.title} maxLength={120} required />
                  </label>
                  <label>
                    Description
                    <textarea name="description" rows={6} maxLength={2000} defaultValue={course.description} />
                  </label>
                  <label>
                    Course duration
                    <input name="duration_label" type="text" maxLength={100} defaultValue={course.duration_label ?? ""} placeholder="e.g. 6 Months" />
                  </label>
                  <label>
                    Medium
                    <input name="medium" type="text" maxLength={60} defaultValue={course.medium ?? ""} placeholder="e.g. Online" />
                  </label>
                  <label>
                    Batch starting date
                    <input name="batch_start_date" type="date" defaultValue={course.batch_start_date ?? ""} />
                  </label>
                  {canManage ? (
                    <label>
                      Price (INR)
                      <input name="price_inr" type="number" min={0} step={1} defaultValue={course.price_inr} required />
                    </label>
                  ) : (
                    <div className="course-editor-readonly-price">
                      <span>Price</span><strong>{formatCoursePrice(course.price_inr)}</strong>
                    </div>
                  )}
                  <button className="course-editor-save" type="submit" disabled={busy}>
                    <Save aria-hidden="true" /> {busy ? "Saving changes…" : "Save changes"}
                  </button>
                </form>
                <CourseThumbnailMediaField
                  key={course.id}
                  courseId={course.id}
                  initialPreviewUrl={thumbnailUrl}
                  onThumbnailChanged={(path) => setCourse((current) => ({ ...current, thumbnail_path: path }))}
                />
              </>
            ) : (
              <dl className="course-editor-readonly">
                <div><dt>Title</dt><dd>{course.title}</dd></div>
                <div><dt>Description</dt><dd>{course.description || "No description provided."}</dd></div>
                <div><dt>Price</dt><dd>{formatCoursePrice(course.price_inr)}</dd></div>
                <div><dt>Thumbnail</dt><dd>{thumbnailUrl ? "Uploaded" : "Not set"}</dd></div>
              </dl>
            )}
          </section>
        )}

        {activeTab === "instructors" && (
          <section className="course-editor-tab-panel">
            <h2>{activeTabHeading}</h2>
            <ul className="course-editor-members">
              {members.map((member) => (
                <li key={member.user_id}>
                  <span className="course-editor-member-avatar" aria-hidden="true">
                    {member.user_id.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="course-editor-member-id">Member {member.user_id.slice(-8)}</span>
                  <span className={`course-editor-member-role role-${member.role}`}>{member.role}</span>
                  {canManage && member.role !== "owner" && (
                    <button
                      type="button"
                      aria-label={`Remove ${member.role} ${member.user_id.slice(-8)}`}
                      disabled={busy}
                      onClick={() => void removeMember(member)}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {canManage && (
              <form className="course-editor-member-form" onSubmit={saveMember}>
                <h3>Add instructor or assistant</h3>
                <label>
                  User ID
                  <input name="user_id" type="text" required pattern="[0-9a-fA-F-]{36}" />
                </label>
                <label>
                  Course role
                  <select name="role" defaultValue="instructor">
                    <option value="instructor">Instructor · can edit content</option>
                    <option value="assistant">Assistant · view only</option>
                  </select>
                </label>
                <button className="course-editor-save" type="submit" disabled={busy}>
                  <Plus aria-hidden="true" /> Add member
                </button>
              </form>
            )}
          </section>
        )}

        {activeTab === "settings" && (
          <section className="course-editor-tab-panel">
            <h2>{activeTabHeading}</h2>
            <div className="course-editor-settings-card">
              <span className="eyebrow">PUBLICATION</span>
              <h3>Course visibility</h3>
              <p>
                {course.workflow_status === "published"
                  ? "This course is visible in the course library."
                  : course.workflow_status === "pending_review"
                    ? "This course is ready for review."
                    : "This course is a draft and is not visible to learners."}
              </p>
              <div className="course-editor-settings-status">
                <span>Status</span>
                <strong>{course.workflow_status.replace("_", " ")}</strong>
              </div>
              {!readiness.isReady && (
                <p className="course-editor-readiness-hint">
                  Complete the course title, description, and price before submitting. Thumbnail and lessons are optional.
                </p>
              )}
            </div>
            {canEdit && (
              <button
                className="course-editor-submit"
                type="button"
                disabled={busy || (course.workflow_status !== "published" && !readiness.isReady)}
                onClick={() => void changeWorkflow()}
              >
                {course.workflow_status === "draft"
                  ? "Submit for review"
                  : course.workflow_status === "pending_review"
                    ? "Publish course"
                    : "Unpublish course"}
              </button>
            )}
          </section>
        )}

        {notice && (
          <p
            className={`course-editor-feedback${/could not|couldn't|required|permission|not valid|missing|failed/i.test(notice) ? " is-error" : ""}`}
            role={/could not|couldn't|required|permission|not valid|missing|failed/i.test(notice) ? "alert" : "status"}
          >
            {notice}
          </p>
        )}
        {canEdit &&
          !(activeTab === "content" && selectedLesson) &&
          renderMobileFooter()}
      </section>
    </div>
  );
}
