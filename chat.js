import Groq from "groq-sdk";
import readline from "node:readline/promises";
import { vectorStore } from "./prepare.js";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
export async function chat() {
  while (true) {
    const question = await rl.question("Enter your question: ");

    if (question.toLowerCase() === "exit") {
      break;
    }
    console.log("Question: ", question);

    //retrieval.
    const relevantChunks = await vectorStore.similaritySearch(question, 3);
    console.log("Results: ", relevantChunks);
  }

  // const completion = groq.chat.completions.create({
  //   messages: [
  //     {
  //       role: "user",
  //       content: query,
  //     },
  //   ],
  //   model: "openai/gpt-oss-20b",
  // });
  //   console.log(completion.choices[0]?.message?.content || "");
}

chat();
