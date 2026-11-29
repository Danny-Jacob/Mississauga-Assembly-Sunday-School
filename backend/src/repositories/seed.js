const art = (name) => "/art/" + name + ".webp";
const roadAlt =
  "A sunlit road winds through olive trees and warm-coloured hills.";
const gardenAlt = "A small red watering can sprinkles a seedling.";
const picnicAlt =
  "A picnic basket and book rest on a checked blanket in a meadow.";
const verse = "Thou shalt love thy neighbour as thyself.";
const verseRef = "Matthew 22:39 (KJV, excerpt)";
function calendar(offset) {
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const n = Object.fromEntries(local.map((p) => [p.type, p.value]));
  const sunday = new Date(Date.UTC(+n.year, +n.month - 1, +n.day));
  sunday.setUTCDate(
    sunday.getUTCDate() + ((7 - sunday.getUTCDay()) % 7) + offset,
  );
  return sunday.toISOString().slice(0, 10);
}
const lessonBase = {
  status: "published",
  sample: true,
  ownerId: "editorial",
  video: "",
  resources: [],
};
function exercise(id, prompt, answers, options = [], extra = {}) {
  return {
    id,
    prompt,
    answers,
    options,
    left: [],
    multiple: false,
    hint: "",
    ...extra,
  };
}
export function seedData(withSamples = true) {
  const settings = {
    id: "site",
    schoolName: "Mississauga Assembly Sunday School",
    about:
      "Families can use these weekly lessons to read a Bible passage together, practise a memory verse and bring their questions back to class.",
    faith: "",
    announcement: "",
    verse: withSamples ? verse : "",
    verseRef: withSamples ? verseRef : "",
    featuredLesson: withSamples ? "good-samaritan" : "",
    featuredChallenge: withSamples ? "neighbour-verse" : "",
    featuredEvent: withSamples ? "family-reading-morning" : "",
  };
  if (!withSamples) return { settings: [settings] };
  const lessons = [
    {
      ...lessonBase,
      id: "good-samaritan",
      title: "The Good Samaritan",
      date: calendar(0),
      reference: "Luke 10:25–37",
      theme: "Showing mercy",
      ageGroup: "All ages",
      intro:
        "Who is my neighbour? Follow a traveller’s journey and discover what kindness looks like in action.",
      body: "Read Luke 10:25–37 together. In response to a question about loving our neighbour, Jesus tells of a traveller who is hurt on the road. Two people pass him by. A Samaritan stops.\n\nNotice the practical things the Samaritan does. He tends the man’s wounds, takes him to an inn and provides for his care. At the end of the story, Jesus asks which person acted as a neighbour.\n\nThink of a small, safe way to show mercy this week. You might include someone who is alone or ask a trusted adult to help someone in need.",
      points: [
        "Notice the person who needs care.",
        "Mercy can take time and practical action.",
        "Ask a trusted adult for help when someone may be hurt.",
      ],
      verse,
      verseRef,
      questions: [
        "Which actions showed that the Samaritan cared?",
        "Who could you include or encourage this week?",
      ],
      image: art("road"),
      imageAlt: roadAlt,
      resources: [
        {
          label: "Family discussion sheet (.txt)",
          url: "/resources/neighbour-discussion.txt",
        },
      ],
    },
    {
      ...lessonBase,
      id: "seeds-and-soil",
      title: "Seeds and good soil",
      date: calendar(-7),
      reference: "Mark 4:1–20",
      theme: "Listening carefully",
      ageGroup: "Ages 7–9",
      intro:
        "Read the parable of the sower and follow what happens to seeds in different places.",
      body: "Read Mark 4:1–9. Name the four places where the seed lands. What happens in each place?\n\nRead verses 13–20 with a grown-up. What does Jesus say the seed represents? Talk about one part of the passage you want to remember.",
      points: [
        "Listen closely to the story.",
        "Look for Jesus’ explanation in the passage.",
      ],
      questions: [
        "Where did the plants grow well?",
        "What question would you like to ask about this passage?",
      ],
      verse: "The sower soweth the word.",
      verseRef: "Mark 4:14 (KJV)",
      image: art("garden"),
      imageAlt: gardenAlt,
    },
    {
      ...lessonBase,
      id: "daily-bread",
      title: "Our daily bread",
      date: calendar(-14),
      reference: "Matthew 6:9–13",
      theme: "Prayer",
      ageGroup: "Ages 4–6",
      intro:
        "Explore a short prayer and think about the ordinary things we need each day.",
      body: "Read Matthew 6:9–13 with someone. Pause at the words about daily bread. Talk about the things your family needs today.\n\nDraw a picture of something you are thankful for. You can use it as a reminder during prayer.",
      points: [
        "Jesus teaches his listeners how to pray.",
        "We can bring everyday needs into prayer.",
      ],
      questions: [
        "What does your family use every day?",
        "What would you like to give thanks for?",
      ],
      verse: "Give us this day our daily bread.",
      verseRef: "Matthew 6:11 (KJV)",
      image: art("picnic"),
      imageAlt: picnicAlt,
    },
  ];
  const specs = [
    [
      "neighbour-verse",
      "Love your neighbour",
      "blanks",
      "good-samaritan",
      "Fill in each missing word from the memory verse.",
      [
        exercise(
          "verse",
          "Thou shalt ___ thy neighbour as ___.",
          ["love", "thyself"],
          [],
          { hint: "Read the second part of Matthew 22:39 aloud." },
        ),
      ],
    ],
    [
      "mercy-in-action",
      "Mercy in action",
      "choice",
      "good-samaritan",
      "Select all the things the Samaritan did for the traveller.",
      [
        exercise(
          "acts",
          "How did the Samaritan care for the man?",
          ["Tended his wounds", "Took him to an inn"],
          [
            "Walked past",
            "Took him to an inn",
            "Tended his wounds",
            "Left him alone",
          ],
          { multiple: true, hint: "Look in Luke 10:34." },
        ),
      ],
    ],
    [
      "order-the-story",
      "Along the road",
      "sequence",
      "good-samaritan",
      "Move the story steps into the order you read them.",
      [
        exercise("sequence", "What happened first, next and last?", [
          "A traveller was hurt",
          "A Samaritan stopped",
          "The traveller was taken to an inn",
        ]),
      ],
    ],
    [
      "soil-pairs",
      "Match the soils",
      "match",
      "seeds-and-soil",
      "Match each place with what happened to the seed.",
      [
        exercise(
          "pair",
          "What happened in each place?",
          [
            "Birds ate the seed",
            "Thorns choked the plants",
            "The plants produced a crop",
          ],
          [],
          { left: ["The path", "Among thorns", "Good soil"] },
        ),
      ],
    ],
    [
      "who-stopped",
      "Who stopped to help?",
      "boolean",
      "good-samaritan",
      "Decide whether the statement agrees with the story.",
      [
        exercise(
          "true",
          "The Samaritan stopped to help the injured traveller.",
          ["True"],
        ),
      ],
    ],
    [
      "bread-words",
      "Words of prayer",
      "words",
      "daily-bread",
      "Choose the missing words in verse order.",
      [
        exercise(
          "bread",
          "Give us this ___ our daily ___.",
          ["day", "bread"],
          ["night", "bread", "day", "water"],
        ),
      ],
    ],
  ];
  const challenges = specs.map(
    ([id, title, type, lessonId, instructions, questions]) => ({
      ...lessonBase,
      id,
      title,
      type,
      lessonId,
      instructions,
      questions,
      difficulty: ["sequence", "match"].includes(type) ? "Growing" : "Beginner",
      reference:
        id === "neighbour-verse"
          ? "Matthew 22:39"
          : lessons.find((l) => l.id === lessonId).reference,
      successMessage:
        "You remembered the passage. Share one thing you learned with someone this week!",
    }),
  );
  const events = [
    {
      ...lessonBase,
      id: "family-reading-morning",
      title: "Family Bible morning",
      date: calendar(7),
      category: "Family gathering",
      stage: "upcoming",
      description:
        "Sample event for planning a family reading morning. An approved schedule and gathering details can be added by the church team.",
      image: art("picnic"),
      imageAlt: picnicAlt,
      gallery: [],
    },
    {
      ...lessonBase,
      id: "garden-of-kindness",
      title: "Vacation Bible School",
      date: calendar(-56),
      category: "Vacation Bible School",
      stage: "completed",
      description:
        "An example gallery for a past VBS programme. The illustrations show how a gallery can be arranged until the church supplies approved photographs.",
      image: art("garden"),
      imageAlt: gardenAlt,
      gallery: [
        { url: art("garden"), alt: gardenAlt },
        { url: art("picnic"), alt: picnicAlt },
      ],
    },
  ];
  const faqs = [
    [
      "Why do we attend Sunday School?",
      "Sunday School Lessons",
      "Sunday School gives children time to read a Bible passage with others, talk through questions and remember what they have learned.",
    ],
    [
      "Why is reading the Bible important?",
      "Bible and Scripture",
      "Reading a whole passage helps us understand who is speaking, what happens and how the verses fit together.",
    ],
    [
      "What is the purpose of memory verses?",
      "Sunday School Lessons",
      "Learning a short passage by heart lets you recall it later. Try saying the verse aloud and then reading the verses around it.",
    ],
    [
      "How can we grow in our faith?",
      "Christian Living",
      "Try reading a passage with a trusted adult, talking about a question and returning to the passage during the week.",
    ],
    [
      "What can we learn from biblical stories?",
      "Bible and Scripture",
      "Look at a character’s choices and their consequences. Ask what the passage tells you and what questions you still have.",
    ],
  ].map(([title, category, answer], i) => ({
    ...lessonBase,
    id: "starter-" + (i + 1),
    title,
    category,
    answer,
  }));
  return {
    settings: [settings],
    lessons,
    challenges,
    events,
    faqs,
    teachers: [],
  };
}
