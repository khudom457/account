import { getBootstrap, mutateStore, StoreError } from "@/lib/store-server";
export const dynamic = "force-dynamic";
const responseHeaders = {"Cache-Control":"no-store, private", "X-Content-Type-Options":"nosniff"};
function failure(error: unknown): Response {
  if(error instanceof StoreError) return Response.json({error:error.message},{status:error.status,headers:responseHeaders});
  console.error("Store request failed",error instanceof Error ? error.message : "Unknown error");
  return Response.json({error:"The store could not complete this request. Please try again."},{status:500,headers:responseHeaders});
}
export async function GET(): Promise<Response> {
  try { return Response.json(await getBootstrap(),{headers:responseHeaders}); } catch(error) {return failure(error);}
}
export async function POST(request: Request): Promise<Response> {
  try {
    const origin=request.headers.get("origin");
    const fetchSite=request.headers.get("sec-fetch-site");
    if(!origin || origin!==new URL(request.url).origin || (fetchSite && fetchSite!=="same-origin" && fetchSite!=="none")) throw new StoreError("This request must come from the store itself.",403);
    if(!request.headers.get("content-type")?.startsWith("application/json")) throw new StoreError("Send application/json.",415);
    const raw=await request.text();
    if(raw.length>1200000) throw new StoreError("The request is too large.",413);
    let input:unknown;
    try {input=JSON.parse(raw);} catch {throw new StoreError("Invalid JSON request.");}
    const data=await mutateStore(input);
    return Response.json({ok:true,data},{headers:responseHeaders});
  } catch(error) {return failure(error);}
}
