// manual_index.js
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import { existsSync } from "node:fs";
import { join } from "node:path";

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
  apiKey: process.env.OPENAI_API_KEY,
});

const pinecone = new PineconeClient();
const pineconeIndex = pinecone.Index(process.env.PINCECONE_INDEX);

async function indexPdfManually(pdfPath) {
  if (!existsSync(pdfPath)) {
    console.error("PDF not found:", pdfPath);
    process.exit(1);
  }

  const loader = new PDFLoader(pdfPath, { splitPages: false });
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

  // 2) Build Pinecone records
  const records = vectors.map((values, idx) => ({
    id: `business-plan-${idx}`, // any unique id scheme is fine
    values,
    metadata: {
      chunk_index: idx,
      source: "business_plan.pdf",
      raw_metadata: JSON.stringify(doc[0].metadata),
    },
  }));

  console.log("Records to upsert:", records.length);

  // 3) Upsert directly to Pinecone
  const upsertResponse = await pineconeIndex.upsert(records);

  console.log("Upsert response:", upsertResponse);
}

// Default to business_plan.pdf in current dir, or allow PDF_PATH override
const defaultPdf = join(import.meta.dir, "business_plan.pdf");
const filePath = process.env.PDF_PATH ?? defaultPdf;

indexPdfManually(filePath).catch((err) => {
  console.error("Indexing failed:", err);
  process.exit(1);
});
