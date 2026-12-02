-- Module 3 (Azim) — the first live challenges: 3 each for JavaScript (run), SQL (query) and PHP
-- (pick), so a student can take each of those skills to Practised. The rest of the ≥ 45 (3 per
-- roadmap skill) comes with the portal's Challenges page in PR B. Every live challenge is proven
-- by `pnpm db:check`: its own answer scores 100, its starting code fails.
-- People and data are fictional (rule 12). Idempotent: re-running changes nothing.

-- the skills these need (they exist on the live project; a fresh database gets them here first)
insert into public.skills (id, name) values ('javascript', 'JavaScript'), ('sql', 'SQL'), ('php', 'PHP')
on conflict (id) do nothing;

-- ─── JavaScript · Fix the bug · run against hidden tests ─────────────────────────────────────
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, minutes, status) values
('js-basket-total', 'javascript', 'fix_bug', 'run', 'javascript',
 'Fix the basket total',
 'total(items) should add up every item''s price, and return 0 for an empty basket. Fix the function.',
$c$function total(items) {
  return items.reduce((sum, item) => sum + item.price);
}$c$, 3, 'live'),
('js-find-student', 'javascript', 'fix_bug', 'run', 'javascript',
 'Find the student by matric number',
 'findStudent(students, matric) should return the student''s name, or null when nobody has that matric number. It crashes instead. Fix it.',
$c$function findStudent(students, matric) {
  for (let i = 0; i <= students.length; i++) {
    if (students[i].matric === matric) return students[i].name;
  }
  return null;
}$c$, 3, 'live'),
('js-percent', 'javascript', 'fix_bug', 'run', 'javascript',
 'Fix the progress percentage',
 'percent(done, total) should return a whole-number percentage (2 of 3 → 67), and 0 when total is 0. Fix it.',
$c$function percent(done, total) {
  return Math.round(done / total) * 100;
}$c$, 4, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, tests, solution, hint) values
('js-basket-total',
 $j$[{"label": "Adds up three items", "expr": "total([{price: 5}, {price: 7}, {price: 3}])", "expect": 15},
     {"label": "Works with a single item", "expr": "total([{price: 12}])", "expect": 12},
     {"label": "Returns 0 for an empty basket", "expr": "total([])", "expect": 0}]$j$,
$c$function total(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}$c$,
 'reduce() needs a starting value. Without one, the first item (an object, not a number) becomes the sum.'),
('js-find-student',
 $j$[{"label": "Finds the first student", "expr": "findStudent([{matric: 'B01', name: 'Aina'}, {matric: 'B02', name: 'Hafiz'}], 'B01')", "expect": "Aina"},
     {"label": "Finds the last student", "expr": "findStudent([{matric: 'B01', name: 'Aina'}, {matric: 'B02', name: 'Hafiz'}], 'B02')", "expect": "Hafiz"},
     {"label": "Returns null when nobody matches", "expr": "findStudent([{matric: 'B01', name: 'Aina'}], 'B09')", "expect": null},
     {"label": "Returns null for an empty list", "expr": "findStudent([], 'B01')", "expect": null}]$j$,
$c$function findStudent(students, matric) {
  for (let i = 0; i < students.length; i++) {
    if (students[i].matric === matric) return students[i].name;
  }
  return null;
}$c$,
 'The loop runs one step too far: the last index of a list is length - 1.'),
('js-percent',
 $j$[{"label": "1 of 4 is 25", "expr": "percent(1, 4)", "expect": 25},
     {"label": "2 of 3 rounds to 67", "expr": "percent(2, 3)", "expect": 67},
     {"label": "3 of 3 is 100", "expr": "percent(3, 3)", "expect": 100},
     {"label": "0 of 0 is 0", "expr": "percent(0, 0)", "expect": 0}]$j$,
$c$function percent(done, total) {
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}$c$,
 'Multiply by 100 before rounding, and decide what 0 of 0 should be before dividing.')
on conflict (challenge_id) do nothing;

