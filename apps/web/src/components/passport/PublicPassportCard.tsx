import { ArrowSquareOutIcon, LightningIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { PublicPassport, PublicSkill } from "@/lib/passport";

/** A status pill in the app's colours: green Verified, blue Practised. */
function Status({ status }: { status: PublicSkill["status"] }) {
  const verified = status === "verified";
  const Icon = verified ? SealCheckIcon : LightningIcon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        verified ? "bg-status-verified-bg text-status-verified-fg" : "bg-status-practised-bg text-status-practised-fg",
      )}
    >
      <Icon weight="fill" aria-hidden />
      {verified ? "Verified" : "Practised"}
    </span>
  );
}

/** What proves one skill: the rated projects, then the challenges. */
function Evidence({ skill }: { skill: PublicSkill }) {
  return (
    <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
      {skill.projects.map((p) => (
        <li key={p.title}>
          {p.link ? (
            <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline">
              {p.title}
              <ArrowSquareOutIcon aria-hidden />
            </a>
          ) : (
            <span className="text-foreground">{p.title}</span>
          )}{" "}
          · rated {p.rating} of {p.out_of} by a mentor
        </li>
      ))}
      {skill.passed > 0 ? (
        <li>
          {skill.passed} challenge{skill.passed === 1 ? "" : "s"} passed · best {skill.best}%
        </li>
      ) : null}
    </ul>
  );
}

/**
 * A student's public Skill Passport (Module 5): whose it is, what they work towards, and each skill
 * they chose to show with its evidence. Everything here comes from the database's public_passport().
 */
export function PublicPassportCard({ passport }: { passport: PublicPassport }) {
  const verified = passport.skills.filter((s) => s.status === "verified").length;
  const practised = passport.skills.length - verified;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{passport.name}</CardTitle>
        <CardDescription>
          {passport.role ? `Working towards ${passport.role}` : "Skill Passport"} · {verified} Verified · {practised} Practised
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {passport.skills.length ? (
          passport.skills.map((s, i) => (
            <div key={s.skill} className="flex flex-col gap-4">
              {i ? <Separator /> : null}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-medium">{s.skill}</h2>
                  <Status status={s.status} />
                </div>
                <Evidence skill={s} />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No skills to show yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
