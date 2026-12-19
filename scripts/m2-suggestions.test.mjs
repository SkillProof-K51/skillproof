import assert from "node:assert/strict";
import test from "node:test";

import { explainMatch, suggestRoadmap, SuggestionsUnavailable } from "../supabase/functions/_shared/m2-suggestions.mts";
import { resources } from "../supabase/functions/_shared/m2-resources.mts";

const skills = [
  { id: "react", name: "React", weight: 25, status: "practised" },
  { id: "sql", name: "SQL", weight: 20, status: "not_yet" },
  { id: "nodejs", name: "Node.js", weight: 25, status: "not_yet" },
  { id: "git", name: "Git", weight: 30, status: "verified" },
];
const input = { role: "Web Developer", aim: "internship", skills };
const roadmapReply = {
  steps: [
    { id: "nodejs", why: "Build a small Node.js service to practise server-side basics." },
    { id: "react", why: "Build a React interface to practise working with state." },
    { id: "sql", why: "Practise SQL queries to retrieve the data your app needs." },
  ],
};

function model(reply, status = 200, onRequest = () => {}) {
  return {
    apiKey: "test-key",
    models: ["test-model"],
    waitMs: 0,
    fetch: async (_url, request) => {
      onRequest(JSON.parse(request.body));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }), { status });
    },
  };
}

test("roadmap sends role and aim, returns three grounded skills with curated resources", async () => {
  const steps = await suggestRoadmap(input, model(roadmapReply, 200, (body) => {
    const facts = JSON.parse(body.contents[0].parts[0].text);
    assert.equal(facts.aim, "internship");
    assert.equal(facts.role, "Web Developer");
    assert.deepEqual(facts.candidates.map(({ id }) => id), ["react", "sql", "nodejs"]);
  }));
  assert.deepEqual(steps.map(({ id }) => id), ["nodejs", "react", "sql"]);
  assert.deepEqual(steps[0].resource, resources.nodejs);
  assert.equal(steps[1].status, "practised");
});

test("roadmap rejects duplicates, verified skills and multiple sentences", async () => {
  const [first, second, third] = roadmapReply.steps;
  for (const steps of [[first, first, third], [first, { ...second, id: "git" }, third], [first, { ...second, why: "Try React. It is useful." }, third]]) {
    await assert.rejects(suggestRoadmap(input, model({ steps })), SuggestionsUnavailable);
  }
});

test("fully verified roles skip the AI call; a short roadmap returns only eligible steps", async () => {
  const verified = skills.filter(({ status }) => status === "verified");
  assert.deepEqual(await suggestRoadmap({ ...input, skills: verified }, model({}, 200, () => assert.fail("unexpected AI call"))), []);
  const one = await suggestRoadmap({ ...input, skills: [skills[0], ...verified] }, model({ steps: [roadmapReply.steps[1]] }));
  assert.equal(one.length, 1);
});

test("project match gets only skill evidence and returns two grounded sentences", async () => {
  const reply = {
    helps: "Git counts in full and React gives partial credit.",
    gap: "SQL and Node.js are still missing.",
  };
  const result = await explainMatch(skills, model(reply, 200, (body) => {
    const facts = JSON.parse(body.contents[0].parts[0].text);
    assert.deepEqual(Object.keys(facts).sort(), ["helping", "missing"]);
    assert.deepEqual(facts.helping.map(({ status }) => status), ["practised", "verified"]);
    assert.deepEqual(facts.missing.map(({ id }) => id), ["sql", "nodejs"]);
  }));
  assert.deepEqual(result, [reply.helps, reply.gap]);
  await assert.rejects(explainMatch(skills, model({ ...reply, gap: "Rust is still missing." })), SuggestionsUnavailable);
  await assert.rejects(explainMatch(skills, model({ ...reply, helps: "Git and React make this a 100% fit." })), SuggestionsUnavailable);
  await assert.rejects(explainMatch(skills, model(reply, 429)), SuggestionsUnavailable);
});
