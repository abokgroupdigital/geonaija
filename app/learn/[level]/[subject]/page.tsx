import { getCurriculumTopics } from "../../../actions";

type CurriculumTopic = {
  id?: string | number;
  slug?: string;
  name?: string;
  title?: string;
  term?: string;
  week?: string;
};

type TopicListClientProps = {
  level: string;
  subject: string;
  topics: CurriculumTopic[];
};

function getTopicLabel(topic: CurriculumTopic) {
  if (topic?.name) return topic.name;
  if (topic?.title) return topic.title;
  if (topic?.term && topic?.week) return `${topic.term} · ${topic.week}`;
  if (topic?.term) return topic.term;
  if (topic?.week) return topic.week;
  return String(topic);
}

function TopicListClient({ level, subject, topics }: TopicListClientProps) {
  return (
    <div>
      <h1>{subject}</h1>
      <p>Level: {level}</p>
      <ul>
        {topics.map((topic: CurriculumTopic, index: number) => (
          <li key={topic?.id ?? topic?.slug ?? index}>
            {getTopicLabel(topic)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ level: string; subject: string }>;
}) {
  const { level, subject } = await params;
  const decodedSubject = decodeURIComponent(subject);
  const topics = await getCurriculumTopics(level, decodedSubject);
  return <TopicListClient level={level} subject={decodedSubject} topics={topics} />;
}