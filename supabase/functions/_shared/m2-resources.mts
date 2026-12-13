// Free resources from publishers' documentation. Gemini supplies the rationale, never the URLs.
export const resources = {
  html_css: { title: "MDN web development", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core" },
  javascript: { title: "MDN JavaScript guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
  typescript: { title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" },
  react: { title: "React Quick Start", url: "https://react.dev/learn" },
  nodejs: { title: "Learn Node.js", url: "https://nodejs.org/en/learn" },
  git: { title: "Pro Git book", url: "https://git-scm.com/book/en/v2" },
  sql: { title: "PostgreSQL SQL tutorial", url: "https://www.postgresql.org/docs/current/tutorial-sql.html" },
  python: { title: "Python tutorial", url: "https://docs.python.org/3/tutorial/" },
  data_vis: { title: "Matplotlib quick start", url: "https://matplotlib.org/stable/users/explain/quick_start.html" },
  testing: { title: "ISTQB foundation syllabus", url: "https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/" },
  php: { title: "PHP getting started", url: "https://www.php.net/manual/en/getting-started.php" },
  rest_api: { title: "MDN Fetch API guide", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch" },
  react_native: { title: "React Native basics", url: "https://reactnative.dev/docs/getting-started" },
  excel: { title: "Microsoft Excel help", url: "https://support.microsoft.com/en-us/excel" },
  test_automation: { title: "Playwright test documentation", url: "https://playwright.dev/docs/intro" },
} satisfies Record<string, { title: string; url: string }>;
