import { getPineconeIndex } from "@/utils/pinecone";
import { CodeChunk } from "./types/review";
import { text } from "stream/consumers";

const CONTEXT_RESULT = 10

export async function buildPrNameSpace(repofullname:string,prNumber:number){
    return `${repofullname.replace("/","--")}--pr-${prNumber}`
}
export async function saveChunksToPineCone(namespace:string,chunks:CodeChunk[]){

    const index = getPineconeIndex()

    const records = chunks.map((chunk)=>({
        id:chunk.id,
        text:chunk.text,
        filePath:chunk.filePath
    }))

    await index.namespace(namespace).upsert({records})

}
export async function searchPRcontext(namespace:string,query:string){
    const index = getPineconeIndex()

    const response = await index.namespace(namespace).searchRecords({
        query:{
            topK:CONTEXT_RESULT,inputs:{text:query}
        }
    })
    const snippest : string [] = []

    for(const hit of response.result.hits){
        const fields = hit.fields as {text?:string,filePath?:string}
        if(!fields.text){
            continue
        }
        snippest.push(`File:${fields.filePath}\n${fields.text}`)
    }
    return snippest
}