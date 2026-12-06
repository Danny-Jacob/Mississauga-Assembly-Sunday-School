function appendMissing(rows = [], samples) {
  const ids = new Set(rows.map((row) => row.id));
  return rows.concat(samples.filter((row) => !ids.has(row.id)));
}

// Existing public samples retain their IDs. These additions cover the empty staff queues
// and give each editorial workflow a record that can safely be used for practice.
export function supplement(catalog) {
  const teacher = "initial-teacher";
  const base = { ownerId: "initial-admin", sample: true };
  const profiles = [
    [
      "mira-ellis",
      "Mira Ellis",
      "Early years teacher",
      "Ages 4–6",
      "Mira uses picture cards and familiar songs to help younger children retell a Bible story in their own words.",
      "published",
    ],
    [
      "theo-martin",
      "Theo Martin",
      "Bible activities teacher",
      "Ages 7–9",
      "Theo invites children to draw story maps and ask one question about each stop along the way.",
      "published",
    ],
    [
      "jo-alden",
      "Jo Alden",
      "Discussion group leader",
      "Ages 10–12",
      "Jo helps older students compare passages and make room for quieter voices during group discussion.",
      "review",
    ],
  ];
  catalog.teachers.push(
    ...profiles.map(([id, title, role, ageGroup, bio, status]) => ({
      ...base,
      id,
      title,
      role,
      ageGroup,
      bio,
      status,
      image: "",
      imageAlt: "",
    })),
  );
  const date = catalog.lessons[0].date;
  catalog.lessons.push({
    ...base,
    ownerId: teacher,
    id: "ruth-in-the-fields",
    status: "draft",
    title: "Ruth in the fields",
    date,
    reference: "Ruth 2:1–12",
    theme: "Making a stranger welcome",
    ageGroup: "Ages 10–12",
    intro:
      "Follow Ruth through a morning of gathering grain and notice who makes room for her.",
    body: "Read Ruth 2:1–12 together. Make two lists: what Ruth asks for and what Boaz offers. Which details help Ruth feel safe? Take turns suggesting a way to welcome a newcomer to class.",
    points: [
      "Notice the practical details of kindness.",
      "Listen before offering help.",
    ],
    verse: "",
    verseRef: "",
    questions: [
      "Why does Ruth ask for permission to glean?",
      "What could a class do for someone visiting for the first time?",
    ],
    image: "",
    imageAlt: "",
    resources: [],
    video: "",
  });
  catalog.challenges.push({
    ...base,
    ownerId: teacher,
    id: "loaves-and-fishes",
    title: "Count the loaves",
    status: "review",
    type: "choice",
    difficulty: "Beginner",
    reference: "John 6:9",
    lessonId: "",
    instructions:
      "Read John 6:9 together, then choose the food the boy brought.",
    questions: [
      {
        id: "basket",
        prompt: "What was in the boy’s basket?",
        answers: ["Five loaves and two fish"],
        options: [
          "Five loaves and two fish",
          "Two loaves and five fish",
          "Grapes and figs",
        ],
        left: [],
        multiple: false,
        hint: "Read what Andrew says.",
      },
    ],
    successMessage: "You found both details in the passage!",
  });
  catalog.events.push({
    ...base,
    id: "story-map-workshop",
    status: "draft",
    title: "Story map workshop",
    date: catalog.events[0].date,
    stage: "upcoming",
    category: "Family workshop",
    description:
      "Sample gathering in the fellowship hall. Families will draw a map of the road to Jericho and mark the places where people chose to help.",
    image: "",
    imageAlt: "",
    gallery: [],
    video: "",
  });
  catalog.faqs.push({
    ...base,
    id: "class-reading-circle",
    title: "Can I listen during the reading circle?",
    status: "archived",
    category: "Sunday School Lessons",
    answer:
      "Yes. Listening is a way to take part. You can share a question afterward or read a short verse with a partner.",
  });
  catalog.settings[0].announcement ||=
    "Sample family reading activity: bring a question about this week’s passage to your next class.";
  const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const prayers = [
    [
      "welcome",
      "Nora Finch",
      "Please pray that our family finds friends as we settle into a new neighbourhood.",
      "pending",
    ],
    [
      "gratitude",
      "",
      "We are thankful for the people who helped us prepare meals this week.",
      "reviewed",
    ],
    [
      "exams",
      "Cal Rowan",
      "Please remember our study group as we prepare for our first exams.",
      "handled",
    ],
  ].map(([id, name, message, status], i) => ({
    id: "sample-prayer-" + id,
    name,
    anonymous: !name,
    email: "",
    message,
    status,
    submittedAt: ago(i + 1),
  }));
  catalog.prayers = appendMissing(catalog.prayers, prayers);
  const questions = [
    [
      "parable",
      "Bible and Scripture",
      "Why did Jesus tell stories about everyday things?",
      "Seeds, lamps and roads were familiar to his listeners. Reading the whole passage helps us see what each story teaches.",
      "approved",
    ],
    [
      "reading",
      "Sunday School Lessons",
      "What can I do when a passage has a word I have never heard?",
      "",
      "pending",
    ],
    [
      "schedule",
      "General Questions",
      "What time does our small group meet this weekend?",
      "This scheduling question was referred to the class leader.",
      "rejected",
    ],
  ].map(([id, category, message, answer, status], i) => ({
    id: "sample-question-" + id,
    sample: true,
    name: "",
    category,
    message,
    answer,
    status,
    submittedAt: ago(i + 1),
  }));
  catalog.questions = appendMissing(catalog.questions, questions);
  return catalog;
}
