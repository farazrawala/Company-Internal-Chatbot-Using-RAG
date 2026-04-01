import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});

const pinecone = new PineconeClient();

const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);

export const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
  pineconeIndex,
  maxConcurrency: 5,
});

export async function indexTheDocument(filePath) {
  const loader = new PDFLoader(filePath, { splitPages: false });
  const doc = await loader.load();

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  });

  const texts = await splitter.splitText(doc[0].pageContent);

  console.log("Loaded pages:", doc.length);
  console.log("Chunk count:", texts.length);

  if (!texts.length) {
    console.warn("No text chunks found in PDF; skipping upsert.");
    return;
  }

  // 1) Embed all chunks
  const vectors = await embeddings.embedDocuments(texts);
  console.log("Embeddings created:", vectors.length);
  // return;

  // 2) Build Pinecone records
  const records = vectors.map((values, idx) => ({
    id: `business-plan-${idx}`,
    values,
    metadata: {
      text: texts[idx],
      chunk_index: idx,
      source: "business_plan.pdf",
      raw_metadata: JSON.stringify(doc[0].metadata),
    },
  }));
  console.log("Records: ", records[0]);
  // return;

  console.log("Records to upsert:", records.length);

  // 3) Upsert directly to Pinecone (v5 API: pass the array, not { records })
  const upsertResponse = await pineconeIndex.upsert(records);

  console.log("Upsert response:", upsertResponse);
}
