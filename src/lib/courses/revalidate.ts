import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateCourseViews(courseId?: string, slug?: string) {
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/instructor");
  revalidatePath("/dashboard");
  revalidatePath("/manage/courses");
  if (courseId) {
    revalidatePath(`/courses/${courseId}`);
    revalidatePath(`/manage/courses/${courseId}`);
    revalidatePath(`/instructor/courses/${courseId}`);
  }
  if (slug) revalidatePath(`/courses/${slug}`);
}
