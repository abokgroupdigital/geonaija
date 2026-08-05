import { getQuizQuestions } from "../../actions";
import QuizClient from "./QuizClient";

export const dynamic = "force-dynamic";

export default async function QuizPage() {
  const questions = await getQuizQuestions(10);
  return <QuizClient initialQuestions={questions} />;
}