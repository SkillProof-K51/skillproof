import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicPassportCard } from "@/components/passport/PublicPassportCard";
import { Brand } from "@/components/portal/Brand";
import { TestModeStrip } from "@/components/portal/TestModeStrip";
import { getPublicPassport } from "@/lib/passport";
import { isTestMode } from "@/lib/testMode";

// A link is for whoever the student gives it to, not for search engines.
export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const passport = await getPublicPassport((await params).slug);
  return {
    title: passport ? `${passport.name} · SkillProof passport` : "Passport not found · SkillProof",
    robots: { index: false, follow: false },
  };
}

/**
 * The public Skill Passport (Module 5), open to anyone with the link — signed in or not. It shows
 * only a public passport and only the skills its student shows; anything else is "not found",
 * whether the link never existed or the student made it private (no hint which).
 */
export default async function PublicPassportPage({ params }: PageProps<"/p/[slug]">) {
  const passport = await getPublicPassport((await params).slug);
  if (!passport) notFound();
  return (
    <>
      {isTestMode ? <TestModeStrip /> : null}
      <main className="flex flex-1 flex-col items-center gap-6 p-6">
        <Brand subtitle="Skill Passport" />
        <div className="flex w-full max-w-xl flex-col gap-4">
          <PublicPassportCard passport={passport} />
          <p className="text-center text-xs text-muted-foreground">
            Practised = passed 3 different SkillProof challenges in the skill. Verified = a mentor from a company rated a
            project that needed it.
          </p>
        </div>
      </main>
    </>
  );
}
