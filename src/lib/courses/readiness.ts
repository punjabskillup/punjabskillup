export type CourseReadinessCourse = {
  title: string | null;
  description: string | null;
  thumbnail_path: string | null;
  thumbnail_url: string | null;
  price_inr: number | null;
};

export type CourseReadinessLesson = {
  is_published: boolean;
};

export type CourseReadiness = {
  details: boolean;
  thumbnail: boolean;
  price: boolean;
  lessons: boolean;
  publishedLessonCount: number;
  completedCount: number;
  isReady: boolean;
};

export function calculateCourseReadiness(
  course: CourseReadinessCourse,
  lessons: CourseReadinessLesson[],
): CourseReadiness {
  const details = Boolean(course.title?.trim() && course.description?.trim());
  const thumbnail = Boolean(course.thumbnail_path || course.thumbnail_url);
  const price =
    typeof course.price_inr === "number" &&
    Number.isSafeInteger(course.price_inr) &&
    course.price_inr >= 0;
  const publishedLessonCount = lessons.filter(
    (lesson) => lesson.is_published,
  ).length;
  const lessonReady = publishedLessonCount >= 3;
  const completedCount = [details, thumbnail, price, lessonReady].filter(
    Boolean,
  ).length;

  return {
    details,
    thumbnail,
    price,
    lessons: lessonReady,
    publishedLessonCount,
    completedCount,
    isReady: completedCount === 4,
  };
}
