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
    // console.log("Question: ", question);

    //retrieval.
    const relevantChunks = await vectorStore.similaritySearch(question, 3);
    // console.log("Results: ", relevantChunks);
    const context = relevantChunks
      .map((chunk) => chunk.pageContent)
      .join("\n\n");
    // console.log("Context: ", context);

    const SYSTEM_PROMPT = `
    You are a helpful assistant that can answer questions about the following context:
    Use the following context to answer the question.
    If the question is not related to the context, say "I don't know".
    ${context}
    `;
    const userQuery = `Question: ${question}
    Relevant context: ${context}
    Answer the question based on the context.
    `;
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: userQuery,
        },
      ],
      model: "llama-3.3-70b-versatile",
    });
    console.log("Assitant: ", completion.choices[0]?.message?.content || "");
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
