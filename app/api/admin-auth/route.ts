import { adminAuthFailure, handleAdminAuth } from "@/lib/admin-auth";
export const dynamic = "force-dynamic";
export async function POST(request: Request): Promise<Response> {
  try { return await handleAdminAuth(request); }
  catch (error) { return adminAuthFailure(error); }
}
