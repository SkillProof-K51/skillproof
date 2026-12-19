# M1 course map — draft, 2 December 2026

This is a research draft for the four-course sample in issue #23, not a final assessment of the whole faculty curriculum. The selected courses and their role labels are starting points: confirm which programme and cohort actually take each course. Source materials were supplied by Iskandar; the source PDFs, screenshot and job-ad workbooks are not copied into the repository.

## The four courses

| Role focus | Course | Source | Current evidence |
|---|---|---|---|
| Web Developer | BITM2113 Web Application Development | FTMK guidebook, PDF page 116 (printed page 107); supplied Web screenshot | HTML, CSS, JavaScript and PHP are named; MySQL is named but SQL teaching in this course needs confirmation. |
| Data Analyst | BITP3363 Data Warehousing and Business Intelligence | FTMK guidebook, PDF page 111 (printed page 102); `BITP3363 — Data Warehousing and Business Intelligence.pdf`, PDF page 1 | Guidebook names data visualisation; the supplied schedule labels the week 1 lab `DW Lab 01_erd sql`. |
| Mobile Developer | BITP3453 Mobile Application Development | Mobile teaching plan, PDF page 7 | Week 11 names REST API integration and a lab; week 13 names testing the app. SQLite and MySQL are named but SQL teaching needs confirmation. |
| QA Engineer | BITP3253 Software Verification and Validation | `SVV - BITP3253.pdf`, PDF pages 1–2; FTMK guidebook, PDF page 117 (printed page 108) | The plan covers test planning, test cases, scripts and execution using tools or manually. Whether its test scripts are automated remains unclear. |

The Web screenshot is enough to support the initial HTML/CSS, JavaScript and PHP mappings; a complete weekly outline is useful for confirming scope and other technologies, but is not essential for this draft. Neither the screenshot nor the two newly supplied schedules visibly shows a course code; course identities follow the user's descriptions, filenames and guidebook and should be confirmed by the course owner. The screenshot mentions unnamed front- and back-end frameworks, not React. A MySQL mention does not by itself establish SQL queries are taught in Web.

The Data schedule names SQL in a lab title, so SQL is counted as a documented **scheduled topic**, not as evidence of particular exercises, proficiency or delivery. The schedule does not independently detail the visualisation techniques named in the guidebook. The Mobile and QA plans also describe scheduled teaching, not proof that every session happened. Android/Kotlin content does not establish that React Native is taught. QA test scripts may be manual procedures rather than automated scripts, so test automation is not counted without clarification.

Another candidate for the team to consider, **not included in this four-course sample**, is BITP2303 Database Programming: the guidebook, PDF page 111, explicitly mentions SQL and PL/SQL. Add it only if the team agrees to expand or change the course sample; don't count it in the four-course results automatically.

The course-to-skill rows are in [m1-course-map-2026-12-02.csv](./m1-course-map-2026-12-02.csv); the copied PR #21 role weights and their evidence status are in [m1-role-weights-2026-12-02.csv](./m1-role-weights-2026-12-02.csv). The [workbook](./m1-course-map-2026-12-02.xlsx) is a snapshot of these CSVs, not an automatic connection to GitHub or the other spreadsheets. If any mapping changes, update the role evidence and summary too.

## Preliminary documented coverage

The issue's report uses the union of skills documented by **any** of the mapped courses, counting a skill once per role. The following numbers count only the rows marked `Documented`; they are not final curriculum gap results. Skills not found in these four sources are unconfirmed, not proven absent. A scheduled topic is not proof of delivery or student proficiency.

| Role | Documented weight | Skills documented by at least one of the four courses |
|---|---:|---|
| Web Developer | 92 / 100 | HTML and CSS 25, JavaScript 20, SQL 15, PHP 15, REST APIs 17 |
| Data Analyst | 60 / 100 | SQL 25, Data visualisation 35 |
| Mobile Developer | 55 / 100 | REST APIs 35, Testing 20 |
| QA Engineer | 74 / 100 | Testing 32, SQL 13, JavaScript 8, REST APIs 21 |

Weights and skill IDs are copied from merged PR #21 (`20261126170210_catalogue_from_job_ads.sql`); nothing in this draft changes the database or those weights. Since each selected course can contribute to any role, the Data course's SQL lab contributes to Web, Data and QA, and the Mobile course's REST topic contributes to Web, Mobile and QA. This sample-wide union is not a student's personalised coverage: confirm the courses are actually available to the relevant programme and cohort. No skill is counted twice when more than one course documents it.

## Verify before approval

1. Confirm the four course identities, programme/cohort eligibility, scheduled topics and delivery with the relevant course or programme owners. If available, request a detailed BITM2113 teaching plan; the screenshot and guidebook are sufficient for the present draft but not a full topic inventory. Ask for the BITP3363 SQL lab exercises and visualisation details, and clarify whether the BITP3253 test scripts are automated.
2. Confirm whether the selected Web or Mobile course actually teaches SQL queries; a MySQL server or SQLite mention alone does not establish that. Check whether React, Git, React Native, Python, Excel or test automation appear in more detailed materials or other approved courses.
3. Check programme/cohort eligibility. The union above is an issue #23 sample across four courses; it is not proof every student takes all four.
4. Compare the source spreadsheets with PR #21. The supplied QA workbook's Ad Skills sheet has 12 distinct ads mentioning API testing, Postman or the other PR-listed REST/API terms; PR #21 states 13. Check the original ads and the Drive version with Azim before changing anything. For Mobile Git, 11 distinct ads contain Git/GitHub/GitLab/version control as separately labelled skills; a twelfth lists Gitflow. Confirm whether Gitflow was intentionally grouped with Git. Grouped counts must count each ad only once.
5. ~~Verify the three assistant-added Web ads are still open, as issue #23 requests.~~ Checked by Iskandar (10 Dec 2026): all three Web ads are real listings. Rechecked by hand on 15 Dec 2026 (PR #51): ITS MART and Salient Digital still open; **BWG Markets Career no longer accepting applicants** (it was open when the sheet was collected on 26 Nov). The merged weights are unchanged; replacing the BWG ad in the sample would be a separate catalogue change.

After review, import the course-map CSV as a **Course map** tab in the team's shared spreadsheet, or upload the workbook and open it with Google Sheets. Keep the evidence status and do not treat provisional rows as confirmed. No Drive file has been changed by this session.
