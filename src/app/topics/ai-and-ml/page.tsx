import type { Metadata } from "next";
import { connection } from "next/server";
import { TopicPage, type TopicPageContent } from "@/components/topic-page";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";
import { publicMetadata } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";

const description =
  "Explore AI and machine learning courses on PunjabSkillUp. See course descriptions, curriculum, teaching medium and fees, then learn with video lessons and AI study support.";

export const metadata: Metadata = publicMetadata(
  "AI & Machine Learning Courses | PunjabSkillUp",
  description,
  "/topics/ai-and-ml",
);

const content: TopicPageContent = {
  title: "AI and ML courses",
  path: "/topics/ai-and-ml",
  intro:
    "Build a practical understanding of artificial intelligence and machine learning, from core ideas to working with data and models. Learn through focused lessons and revisit concepts as you practise.",
  learning: [
    "Machine learning basics and common ways models learn from examples",
    "Python foundations for working with data and building simple programs",
    "Preparing, exploring and handling data responsibly",
    "Choosing an approach for a straightforward learning problem",
    "Building, testing and using machine learning models",
    "Interpreting results and recognising the limits of a model",
  ],
  audience:
    "These lessons are for curious beginners and developing practitioners who want a clearer path into AI and machine learning. You can start with the fundamentals and build your confidence step by step.",
  faqs: [
    {
      question: "Do I need prior machine learning experience?",
      answer: "No prior machine learning experience is needed to begin with the introductory ideas. Each learner should check individual course prerequisites before starting.",
    },
    {
      question: "Will I use Python?",
      answer: "Python is one of the practical topics covered in this area. Course lessons explain which tools and setup are needed for their activities.",
    },
    {
      question: "How can the AI study helper help?",
      answer: "You can use it to review a lecture summary, ask questions grounded in the lesson, or practise with a quiz based on what was taught.",
    },
  ],
};

export default async function AiAndMlTopicPage() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_published_course_catalog");
  const publishedCourses = (data ?? []) as PublishedCourseCatalogEntry[];
  const courses = error
    ? []
    : publishedCourses
        .filter((course) => /\b(ai|ml)\b|machine learning|artificial intelligence/i.test(`${course.title} ${course.description}`))
        .map(({ slug, title, description: courseDescription, price_inr, duration_label, medium }) => ({
          slug,
          title,
          description: courseDescription,
          price_inr,
          duration_label,
          medium,
        }));

  if (error) {
    console.error("Could not load AI and ML courses for the topic page.", error.message);
  }

  return <TopicPage content={{ ...content, courses }} />;
}
