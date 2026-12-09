import type { Accounts } from "../accounts";

// TEST MODE demo data for the admin's Accounts page. Fictional companies and people only
// (AGENTS.md rule 12); the same people as the rest of the portal's demo data.
const day = (d: number) => new Date(Date.UTC(2026, 9, 28 - d, 8)).toISOString();

export const demoAccounts: Accounts = {
  companies: [
    { id: "00000000-0000-4000-8000-0000000000a1", name: "Kilang Kod Studio", contactName: "Wei Ling", email: "hello@kilangkod.example", ssmNo: "202201056789", status: "pending", mentors: 0, createdAt: day(3) },
    { id: "00000000-0000-4000-8000-000000000003", name: "Contoh Tech Sdn Bhd", contactName: "Lina Contoh", email: "hr@contohtech.example", ssmNo: "202401012345", status: "active", mentors: 3, createdAt: day(6) },
    { id: "00000000-0000-4000-8000-0000000000a4", name: "Sawit Data Works", contactName: "Rajesh Kumar", email: "jobs@sawitdata.example", ssmNo: "201801098765", status: "rejected", mentors: 0, createdAt: day(9) },
  ],
  mentors: [
    { id: "00000000-0000-4000-8000-000000000005", fullName: "Kamal Ariff", email: "kamal@example.com", jobTitle: "Senior developer", company: "Contoh Tech Sdn Bhd", status: "active", createdAt: day(1) },
    { id: "00000000-0000-4000-8000-0000000000b2", fullName: "Siti Aminah", email: "siti@example.com", jobTitle: "QA lead", company: "Contoh Tech Sdn Bhd", status: "active", createdAt: day(2) },
    { id: "00000000-0000-4000-8000-000000000007", fullName: "Arjun Menon", email: "arjun@example.com", jobTitle: "Backend developer", company: "Contoh Tech Sdn Bhd", status: "pending", createdAt: day(0) },
  ],
  coordinators: [
    { id: "00000000-0000-4000-8000-0000000000a3", fullName: "Nurul Hidayah", email: "nurul@example.com", faculty: "Faculty of ICT", status: "pending", createdAt: day(0) },
    { id: "00000000-0000-4000-8000-000000000002", fullName: "Hafiz Rahim", email: "hafiz@example.com", faculty: "Faculty of ICT", status: "active", createdAt: day(8) },
  ],
  students: [
    { id: "00000000-0000-4000-8000-000000000006", fullName: "Aina Sofea", email: "aina@example.com", targetRole: "Web Developer", programme: "bits", createdAt: day(4) },
    { id: "00000000-0000-4000-8000-0000000000d2", fullName: "Daniel Lim", email: "daniel@example.com", targetRole: "Data Analyst", programme: "bitd", createdAt: day(5) },
  ],
  admins: [{ id: "00000000-0000-4000-8000-000000000001", fullName: "Admin", email: "admin@example.com", createdAt: day(30) }],
};
