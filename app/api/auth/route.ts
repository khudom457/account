import { customerAuthFailure, handleCustomerAuth } from "@/lib/customer-auth";
export const dynamic = "force-dynamic";
export async function POST(request: Request): Promise<Response> {
  try { return await handleCustomerAuth(request); }
  catch(error) { return customerAuthFailure(error); }
}
