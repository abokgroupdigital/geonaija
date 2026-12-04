import { getQuizQuestions } from "../../actions";
import QuizClient from "./QuizClient";
import DbNotice from "../../components/DbNotice";
import { classifyDbError } from "@/lib/db-health";

export const dynamic = "force-dynamic";

export default async function QuizPage() {
  let questions;
  try {
    questions = await getQuizQuestions(10);
  } catch (e) {
    console.error("Quiz: database error:", e);
    return <DbNotice issue={classifyDbError(e) as "OTHER"} />;
  }
  return <QuizClient initialQuestions={questions} />;
}
