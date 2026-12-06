export type Role = "ADMIN" | "TEACHER";
export type Editorial = "draft" | "review" | "published" | "archived";
export type Kind = "lessons" | "challenges" | "events" | "teachers" | "faqs";
export type Activity =
  "blanks" | "choice" | "sequence" | "match" | "boolean" | "words";
export interface Meta {
  id: string;
  title: string;
  sample?: boolean;
  status?: Editorial;
  revision?: number;
  updatedAt?: string;
  ownerId?: string;
}
export interface Resource {
  label: string;
  url: string;
}
export interface Picture {
  url: string;
  alt: string;
}
export interface Lesson extends Meta {
  date: string;
  reference: string;
  theme: string;
  ageGroup: string;
  intro: string;
  body: string;
  points: string[];
  verse: string;
  verseRef: string;
  questions: string[];
  image: string;
  imageAlt: string;
  video: string;
  resources: Resource[];
}
export interface Exercise {
  id: string;
  prompt: string;
  options: string[];
  left: string[];
  slots?: number;
  answers?: string[];
  multiple: boolean;
  hint: string;
}
export interface Challenge extends Meta {
  type: Activity;
  difficulty: string;
  lessonId: string;
  reference: string;
  instructions: string;
  successMessage?: string;
  questions: Exercise[];
}
export interface Gathering extends Meta {
  date: string;
  category: string;
  stage: "upcoming" | "completed";
  description: string;
  image: string;
  imageAlt: string;
  gallery: Picture[];
  video: string;
}
export interface Teacher extends Meta {
  role: string;
  bio: string;
  ageGroup: string;
  image: string;
  imageAlt: string;
}
export interface FAQ extends Meta {
  category: string;
  answer: string;
}
export type PageCopy = Record<string, {title:string; intro:string}>;
export interface Settings {
  pageCopy?: PageCopy;
  schoolName: string;
  about: string;
  faith: string;
  announcement: string;
  verse: string;
  verseRef: string;
  featuredLesson: string;
  featuredChallenge: string;
  featuredEvent: string;
  revision?: number;
}
export interface HomeData {
  settings: Settings;
  lesson: Lesson | null;
  challenge: Challenge | null;
  upcoming: Gathering[];
  previous: Gathering[];
  teachers: Teacher[];
}
export interface Account {
  id: string;
  username: string;
  role: Role;
  active: boolean;
  revision?: number;
}
export interface PageData<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
export const activityNames: Record<Activity, string> = {
  blanks: "Fill in the blanks",
  choice: "Multiple choice",
  sequence: "Put it in order",
  match: "Match the pairs",
  boolean: "True or false",
  words: "Choose the words",
};
export const ageGroups = ["All ages", "Ages 4–6", "Ages 7–9", "Ages 10–12"];
export const categories = [
  "Bible and Scripture",
  "Sunday School Lessons",
  "Christian Living",
  "General Questions",
];
export const difficulties = ["Beginner", "Growing", "Stretch"];
export const dateLabel = (date: string, short = false) =>
  new Intl.DateTimeFormat(
    "en-CA",
    short
      ? { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }
      : { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" },
  ).format(new Date(date.slice(0, 10) + "T12:00:00Z"));
