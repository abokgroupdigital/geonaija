"use server";

import prisma from "../lib/prisma";

export async function getStateDetails(iso: string) {
  return prisma.state.findUnique({
    where: { id: iso },
    include: { resources: true },
  });
}

export async function getStats() {
  const [statesWithData, totalResources] = await Promise.all([
    prisma.state.count(),
    prisma.resource.count(),
  ]);
  return { statesWithData, totalResources };
}
export async function getAllStatesLite() {
  return prisma.state.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
export async function getStateDetailsByName(name: string) {
  return prisma.state.findUnique({
    where: { name },
    include: { resources: true },
  });
}
export async function getAllResources() {
  return prisma.resource.findMany({
    include: { state: { select: { name: true, geopoliticalZone: true } } },
    orderBy: { name: "asc" },
  });
}
export type QuizQuestion = {
  id: string;
  category: string;
  stateName: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickWrongOptions<T>(correct: T, pool: T[], count: number): T[] {
  const unique = [...new Set(pool)].filter((x) => x !== correct);
  return shuffle(unique).slice(0, count);
}

export async function getQuizQuestions(count: number = 10): Promise<QuizQuestion[]> {
  const states = await prisma.state.findMany({ include: { resources: true } });
  if (states.length < 4) return [];

  const zoneLabels: Record<string, string> = {
    NORTH_CENTRAL: "North Central",
    NORTH_EAST: "North East",
    NORTH_WEST: "North West",
    SOUTH_EAST: "South East",
    SOUTH_SOUTH: "South South",
    SOUTH_WEST: "South West",
  };

  const builders: Array<(s: (typeof states)[number]) => QuizQuestion | null> = [
    (s) => ({
      id: `${s.id}-capital`,
      category: "Capitals",
      stateName: s.name,
      question: `What is the capital of ${s.name} State?`,
      correctAnswer: s.capital,
      options: shuffle([s.capital, ...pickWrongOptions(s.capital, states.map((x) => x.capital), 3)]),
      explanation: `${s.capital} is the capital of ${s.name} State.`,
    }),
    (s) =>
      s.governorName
        ? {
            id: `${s.id}-governor`,
            category: "Government",
            stateName: s.name,
            question: `Who is the Governor of ${s.name} State?`,
            correctAnswer: s.governorName,
            options: shuffle([
              s.governorName,
              ...pickWrongOptions(
                s.governorName,
                states.map((x) => x.governorName).filter((g): g is string => !!g),
                3
              ),
            ]),
            explanation: `${s.governorName} is the Governor of ${s.name} State.`,
          }
        : null,
    (s) => ({
      id: `${s.id}-zone`,
      category: "Geography",
      stateName: s.name,
      question: `Which geopolitical zone is ${s.name} State in?`,
      correctAnswer: zoneLabels[s.geopoliticalZone],
      options: shuffle([
        zoneLabels[s.geopoliticalZone],
        ...pickWrongOptions(zoneLabels[s.geopoliticalZone], Object.values(zoneLabels), 3),
      ]),
      explanation: `${s.name} State is in the ${zoneLabels[s.geopoliticalZone]} geopolitical zone.`,
    }),
    (s) =>
      s.resources.length > 0
        ? {
            id: `${s.id}-resource`,
            category: "Natural Resources",
            stateName: s.name,
            question: `Which of these natural resources is found in ${s.name} State?`,
            correctAnswer: s.resources[0].name,
            options: shuffle([
              s.resources[0].name,
              ...pickWrongOptions(
                s.resources[0].name,
                states.flatMap((x) => x.resources.map((r) => r.name)),
                3
              ),
            ]),
            explanation: `${s.resources[0].name} is one of ${s.name} State's natural resources.`,
          }
        : null,
    (s) => ({
      id: `${s.id}-created`,
      category: "History",
      stateName: s.name,
      question: `When was ${s.name} State created?`,
      correctAnswer: s.dateCreated,
      options: shuffle([s.dateCreated, ...pickWrongOptions(s.dateCreated, states.map((x) => x.dateCreated), 3)]),
      explanation: `${s.name} State was created on ${s.dateCreated}.`,
    }),
  ];

  const pool: QuizQuestion[] = [];
  for (const s of states) {
    for (const build of builders) {
      const q = build(s);
      if (q && q.options.length === 4) pool.push(q);
    }
  }

  return shuffle(pool).slice(0, count);
}

export async function submitContactMessage(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  type ContactMessageModel = {
    create: (args: { data: typeof data }) => Promise<unknown>;
  };

  const contactMessageModel = (
    prisma as typeof prisma & { contactMessage?: ContactMessageModel }
  ).contactMessage;

  if (!contactMessageModel?.create) {
    return { success: false, message: "Contact form storage is not configured for this project." };
  }

  await contactMessageModel.create({ data });
  return { success: true };
}

export async function getCurriculumOverview() {
  type CurriculumTopicModel = {
    findMany: (args: { select: { subject: true; level: true } }) => Promise<Array<{ subject: string; level: string }>>;
  };

  const curriculumTopicModel = (
    prisma as typeof prisma & { curriculumTopic?: CurriculumTopicModel }
  ).curriculumTopic;

  if (!curriculumTopicModel?.findMany) {
    return [];
  }

  const topics = await curriculumTopicModel.findMany({ select: { subject: true, level: true } });
  const map = new Map<string, { subject: string; level: string; count: number }>();
  for (const t of topics) {
    const key = `${t.level}::${t.subject}`;
    if (!map.has(key)) map.set(key, { subject: t.subject, level: t.level, count: 0 });
    map.get(key)!.count++;
  }
  return Array.from(map.values());
}

export async function getCurriculumTopics(level: string, subject: string) {
  type CurriculumTopicModel = {
    findMany: (args: { where: { level: string; subject: string } }) => Promise<Array<{ term: string; week: string }>>;
  };

  const curriculumTopicModel = (
    prisma as typeof prisma & { curriculumTopic?: CurriculumTopicModel }
  ).curriculumTopic;

  if (!curriculumTopicModel?.findMany) {
    return [];
  }

  const topics = await curriculumTopicModel.findMany({ where: { level: level as string, subject } });
  const termOrder: Record<string, number> = { FIRST: 0, SECOND: 1, THIRD: 2 };
  return topics.sort((a: { term: string; week: string }, b: { term: string; week: string }) => {
    if (a.term !== b.term) return termOrder[a.term] - termOrder[b.term];
    return parseInt(a.week) - parseInt(b.week);
  });

}