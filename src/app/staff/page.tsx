import { redirect } from "next/navigation";
import { session } from "@/server/staff";
export default async function Staff() {
  redirect((await session()) ? "/dashboard" : "/login");
}
