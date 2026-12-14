import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TenicoApp from "@/components/TenicoApp";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const meta = user.user_metadata || {};
  const name = (meta.full_name || meta.name || "") as string;
  return <TenicoApp userId={user.id} email={user.email ?? ""} userName={name} />;
}