-- ─── SQL · SQL live · run on a throwaway copy of this little shop ────────────────────────────
-- The same two tables for all three; the student sees them in `code`.
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, minutes, status) values
('sql-no-orders', 'sql', 'sql_live', 'query', 'sql',
 'Find customers with no orders',
 'List the name and email of every customer who has never placed an order. This query finds nobody. Fix it.',
$c$-- customers(id, name, email)
-- orders(id, customer_id, total_sen, placed_on)
select c.name, c.email
from customers c
join orders o on o.customer_id = c.id
where o.id is null;$c$, 5, 'live'),
('sql-orders-per-customer', 'sql', 'sql_live', 'query', 'sql',
 'Count orders per customer',
 'List every customer''s name with how many orders they placed, including customers with none (0). This query leaves some out. Fix it.',
$c$-- customers(id, name, email)
-- orders(id, customer_id, total_sen, placed_on)
select c.name, count(*) as orders
from customers c
join orders o on o.customer_id = c.id
group by c.id, c.name;$c$, 4, 'live'),
('sql-top-spenders', 'sql', 'sql_live', 'query', 'sql',
 'Top 2 customers by spend',
 'List the 2 customers who spent the most: their name and total spent (in sen), biggest first. This query gets the wrong two. Fix it.',
$c$-- customers(id, name, email)
-- orders(id, customer_id, total_sen, placed_on)
select c.name, sum(o.total_sen) as spent_sen
from customers c
join orders o on o.customer_id = c.id
group by c.id, c.name
order by spent_sen
limit 2;$c$, 4, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, setup_sql, solution, ordered, hint)
select v.id, $s$
create table customers (id int primary key, name text not null, email text not null);
create table orders (id int primary key, customer_id int not null references customers (id), total_sen int not null, placed_on date not null);
insert into customers values
  (1, 'Aina Sofea', 'aina@example.com'), (2, 'Hafiz Rahim', 'hafiz@example.com'), (3, 'Mei Ling', 'mei@example.com'),
  (4, 'Ravi Kumar', 'ravi@example.com'), (5, 'Siti Nur', 'siti@example.com');
insert into orders values
  (1, 1, 4500, '2026-11-02'), (2, 1, 1200, '2026-11-05'), (3, 2, 9900, '2026-11-05'),
  (4, 4, 3000, '2026-11-10'), (5, 1, 800, '2026-11-12'), (6, 4, 15000, '2026-11-20');
$s$, v.solution, v.ordered, v.hint
from (values
  ('sql-no-orders',
   $q$select c.name, c.email from customers c left join orders o on o.customer_id = c.id where o.id is null$q$,
   false, 'An inner JOIN drops customers who have no orders. Try a LEFT JOIN, then keep the rows where the order is missing.'),
  ('sql-orders-per-customer',
   $q$select c.name, count(o.id) as orders from customers c left join orders o on o.customer_id = c.id group by c.id, c.name$q$,
   false, 'Keep every customer with a LEFT JOIN, and count the orders (count(o.id)), not the rows.'),
  ('sql-top-spenders',
   $q$select c.name, sum(o.total_sen) as spent_sen from customers c join orders o on o.customer_id = c.id group by c.id, c.name order by spent_sen desc limit 2$q$,
   true, 'ORDER BY sorts smallest first unless you say otherwise.')
) as v (id, solution, ordered, hint)
on conflict (challenge_id) do nothing;

-- ─── PHP · Fix the bug · tap the line, pick the fix ──────────────────────────────────────────
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, options, minutes, status) values
('php-cart-sum', 'php', 'fix_bug', 'pick', 'php',
 'Why is the total wrong?',
 'total([5, 7, 3]) returns 3 instead of 15. Tap the line with the bug, then pick the fix.',
$c$<?php
function total(array $prices): int {
    $sum = 0;
    foreach ($prices as $price) {
        $sum = $price;
    }
    return $sum;
}$c$,
 $j$["$price += $sum;", "$sum += $price;", "$sum = $sum;"]$j$, 2, 'live'),
('php-greeting', 'php', 'fix_bug', 'pick', 'php',
 'Fix the greeting',
 'greet("Aina") should return "Hello, Aina" but throws an error. Tap the line with the bug, then pick the fix.',
$c$<?php
function greet(string $name): string {
    return "Hello, " + $name;
}$c$,
 $j$["return \"Hello, \" & $name;", "return \"Hello, \" , $name;", "return \"Hello, \" . $name;"]$j$, 2, 'live'),
('php-admin-check', 'php', 'fix_bug', 'pick', 'php',
 'Everyone is an admin',
 'isAdmin() returns true for every user, even students. Tap the line with the bug, then pick the fix.',
$c$<?php
function isAdmin(array $user): bool {
    if ($user['role'] = 'admin') {
        return true;
    }
    return false;
}$c$,
 $j$["if ($user['role'] === 'admin') {", "if ($user['role'] => 'admin') {", "if ('admin' = $user['role']) {"]$j$, 2, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, bug_line, fix_option, hint) values
('php-cart-sum', 5, 1, 'Line 5 replaces the sum on every loop instead of adding to it.'),
('php-greeting', 3, 2, 'PHP joins strings with a dot (.), not a plus.'),
('php-admin-check', 3, 0, 'One = assigns a value (and is always true here); === compares.')
on conflict (challenge_id) do nothing;
