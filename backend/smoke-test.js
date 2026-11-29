require("dotenv").config();
const db = require("./config/db");

const BASE = `http://localhost:${process.env.PORT || 5000}/api`;
const stamp = Date.now();
const emailA = `smoketest_a_${stamp}@example.com`;
const emailB = `smoketest_b_${stamp}@example.com`;

let token = "";
let passed = 0;
let failed = 0;

async function call(method, path, body, useToken = true) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(useToken && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    /* walang JSON */
  }
  return { status: response.status, data };
}

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name} ${detail}`);
  }
}

function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

async function run() {
  console.log("\nSlayDay API smoke test\n");

  console.log("Health and security");
  let r = await call("GET", "/health", null, false);
  check("health endpoint", r.status === 200);
  r = await call("GET", "/items", null, false);
  check("items blocked without login", r.status === 401);

  console.log("\nAuth");
  r = await call("POST", "/auth/register",
    { full_name: "Smoke A", email: emailA, password: "short" }, false);
  check("rejects short password", r.status === 400);
  r = await call("POST", "/auth/register",
    { full_name: "Smoke A", email: "not-an-email", password: "password123" }, false);
  check("rejects invalid email", r.status === 400);
  r = await call("POST", "/auth/register",
    { full_name: "Smoke A", email: emailA, password: "password123" }, false);
  check("register", r.status === 201 && r.data?.token);
  r = await call("POST", "/auth/register",
    { full_name: "Smoke A", email: emailA, password: "password123" }, false);
  check("duplicate email blocked", r.status === 409);
  r = await call("POST", "/auth/login", { email: emailA, password: "wrongpass1" }, false);
  check("wrong password rejected", r.status === 401);
  r = await call("POST", "/auth/login", { email: emailA, password: "password123" }, false);
  check("login", r.status === 200 && r.data?.token);
  token = r.data?.token || "";
  const tokenA = token;
  r = await call("GET", "/auth/me");
  check("current user", r.status === 200 && r.data?.email === emailA);

  console.log("\nWardrobe items");
  const ids = {};
  r = await call("POST", "/items", { name: "White Polo", type: "Top", color: "White", style: "Casual" });
  check("create top", r.status === 201);
  ids.top = r.data?.id;
  r = await call("POST", "/items", { name: "Blue Jeans", type: "Bottom", color: "Blue", style: "Casual" });
  check("create bottom", r.status === 201);
  ids.bottom = r.data?.id;
  r = await call("POST", "/items", { name: "White Sneakers", type: "Shoes", color: "White" });
  check("create shoes", r.status === 201);
  ids.shoes = r.data?.id;
  r = await call("POST", "/items", { name: "Weird", type: "Hat", color: "Red" });
  check("rejects invalid type", r.status === 400);
  r = await call("POST", "/items", { name: "Bad", type: "Top", color: "Red", status: "dirty" });
  check("rejects invalid status", r.status === 400);
  r = await call("GET", "/items");
  check("list items", r.status === 200 && r.data.length === 3);
  r = await call("GET", "/items?search=polo");
  check("search by name", r.data?.length === 1);
  r = await call("GET", "/items?type=Bottom");
  check("filter by type", r.data?.length === 1);
  r = await call("PUT", `/items/${ids.shoes}`,
    { name: "White Sneakers", type: "Shoes", color: "White", style: "", status: "laundry" });
  check("update status to laundry", r.status === 200);
  r = await call("GET", "/items?status=laundry");
  check("filter by laundry status", r.data?.length === 1);
  await call("PUT", `/items/${ids.shoes}`,
    { name: "White Sneakers", type: "Shoes", color: "White", style: "", status: "clean" });

  console.log("\nOutfits");
  r = await call("POST", "/outfits", { name: "Too small", item_ids: [ids.top] });
  check("rejects outfit with 1 item", r.status === 400);
  r = await call("POST", "/outfits", { name: "Campus casual", item_ids: [ids.top, ids.bottom, ids.shoes] });
  check("create outfit", r.status === 201);
  const outfitId = r.data?.id;
  r = await call("GET", "/outfits");
  check("list outfits with items", r.status === 200 && r.data[0]?.items?.length === 3);
  r = await call("PUT", `/outfits/${outfitId}`, { name: "Campus casual v2", item_ids: [ids.top, ids.bottom] });
  check("update outfit", r.status === 200);

  console.log("\nPlanner and history");
  r = await call("POST", "/schedule", { outfit_id: outfitId, schedule_date: "not-a-date" });
  check("rejects invalid date", r.status === 400);
  r = await call("POST", "/schedule", {
    outfit_id: outfitId, schedule_date: dateFromToday(1),
    schedule_time: "09:00", activity: "Class day",
  });
  check("create schedule", r.status === 201);
  const scheduleId = r.data?.id;
  r = await call("GET", "/schedule?status=planned");
  check("list planned", r.status === 200 && r.data.length === 1);
  r = await call("PUT", `/schedule/${scheduleId}`, {
    outfit_id: outfitId, schedule_date: dateFromToday(2),
    schedule_time: "10:30", activity: "Presentation",
  });
  check("update schedule", r.status === 200);
  r = await call("PATCH", `/schedule/${scheduleId}/worn`);
  check("mark as worn", r.status === 200);
  r = await call("PATCH", `/schedule/${scheduleId}/worn`);
  check("cannot mark worn twice", r.status === 409);
  r = await call("GET", "/items?status=worn");
  check("outfit pieces became worn", r.data?.length === 2);
  r = await call("GET", "/schedule?status=worn");
  check("appears in history", r.status === 200 && r.data.length === 1);
  r = await call("PUT", `/schedule/${scheduleId}`, {
    outfit_id: outfitId, schedule_date: dateFromToday(3),
  });
  check("worn schedule can't be edited", r.status === 409);
  r = await call("DELETE", `/outfits/${outfitId}`);
  check("outfit in history can't be deleted", r.status === 409);

  console.log("\nDashboard and weather");
  r = await call("GET", "/dashboard");
  check("dashboard totals", r.status === 200 && r.data?.totals?.total === 3 && r.data?.totals?.outfits === 1);
  r = await call("GET", "/weather");
  if (r.status === 200) {
    check("weather forecast", r.data?.daily?.length > 0);
  } else {
    console.log(`  SKIP  weather (status ${r.status}, check your internet or Node version)`);
  }

  console.log("\nData isolation");
  r = await call("POST", "/auth/register",
    { full_name: "Smoke B", email: emailB, password: "password123" }, false);
  token = r.data?.token || "";
  r = await call("GET", "/items");
  check("second user sees no items", r.status === 200 && r.data.length === 0);
  r = await call("GET", `/items/${ids.top}`);
  check("second user can't open another user's item", r.status === 404);
  r = await call("GET", "/outfits");
  check("second user sees no outfits", r.status === 200 && r.data.length === 0);

  console.log("\nCleanup");
  token = tokenA;
  r = await call("DELETE", `/schedule/${scheduleId}`);
  check("delete schedule", r.status === 200);
  r = await call("DELETE", `/outfits/${outfitId}`);
  check("delete outfit", r.status === 200);
  r = await call("DELETE", `/items/${ids.top}`);
  check("delete item", r.status === 200);
}

run()
  .catch((error) => {
    failed += 1;
    console.error("\nTest stopped with an error:", error.message);
    console.error("Is the backend running? Start it with: npm run dev");
  })
  .finally(async () => {
    try {
      await db.execute("DELETE FROM users WHERE email LIKE 'smoketest\\_%@example.com'");
    } catch {
      /* ignore */
    }
    await db.end();
    console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
    process.exit(failed > 0 ? 1 : 0);
  });