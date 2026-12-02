import { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { doc, setDoc, getDoc, onSnapshot } from "firebase/firestore";

const STORAGE_KEYS = {
  employees: "nyh_employees",
  hours: "nyh_hours",
  suppliers: "nyh_suppliers",
  products: "nyh_products",
  invoices: "nyh_invoices",
  sales: "nyh_sales",
  settings: "nyh_settings",
  pending: "nyh_pending",
  expenses: "nyh_expenses",
  deliveries: "nyh_deliveries",
  inventory: "nyh_inventory",
  inventoryCategories: "nyh_inv_categories",
  cashDeposits: "nyh_cash_deposits",
  tasks: "nyh_tasks",
  fixedExpenses: "nyh_fixed_expenses",
  pettyCash: "nyh_petty_cash",
  valuSettings: "nyh_valu_settings",
  lastUpdated: "nyh_last_updated",
  transfers: "nyh_transfers",
};

const DEFAULT_SETTINGS = { greenMax: 28, yellowMax: 32, laborGreenMax: 25, laborYellowMax: 30, expenseGreenMax: 20, expenseYellowMax: 28 };

const BRANCH_ID = "ashdod"; // "ashdod" עבור סניף אשדוד
const BRANCH_NAME = BRANCH_ID === "ashdod" ? "אשדוד" : BRANCH_ID === "yavne" ? "יבנה" : BRANCH_ID;
const BRANCH_COLOR = BRANCH_ID === "yavne" ? { main: "#2E9E6B" } : { main: "#D9645C" };

// ───────── שפה עיצובית: שילוט הרכבת התחתית של ניו יורק ─────────
const T = {
  ink: "#1F2A26", rail: "#000000", page: "#F6F8F6", card: "#FFFFFF",
  line: "#E3E9E5", line2: "#CCD6D0", mute: "#5F6B66", faint: "#93A09A",
  red: "#D9645C", green: "#2E9E6B", yellow: "#EBC85A", amber: "#B8862B",
  blue: "#4F7FBF", orange: "#E08A4F", purple: "#9A6FB8",
  redBg: "#FBECEA", greenBg: "#E7F4EC", yellowBg: "#FCF4D9",
  num: "'Barlow Condensed', 'IBM Plex Sans Hebrew', 'Segoe UI', sans-serif",
};
const ON_DARK = { [T.green]: "#1F7550", [T.amber]: "#8A6410", [T.red]: "#B4433B" }; // צבע טקסט לפי מצב
const nis = (n) => Math.round(Number(n) || 0).toLocaleString("he-IL");

const BASE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Sans+Hebrew:wght@400;500;600;700&display=swap');
html, body { margin: 0; background: #F6F8F6; }
.nyh-app { display: flex; min-height: 100vh; background: #F6F8F6; color: #1F2A26; font-family: 'IBM Plex Sans Hebrew', 'Segoe UI', Tahoma, sans-serif; font-size: 14px; line-height: 1.45; font-variant-numeric: tabular-nums; -webkit-font-smoothing: antialiased; }
.nyh-app *, .nyh-app *::before, .nyh-app *::after { box-sizing: border-box; }
.nyh-app button, .nyh-app input, .nyh-app select, .nyh-app textarea { font-family: inherit; }
.nyh-app button:focus-visible, .nyh-app a:focus-visible { outline: 2px solid #4F7FBF; outline-offset: 2px; }
.nyh-app input:focus, .nyh-app select:focus, .nyh-app textarea:focus { outline: 2px solid #2E9E6B !important; outline-offset: 1px; }
.nyh-app table { border-collapse: collapse; }

.nyh-bullet { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 26px; height: 26px; border-radius: 50%; font-weight: 700; font-size: 14px; line-height: 1; }

.nyh-rail { flex: none; width: 236px; background: #fff; color: #1F2A26; border-inline-end: 1px solid #E3E9E5; position: sticky; top: 0; height: 100vh; overflow-y: auto; display: flex; flex-direction: column; padding: 10px 14px 16px; }
.nyh-brand { border-top: 3px solid #2E9E6B; padding: 16px 6px 18px; }
.nyh-logo { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 30px; letter-spacing: 0.5px; line-height: 0.95; direction: ltr; text-align: right; }
.nyh-logo span { display: block; font-weight: 500; font-size: 22px; letter-spacing: 0; }
.nyh-branch { display: flex; align-items: center; gap: 8px; margin-top: 14px; font-weight: 600; font-size: 15px; }
.nyh-group { margin-top: 14px; }
.nyh-group-name { color: #93A09A; font-size: 12px; font-weight: 500; padding: 0 6px 6px; }
.nyh-nav { display: flex; align-items: center; gap: 10px; width: 100%; background: none; border: 0; color: #3B4742; font-size: 15px; font-weight: 500; padding: 7px 6px; border-radius: 8px; cursor: pointer; text-align: start; }
.nyh-nav:hover { background: #F1F6F3; color: #1F2A26; }
.nyh-nav.is-on { background: #E7F4EC; color: #1F7550; font-weight: 700; }
.nyh-nav-label { flex: 1; }
.nyh-count { background: #D9645C; color: #fff; border-radius: 10px; min-width: 20px; padding: 1px 6px; font-size: 12px; font-weight: 700; text-align: center; }
.nyh-count.is-quiet { background: #E3E9E5; color: #1F2A26; }
.nyh-nav.is-on .nyh-count.is-quiet { background: #fff; color: #1F7550; }
.nyh-save { margin-top: auto; padding: 16px 6px 0; display: flex; align-items: center; gap: 8px; font-size: 13px; color: #5F6B66; }
.nyh-save::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #2E9E6B; }
.nyh-save.is-saving::before { background: #EBC85A; }
.nyh-save.is-error { color: #B4433B; font-weight: 700; }
.nyh-save.is-error::before { background: #D9645C; }

.nyh-body { flex: 1; min-width: 0; }
.nyh-mtop { display: none; }
.nyh-main { max-width: 1280px; padding: 28px 32px 48px; }
.nyh-title { display: flex; align-items: center; gap: 14px; margin: 0 0 22px; font-size: 34px; font-weight: 700; line-height: 1.1; letter-spacing: -0.3px; }
.nyh-title .nyh-bullet { width: 40px; height: 40px; font-size: 21px; }
.nyh-bottom, .nyh-sheet { display: none; }
.nyh-loading { min-height: 100vh; display: flex; align-items: center; justify-content: center; gap: 12px; background: #F6F8F6; color: #1F2A26; font-family: 'IBM Plex Sans Hebrew', 'Segoe UI', sans-serif; font-size: 17px; font-weight: 600; }

.nyh-card { background: #fff; border: 1px solid #E3E9E5; border-radius: 12px; padding: 20px; overflow-x: auto; }
.nyh-card-title { font-size: 17px; font-weight: 700; margin-bottom: 14px; }
.nyh-kpi { background: #fff; border: 1px solid #E3E9E5; border-radius: 12px; padding: 14px 16px; }
.nyh-kpi-label { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #5F6B66; }
.nyh-kpi-label i { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.nyh-kpi-value { font-family: 'Barlow Condensed', 'IBM Plex Sans Hebrew', sans-serif; font-weight: 600; font-size: 32px; line-height: 1.15; margin-top: 4px; }
.nyh-kpi-sub { font-size: 12px; color: #5F6B66; margin-top: 2px; }
.nyh-btn { background: #23805A; color: #fff; border: 0; border-radius: 8px; padding: 9px 16px; cursor: pointer; font-weight: 600; font-size: 14px; white-space: nowrap; }
.nyh-btn:hover { filter: brightness(1.08); }
.nyh-btn:active { transform: translateY(1px); }
.nyh-pill { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 2px 10px 2px 9px; font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.nyh-pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

.nyh-sign { background: #E7F4EC; color: #1F2A26; border: 1px solid #CFE6D8; border-radius: 14px; padding: 10px 26px 26px; }
.nyh-sign-head { border-top: 3px solid #2E9E6B; padding-top: 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
.nyh-sign-label { font-size: 16px; font-weight: 500; color: #3B4742; }
.nyh-sign-big { font-family: 'Barlow Condensed', 'IBM Plex Sans Hebrew', sans-serif; font-weight: 700; font-size: 84px; line-height: 1; margin: 6px 0 10px; direction: ltr; text-align: right; }
.nyh-sign-big small { font-size: 44px; font-weight: 500; margin-inline-end: 6px; }
.nyh-sign-empty { font-size: 30px; font-weight: 700; margin: 10px 0 8px; }
.nyh-sign-today { padding-inline-end: 28px; margin-inline-end: 4px; border-inline-end: 1px solid #CFE6D8; }
@media (max-width: 720px) { .nyh-sign-today { padding-inline-end: 0; margin-inline-end: 0; border-inline-end: 0; padding-bottom: 14px; border-bottom: 1px solid #CFE6D8; width: 100%; } }
.nyh-sign-sub { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 15px; color: #3B4742; }
.nyh-sign-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.nyh-mp { display: inline-flex; align-items: center; gap: 2px; background: #fff; border: 1px solid #CCD6D0; border-radius: 10px; padding: 3px; }
.nyh-mp button { width: 34px; height: 34px; border: 0; border-radius: 7px; background: none; color: #1F7550; font-size: 22px; line-height: 1; cursor: pointer; }
.nyh-mp button:hover:not(:disabled) { background: #E7F4EC; }
.nyh-mp button:disabled { color: #CCD6D0; cursor: default; }
.nyh-mp select { border: 0; background: none; color: #1F2A26; font-size: 15px; font-weight: 600; padding: 6px 4px; cursor: pointer; text-align: center; text-align-last: center; }
.nyh-app .nyh-mp select:focus { outline: 2px solid #2E9E6B !important; border-radius: 6px; }
.nyh-ghost { background: #fff; color: #1F7550; border: 1px solid #B9D8C6; border-radius: 8px; padding: 8px 12px; font-size: 14px; font-weight: 600; cursor: pointer; }
.nyh-ghost:hover { background: #F1F6F3; }
.nyh-sign-foot { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 18px; font-size: 12.5px; color: #5F6B66; }

.nyh-route { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; margin-top: 30px; }
.nyh-stop { position: relative; text-align: center; padding: 0 4px; }
.nyh-stop::before { content: ""; position: absolute; top: 37px; inset-inline: 0; height: 6px; background: var(--line); }
.nyh-stop:first-child::before { inset-inline-start: 50%; }
.nyh-stop:last-child::before { inset-inline-end: 50%; }
.nyh-stop-name { height: 22px; font-size: 15px; font-weight: 600; white-space: nowrap; }
.nyh-stop-dot { position: relative; width: 20px; height: 20px; margin: 8px auto 10px; border-radius: 50%; background: #fff; border: 4px solid var(--line); }
.nyh-stop.is-end .nyh-stop-dot { width: 28px; height: 28px; margin: 4px auto 6px; border-color: #fff; box-shadow: 0 0 0 2px var(--line); }
.nyh-stop-amount { font-family: 'Barlow Condensed', 'IBM Plex Sans Hebrew', sans-serif; font-weight: 600; font-size: 26px; line-height: 1.1; direction: ltr; }
.nyh-stop-note { font-size: 12.5px; color: #5F6B66; margin-top: 2px; }

.nyh-gauges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.nyh-gauge { background: #fff; border: 1px solid #E3E9E5; border-radius: 12px; padding: 16px 18px 14px; }
.nyh-gauge-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.nyh-gauge-label { font-size: 15px; font-weight: 600; }
.nyh-gauge-num { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 52px; line-height: 1.05; margin-top: 2px; direction: ltr; text-align: right; }
.nyh-gauge-num span { font-size: 28px; font-weight: 500; }
.nyh-track { position: relative; display: flex; height: 8px; margin: 14px 0 8px; }
.nyh-track i { height: 100%; }
.nyh-track i:first-child { border-start-start-radius: 4px; border-end-start-radius: 4px; }
.nyh-track i:nth-child(3) { flex: 1; border-start-end-radius: 4px; border-end-end-radius: 4px; }
.nyh-track b { position: absolute; top: -7px; width: 4px; height: 22px; margin-inline-start: -2px; background: #1F2A26; border-radius: 2px; box-shadow: 0 0 0 2px #fff; transition: inset-inline-start 0.5s ease; }
.nyh-gauge-scale { font-size: 12.5px; color: #5F6B66; }
.nyh-gauge-note { font-size: 12.5px; margin-top: 6px; }
.nyh-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; }

@media (max-width: 900px) {
  .nyh-rail { display: none; }
  .nyh-mtop { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #fff; color: #1F2A26; border-bottom: 1px solid #E3E9E5; padding: 10px 16px; position: sticky; top: 0; z-index: 30; }
  .nyh-mtop .nyh-logo { font-size: 20px; text-align: left; }
  .nyh-mtop .nyh-logo span { display: inline; font-size: 17px; margin-left: 5px; }
  .nyh-mtop .nyh-branch { margin: 0; font-size: 14px; }
  .nyh-mtop .nyh-save { margin: 0; padding: 0; font-size: 12px; }
  .nyh-main { padding: 18px 14px 96px; }
  .nyh-title { font-size: 26px; margin-bottom: 16px; }
  .nyh-title .nyh-bullet { width: 32px; height: 32px; font-size: 17px; }
  .nyh-bottom { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; position: fixed; inset-inline: 0; bottom: 0; z-index: 40; background: #fff; border-top: 1px solid #E3E9E5; padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); }
  .nyh-bottom button { background: none; border: 0; color: #5F6B66; font-size: 11.5px; font-weight: 500; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 4px 0; cursor: pointer; position: relative; }
  .nyh-bottom button.is-on { color: #1F7550; font-weight: 700; }
  .nyh-bottom button:not(.is-on) .nyh-bullet { opacity: 0.8; }
  .nyh-bottom .nyh-count { position: absolute; top: -2px; inset-inline-start: calc(50% + 6px); }
  .nyh-sheet { display: block; position: fixed; inset: 0; z-index: 50; background: #fff; color: #1F2A26; overflow-y: auto; padding: 14px 18px 110px; }
  .nyh-sheet-head { border-top: 3px solid #2E9E6B; padding-top: 14px; display: flex; justify-content: space-between; align-items: center; font-size: 22px; font-weight: 700; }
  .nyh-sheet .nyh-nav { font-size: 17px; padding: 10px 6px; }
  .nyh-main [style*="grid-template-columns"]:not(.nyh-keep) { grid-template-columns: 1fr !important; }
  .nyh-gauges { grid-template-columns: 1fr; }
  .nyh-tiles { grid-template-columns: 1fr 1fr; }
  .nyh-card { padding: 16px 14px; }
  .nyh-app input, .nyh-app select, .nyh-app textarea { font-size: 16px !important; }
  .nyh-mp { display: flex; justify-content: space-between; }
  .nyh-mp select { flex: 1; }
  .nyh-sign { padding: 10px 18px 20px; }
  .nyh-sign-big { font-size: 60px; }
  .nyh-sign-big small { font-size: 32px; }
  .nyh-route { grid-auto-flow: row; margin-top: 22px; }
  .nyh-stop { display: grid; grid-template-columns: 28px 1fr auto; align-items: center; column-gap: 12px; text-align: start; padding: 9px 0; }
  .nyh-stop::before { top: 0; bottom: 0; height: auto; width: 6px; inset-inline: 11px auto; }
  .nyh-stop:first-child::before { top: 50%; inset-inline-start: 11px; }
  .nyh-stop:last-child::before { bottom: 50%; inset-inline-end: auto; }
  .nyh-stop-dot, .nyh-stop.is-end .nyh-stop-dot { grid-column: 1; grid-row: 1 / span 2; margin: 0 auto; }
  .nyh-stop-name { grid-column: 2; grid-row: 1; height: auto; }
  .nyh-stop-note { grid-column: 2; grid-row: 2; margin: 0; }
  .nyh-stop-amount { grid-column: 3; grid-row: 1 / span 2; font-size: 24px; }
}
.nyh-drop { border: 2px dashed transparent; transition: border-color .12s, background .12s; }
.nyh-drop.is-over { border-color: #2E9E6B; background: #F1F6F3; }
.nyh-drop-hint { margin-top: 12px; font-size: 13px; color: #5F6B66; }
@media (max-width: 720px) { .nyh-drop-hint { display: none; } }
.nyh-flags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.nyh-doc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
.nyh-doc-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 14px 0 6px; }
.nyh-doc-fields label > span, .nyh-dl label > span { display: block; font-size: 12.5px; color: #5F6B66; margin-bottom: 3px; }
.nyh-dl { display: grid; grid-template-columns: minmax(0, 1fr) 84px 104px 96px; gap: 8px 12px; align-items: start; padding: 12px 0; border-top: 1px solid #E3E9E5; }
.nyh-dl label > span { display: none; }
.nyh-dl-head { border-top: 0; padding: 14px 0 6px; font-size: 12.5px; font-weight: 600; color: #5F6B66; }
.nyh-dl-name { font-weight: 600; margin-bottom: 6px; }
.nyh-dl-name small { font-weight: 400; color: #93A09A; }
.nyh-dl-sum { font-weight: 700; padding-top: 8px; font-variant-numeric: tabular-nums; }
.nyh-dl-flags { grid-column: 1 / -1; }
.nyh-check { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #5F6B66; cursor: pointer; }
.nyh-check input { width: 16px; height: 16px; accent-color: #2E9E6B; }
.nyh-doc-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; border-top: 2px solid #CCD6D0; padding-top: 14px; margin-top: 4px; }
.nyh-pages { display: flex; gap: 8px; flex-wrap: wrap; }
.nyh-pages > button, .nyh-page-pick { position: relative; width: 76px; height: 100px; border: 1px solid #CCD6D0; border-radius: 8px; overflow: hidden; padding: 0; background: #F6F8F6; cursor: zoom-in; }
.nyh-pages img { width: 100%; height: 100%; object-fit: cover; display: block; }
.nyh-page-pick { cursor: default; }
.nyh-page-pick > button { position: absolute; top: 3px; inset-inline-end: 3px; width: 24px; height: 24px; border-radius: 50%; border: 0; background: rgba(31,42,38,.75); color: #fff; font-size: 16px; line-height: 1; cursor: pointer; }
.nyh-page-pdf { display: grid; place-items: center; height: 100%; font-weight: 700; color: #5F6B66; }
.nyh-lightbox { position: fixed; inset: 0; z-index: 9999; background: rgba(31,42,38,.9); display: flex; flex-direction: column; }
.nyh-lightbox-bar { display: flex; gap: 8px; justify-content: flex-end; padding: 10px 12px; }
.nyh-lightbox-scroll { flex: 1; overflow: auto; text-align: center; padding: 0 8px 16px; direction: ltr; }
.nyh-lightbox-scroll img { max-width: 100%; max-height: 100%; cursor: zoom-in; border-radius: 6px; }
.nyh-solo { max-width: 600px; margin: 0 auto; padding: 18px 14px 40px; }
.nyh-solo-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
@media (max-width: 720px) {
  .nyh-dl { grid-template-columns: 1fr 1fr 1fr; }
  .nyh-dl-head { display: none; }
  .nyh-dl-main { grid-column: 1 / -1; }
  .nyh-dl label > span { display: block; }
  .nyh-dl-sum { padding-top: 26px; text-align: end; }
}
label.nyh-btn, label.nyh-ghost { display: inline-block; }
@media (prefers-reduced-motion: reduce) { .nyh-app * { transition: none !important; } }
`;

// צבע המותג לפי סניף: יבנה בירוק, אשדוד באדום רך. צבעי מצב (תקין / חריגה) נשארים זהים בשני הסניפים
const RED_BRAND = { "#2E9E6B": "#D9645C", "#23805A": "#B94A42", "#1F7550": "#A8423B", "#E7F4EC": "#FBECEA", "#F1F6F3": "#FDF4F3", "#B9D8C6": "#EBC2BE", "#CFE6D8": "#F3CFCB", "#F6F8F6": "#FAF7F6" };
const BRAND_DEEP = BRANCH_ID === "yavne" ? "#23805A" : "#B94A42";
const CSS = BRANCH_ID === "yavne" ? BASE_CSS : BASE_CSS
  .replace(".nyh-save::before { content: \"\"; width: 8px; height: 8px; border-radius: 50%; background: #2E9E6B; }", ".nyh-save::before { content: \"\"; width: 8px; height: 8px; border-radius: 50%; background: #2e9e6b; }")
  .replace(/#(2E9E6B|23805A|1F7550|E7F4EC|F1F6F3|B9D8C6|CFE6D8|F6F8F6)/g, (m) => RED_BRAND[m]);

function GlobalStyle() {
  return <style>{CSS}</style>;
}

async function load(key) {
  try {
    const ref = doc(db, "branches", BRANCH_ID, "data", key);
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data().value : null;
  } catch { return null; }
}

let _setSaving = null; // global ref to update saving indicator

async function save(key, val) {
  try {
    if (_setSaving) _setSaving(true);
    const ref = doc(db, "branches", BRANCH_ID, "data", key);
    await setDoc(ref, { value: val });
    if (_setSaving) { _setSaving("ok"); setTimeout(() => _setSaving(false), 2000); }
  } catch (e) {
    console.error("🔴 Firebase save error:", key, e.message);
    if (_setSaving) _setSaving("error");
    alert("❌ שגיאת שמירה! בדוק חיבור אינטרנט.\n" + e.message);
  }
}

const fmt = (n) => Number(n || 0).toFixed(2);
const pct = (a, b) => (b > 0 ? ((a / b) * 100).toFixed(1) : "0.0");

function StatusBadge({ value, settings }) {
  const v = parseFloat(value);
  const isGreen = v <= settings.greenMax;
  const isYellow = !isGreen && v <= settings.yellowMax;
  const color = isGreen ? "#1F7550" : isYellow ? "#8A6410" : "#B4433B";
  const bg = isGreen ? T.greenBg : isYellow ? T.yellowBg : T.redBg;
  const label = isGreen ? "תקין" : isYellow ? "גבולי" : "גבוה";
  return (
    <span className="nyh-pill" style={{ background: bg, color }}>
      {v}% {label}
    </span>
  );
}

// ניווט: כל קבוצה היא "קו" בצבע משלו, כל מסך הוא תחנה
const NAV = [
  { group: "תמונת מצב", color: BRANCH_ID === "yavne" ? "#D9EEE1" : "#F8DAD7", text: BRANCH_ID === "yavne" ? "#1F7550" : "#A8423B", items: [
    { id: "dashboard", name: "דשבורד", mark: "ד" },
    { id: "pnl", name: "רווח והפסד", mark: "ר" },
    { id: "tasks", name: "משימות", mark: "מ" },
    { id: "notifications", name: "התראות", mark: "!" },
  ] },
  { group: "יום יום", color: "#FCF0C8", text: "#7A5B00", items: [
    { id: "sales", name: "מכירות", mark: "₪" },
    { id: "hours", name: "עובדים ושעות", mark: "ע" },
    { id: "cash", name: "הפקדת מזומן", mark: "פ" },
  ] },
  { group: "רכש", color: "#DDE8F7", text: "#2F5FA8", items: [
    { id: "intake", name: "קליטת תעודות", mark: "ק" },
    { id: "invoices", name: "חשבוניות", mark: "ח" },
    { id: "deliveries", name: "תעודות משלוח", mark: "ת" },
    { id: "suppliers", name: "ספקים", mark: "ס" },
  ] },
  { group: "מערכת", color: "#ECEEF0", text: "#5F6B66", items: [
    { id: "settings", name: "הגדרות", mark: "ה" },
  ] },
];
const TABS = NAV.flatMap((g) => g.items.map((t) => ({ ...t, line: g })));
const QUICK_TABS = ["dashboard", "sales", "intake", "hours"];

// חריגות מחיר: פריט בחשבונית שיקר ביותר מ-5% ממחיר הבסיס. התראה שהוסרה נשמרת בהגדרות ולא חוזרת.
const alertKey = (a) => `${a.inv.id}:${a.item.id || a.item.productId}`;
function getPriceAlerts(invoices, products, settings) {
  const dismissed = new Set((settings && settings.dismissedAlerts) || []);
  const alerts = [];
  (invoices || []).forEach((inv) => {
    (inv.items || []).forEach((item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && prod.basePrice > 0) {
        const diff = ((parseFloat(item.price) - parseFloat(prod.basePrice)) / parseFloat(prod.basePrice)) * 100;
        const a = { inv, item, prod, diff };
        if (diff > 5 && !dismissed.has(alertKey(a))) alerts.push(a);
      }
    });
  });
  return alerts;
}

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [sales, setSales] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [hours, setHours] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [pending, setPending] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [cashDeposits, setCashDeposits] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [pettyCash, setPettyCash] = useState([]);
  const [lastUpdated, setLastUpdated] = useState({});
  const [transfers, setTransfers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // saveQ: תור שמירה — מונע race conditions
  const saveQ = useRef({});
  const saveTimer = useRef({});

  const persist = async (key, val) => {
    // נקה undefined — Firestore לא מקבל undefined
    const clean = (obj) => {
      if (Array.isArray(obj)) return obj.map(clean);
      if (obj && typeof obj === "object") {
        return Object.fromEntries(Object.entries(obj).filter(([,v]) => v !== undefined).map(([k,v]) => [k, clean(v)]));
      }
      return obj;
    };
    const cleanVal = clean(val);
    saveQ.current[key] = cleanVal;
    // debounce: המתן 300ms לפני שמירה — תמיד שומר את הערך האחרון
    clearTimeout(saveTimer.current[key]);
    saveTimer.current[key] = setTimeout(async () => {
      const latest = saveQ.current[key];
      setSaveStatus("saving");
      try {
        await setDoc(doc(db, "branches", BRANCH_ID, "data", key), { value: latest });
        setSaveStatus("ok");
        setTimeout(() => setSaveStatus(null), 2000);
      } catch (e) {
        console.error("🔴 save error:", key, e.message);
        setSaveStatus("error");
        alert("❌ שגיאת שמירה!\n" + e.message);
      }
    }, 300);
  };

  // Setters — מעדכנים state ושומרים. עם functional update תמיד נכון.
  const uSetSuppliers = (val) => setSuppliers(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.suppliers, v); return v; });
  const uSetProducts = (val) => setProducts(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.products, v); return v; });
  const uSetInvoices = (val) => setInvoices(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.invoices, v); return v; });
  const uSetSales = (val) => setSales(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.sales, v); const ts = new Date().toISOString(); setLastUpdated(p => { const nu = { ...p, sales: ts }; persist(STORAGE_KEYS.lastUpdated, nu); return nu; }); return v; });
  const uSetEmployees = (val) => setEmployees(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.employees, v); return v; });
  const uSetHours = (val) => setHours(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.hours, v); const ts = new Date().toISOString(); setLastUpdated(p => { const nu = { ...p, hours: ts }; persist(STORAGE_KEYS.lastUpdated, nu); return nu; }); return v; });
  const uSetSettings = (val) => setSettings(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.settings, v); return v; });
  const uSetPending = (val) => setPending(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.pending, v); return v; });
  const uSetExpenses = (val) => setExpenses(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.expenses, v); return v; });
  const uSetDeliveries = (val) => setDeliveries(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.deliveries, v); return v; });
  const uSetCashDeposits = (val) => setCashDeposits(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.cashDeposits, v); return v; });
  const uSetTasks = (val) => setTasks(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.tasks, v); return v; });
  const uSetFixedExpenses = (val) => setFixedExpenses(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.fixedExpenses, v); return v; });
  const uSetPettyCash = (val) => setPettyCash(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.pettyCash, v); return v; });
  const uSetTransfers = (val) => setTransfers(prev => { const v = typeof val === "function" ? val(prev) : val; persist(STORAGE_KEYS.transfers, v); return v; });

  useEffect(() => {
    // טעינה מ-Firebase — onSnapshot לעדכונים בזמן אמת
    const setters = {
      [STORAGE_KEYS.suppliers]: setSuppliers,
      [STORAGE_KEYS.products]: setProducts,
      [STORAGE_KEYS.invoices]: setInvoices,
      [STORAGE_KEYS.sales]: setSales,
      [STORAGE_KEYS.employees]: setEmployees,
      [STORAGE_KEYS.hours]: setHours,
      [STORAGE_KEYS.settings]: (v) => setSettings(v || DEFAULT_SETTINGS),
      [STORAGE_KEYS.pending]: setPending,
      [STORAGE_KEYS.expenses]: setExpenses,
      [STORAGE_KEYS.deliveries]: setDeliveries,
      [STORAGE_KEYS.cashDeposits]: setCashDeposits,
      [STORAGE_KEYS.tasks]: setTasks,
      [STORAGE_KEYS.fixedExpenses]: setFixedExpenses,
      [STORAGE_KEYS.pettyCash]: setPettyCash,
      [STORAGE_KEYS.lastUpdated]: (v) => setLastUpdated(v || {}),
      [STORAGE_KEYS.transfers]: (v) => setTransfers(v || []),
    };
    const keys = Object.keys(setters);
    const loadedKeys = new Set();
    const unsubs = keys.map(key => {
      const setter = setters[key];
      const ref = doc(db, "branches", BRANCH_ID, "data", key);
      return onSnapshot(ref, (snap) => {
        setter(snap.exists() ? (snap.data().value || []) : (key === STORAGE_KEYS.settings ? DEFAULT_SETTINGS : []));
        loadedKeys.add(key);
        if (loadedKeys.size >= keys.length) setLoaded(true);
      }, () => {
        loadedKeys.add(key);
        if (loadedKeys.size >= keys.length) setLoaded(true);
      });
    });
    return () => unsubs.forEach(u => u());
  }, []);

  // סנכרון אוטומטי: המשימה היומית קוראת ל-window.nyhSync כדי להזין מכירות בלי העלאת קבצים
  useEffect(() => {
    const FIELDS = ["kupa", "wolt", "taprit", "mishlocha", "otherDelivery"];
    const toPatch = (r) => Object.fromEntries(FIELDS.filter((k) => r[k] !== undefined && r[k] !== null && r[k] !== "" && isFinite(Number(r[k]))).map((k) => [k, String(Math.round(Number(r[k]) * 100) / 100)]));
    const pick = (s) => Object.fromEntries(FIELDS.filter((k) => s[k] !== undefined).map((k) => [k, s[k]]));
    const valid = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => r && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
    const apply = (list, rows) => {
      const next = [...list];
      const changes = [];
      for (const r of valid(rows)) {
        const patch = toPatch(r);
        if (Object.keys(patch).length === 0) continue;
        const idx = next.findIndex((s) => s.date === r.date);
        if (idx >= 0 && Object.keys(patch).every((k) => Number(next[idx][k] || 0) === Number(patch[k]))) continue;
        const merged = idx >= 0 ? { ...next[idx], ...patch } : { id: "sync-" + r.date, date: r.date, kupa: "0", wolt: "0", ...patch };
        changes.push({ date: r.date, before: idx >= 0 ? pick(next[idx]) : null, after: pick(merged) });
        if (idx >= 0) next[idx] = merged; else next.push(merged);
      }
      return { next, changes };
    };
    window.nyhSync = (rows, opts = {}) => {
      if (!loaded) return { ok: false, error: "הנתונים עוד לא נטענו" };
      const { changes } = apply(sales, rows);
      if (!opts.dryRun && changes.length > 0) uSetSales((prev) => apply(prev, rows).next);
      return { ok: true, branch: BRANCH_ID, dryRun: !!opts.dryRun, days: valid(rows).length, changed: changes.length, changes };
    };
    // שעות עובדים: שורות של { date, name, hours } משעון הנוכחות בקופה. עובד משויך לפי שם, ועובד שלא קיים במערכת לא נוצר לבד
    const norm = (t) => String(t || "").replace(/\s+/g, " ").trim();
    const findEmp = (name) => {
      const n = norm(name);
      if (!n) return null;
      const exact = employees.filter((e) => norm(e.name) === n);
      if (exact.length === 1) return exact[0];
      const loose = employees.filter((e) => norm(e.name) && (n.includes(norm(e.name)) || norm(e.name).includes(n)));
      return loose.length === 1 ? loose[0] : null;
    };
    const applyHours = (list, rows) => {
      let next = [...list];
      const changes = [];
      const unmatched = new Set();
      for (const r of valid(rows)) {
        const h = Math.round(Number(r.hours) * 100) / 100;
        if (!(h > 0) || h > 24) continue;
        const emp = findEmp(r.name);
        if (!emp) { unmatched.add(norm(r.name)); continue; }
        const mine = next.filter((x) => x.date === r.date && x.employeeId === emp.id);
        const before = mine.reduce((a, x) => a + (parseFloat(x.hours) || 0), 0);
        if (mine.length > 0 && Math.abs(before - h) < 0.01) continue;
        changes.push({ date: r.date, name: emp.name, before: mine.length ? Math.round(before * 100) / 100 : null, after: h });
        if (mine.length > 0) {
          const keep = mine[0].id;
          next = next.filter((x) => !(x.date === r.date && x.employeeId === emp.id && x.id !== keep)).map((x) => (x.id === keep ? { ...x, hours: String(h) } : x));
        } else {
          next.push({ id: `sync-${r.date}-${emp.id}`, date: r.date, employeeId: emp.id, hours: String(h) });
        }
      }
      return { next, changes, unmatched: [...unmatched] };
    };
    window.nyhSyncHours = (rows, opts = {}) => {
      if (!loaded) return { ok: false, error: "הנתונים עוד לא נטענו" };
      const { changes, unmatched } = applyHours(hours, rows);
      if (!opts.dryRun && changes.length > 0) uSetHours((prev) => applyHours(prev, rows).next);
      return { ok: true, branch: BRANCH_ID, dryRun: !!opts.dryRun, changed: changes.length, changes, unmatched, employees: employees.map((e) => e.name) };
    };
    return () => { delete window.nyhSync; delete window.nyhSyncHours; };
  });

  if (!loaded) return (
    <>
      <GlobalStyle />
      <div className="nyh-loading" dir="rtl">
        <span className="nyh-bullet" style={{ background: BRANCH_COLOR.main, color: "#fff" }}>{BRANCH_NAME[0]}</span>
        טוען את נתוני סניף {BRANCH_NAME}
      </div>
    </>
  );

  const current = TABS.find((t) => t.id === tab) || TABS[0];
  const openTasks = tasks.filter((t) => !t.done).length;
  const alertCount = pending.length + getPriceAlerts(invoices, products, settings).length;
  const go = (id) => { setTab(id); setMenuOpen(false); window.scrollTo(0, 0); };
  const saveText = saveStatus === "error" ? "שגיאת שמירה" : saveStatus === "saving" ? "שומר" : saveStatus === "ok" ? "נשמר" : "מחובר";
  const saveBox = <div className={"nyh-save is-" + (saveStatus || "idle")}>{saveText}</div>;
  const branchBox = (
    <div className="nyh-branch">
      <span className="nyh-bullet" style={{ background: BRANCH_COLOR.main, color: "#fff" }}>{BRANCH_NAME[0]}</span>
      סניף {BRANCH_NAME}
    </div>
  );
  // מסך צילום בלבד למנהל הסניף: אותה כתובת עם ‎#scan בסוף
  if (window.location.hash === "#scan") return (
    <div dir="rtl" className="nyh-solo">
      <GlobalStyle />
      <div className="nyh-solo-top">{branchBox}{saveBox}</div>
      <DocIntake suppliers={suppliers} products={products} invoices={invoices} deliveries={deliveries} pending={pending} setPending={uSetPending} />
    </div>
  );
  const navButton = (t) => (
    <button key={t.id} onClick={() => go(t.id)} className={"nyh-nav" + (tab === t.id ? " is-on" : "")} aria-current={tab === t.id ? "page" : undefined}>
      <span className="nyh-bullet" style={{ background: t.line.color, color: t.line.text }}>{t.mark}</span>
      <span className="nyh-nav-label">{t.name}</span>
      {t.id === "notifications" && alertCount > 0 && <span className="nyh-count">{alertCount}</span>}
      {t.id === "tasks" && openTasks > 0 && <span className="nyh-count is-quiet">{openTasks}</span>}
    </button>
  );
  const navGroups = NAV.map((g) => (
    <div key={g.group} className="nyh-group">
      <div className="nyh-group-name">{g.group}</div>
      {TABS.filter((t) => t.line === g).map(navButton)}
    </div>
  ));

  return (
    <div dir="rtl" className="nyh-app">
      <GlobalStyle />

      {/* שלט הניווט — דסקטופ */}
      <aside className="nyh-rail">
        <div className="nyh-brand">
          <div className="nyh-logo">NEW YORK<span>hotdog</span></div>
          {branchBox}
        </div>
        <nav>{navGroups}</nav>
        {saveBox}
      </aside>

      <div className="nyh-body">
        {/* פס עליון — נייד */}
        <div className="nyh-mtop">
          {branchBox}
          {saveBox}
          <div className="nyh-logo">NEW YORK<span>hotdog</span></div>
        </div>

        <main className="nyh-main">
          <h1 className="nyh-title">
            <span className="nyh-bullet" style={{ background: current.line.color, color: current.line.text }}>{current.mark}</span>
            {current.name}
          </h1>
        {tab === "dashboard" && <Dashboard invoices={invoices} sales={sales} suppliers={suppliers} products={products} settings={settings} hours={hours} employees={employees} expenses={expenses} cashDeposits={cashDeposits} deliveries={deliveries} tasks={tasks} fixedExpenses={fixedExpenses} pettyCash={pettyCash} lastUpdated={lastUpdated} transfers={transfers} />}
        {tab === "suppliers" && <Suppliers suppliers={suppliers} setSuppliers={uSetSuppliers} products={products} setProducts={uSetProducts} />}
        {tab === "invoices" && <Invoices onScan={() => go("intake")} invoices={invoices} setInvoices={uSetInvoices} suppliers={suppliers} setSuppliers={uSetSuppliers} products={products} setProducts={uSetProducts} settings={settings} pending={pending} setPending={uSetPending} pettyCash={pettyCash} setPettyCash={uSetPettyCash} transfers={transfers} setTransfers={uSetTransfers} />}
        {tab === "sales" && <Sales sales={sales} setSales={uSetSales} />}
        {tab === "hours" && <Hours hours={hours} setHours={uSetHours} employees={employees} setEmployees={uSetEmployees} sales={sales} settings={settings} />}
        {tab === "pnl" && <PnL sales={sales} invoices={invoices} hours={hours} employees={employees} expenses={expenses} deliveries={deliveries} fixedExpenses={fixedExpenses} setFixedExpenses={uSetFixedExpenses} pettyCash={pettyCash} />}
        {tab === "tasks" && <Tasks tasks={tasks} setTasks={uSetTasks} />}
        {tab === "deliveries" && <Deliveries onScan={() => go("intake")} deliveries={deliveries} setDeliveries={uSetDeliveries} suppliers={suppliers} products={products} setSuppliers={uSetSuppliers} setProducts={uSetProducts} pending={pending} setPending={uSetPending} invoices={invoices} setInvoices={uSetInvoices} />}
        {tab === "cash" && <CashDeposits cashDeposits={cashDeposits} setCashDeposits={uSetCashDeposits} sales={sales} employees={employees} />}
        {tab === "intake" && <DocIntake suppliers={suppliers} products={products} invoices={invoices} deliveries={deliveries} pending={pending} setPending={uSetPending} onReview={() => go("notifications")} />}
        {tab === "notifications" && <Notifications deliveries={deliveries} setDeliveries={uSetDeliveries} settings={settings} setSettings={uSetSettings} pending={pending} setPending={uSetPending} suppliers={suppliers} products={products} invoices={invoices} setInvoices={uSetInvoices} setSuppliers={uSetSuppliers} setProducts={uSetProducts} />}
        {tab === "settings" && <Settings settings={settings} setSettings={uSetSettings} />}
        </main>
      </div>

      {/* ניווט תחתון — נייד */}
      <nav className="nyh-bottom">
        {TABS.filter((t) => QUICK_TABS.includes(t.id)).map((t) => (
          <button key={t.id} onClick={() => go(t.id)} className={tab === t.id && !menuOpen ? "is-on" : ""}>
            <span className="nyh-bullet" style={{ background: t.line.color, color: t.line.text }}>{t.mark}</span>
            {t.name === "עובדים ושעות" ? "שעות" : t.name}
          </button>
        ))}
        <button onClick={() => setMenuOpen((o) => !o)} className={menuOpen || !QUICK_TABS.includes(tab) ? "is-on" : ""}>
          <span className="nyh-bullet" style={{ background: "#ECEEF0", color: "#1F2A26" }}>{menuOpen ? "×" : "≡"}</span>
          כל המסכים
          {alertCount > 0 && <span className="nyh-count">{alertCount}</span>}
        </button>
      </nav>
      {menuOpen && (
        <div className="nyh-sheet">
          <div className="nyh-sheet-head">
            כל המסכים
            {branchBox}
          </div>
          {navGroups}
        </div>
      )}
    </div>
  );
}

function Dashboard({ invoices, sales, suppliers, products, settings, hours, employees, expenses, cashDeposits = [], deliveries = [], tasks = [], fixedExpenses = [], pettyCash = [], lastUpdated = {}, transfers = [] }) {
  const [aiMessages, setAiMessages] = useState([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const parseXlsxSales = async (file) => {
    setImporting(true);
    setImportError("");
    setImportPreview(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      // Use SheetJS (XLSX) if available, otherwise parse CSV
      if (typeof window.XLSX === "undefined") {
        throw new Error("ספריית XLSX לא נטענה — נסה לרענן");
      }
      const wb = window.XLSX.read(uint8, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1 });

      // Find header row (contains תאריך מכירה)
      let headerRow = -1;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].some(c => String(c||"").includes("תאריך"))) { headerRow = i; break; }
      }
      if (headerRow === -1) throw new Error("לא נמצאה שורת כותרות בקובץ");

      const headers = rows[headerRow];
      const dateCol = headers.findIndex(h => String(h||"").includes("תאריך"));
      const typeCol = headers.findIndex(h => String(h||"").includes("סוג"));
      const amountCol = headers.findIndex(h => String(h||"").includes("סה") || String(h||"").includes("סכום"));
      const customerCol = headers.findIndex(h => String(h||"").includes("לקוח"));

      const byDate = {};
      for (let i = headerRow + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row[dateCol]) continue;
        const rawDate = String(row[dateCol] || "");
        // Parse DD/MM/YYYY
        const parts = rawDate.split("/");
        if (parts.length !== 3) continue;
        const isoDate = `${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}`;
        const type = String(row[typeCol] || "");
        const amount = parseFloat(row[amountCol] || 0);
        const customer = String(row[customerCol] || "");
        if (!byDate[isoDate]) byDate[isoDate] = { kupa: 0, wolt: 0 };
        if (type === "חיוב") {
          byDate[isoDate].kupa += amount;
        } else if (type === "תעודת משלוח") {
          byDate[isoDate].wolt += amount;
        }
      }

      const preview = Object.entries(byDate)
        .filter(([, v]) => v.kupa > 0 || v.wolt > 0)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, v]) => ({ date, kupa: String(Math.round(v.kupa * 100) / 100), wolt: String(Math.round(v.wolt * 100) / 100) }));

      if (preview.length === 0) throw new Error("לא נמצאו נתוני מכירות בקובץ");
      setImportPreview(preview);
    } catch(e) {
      setImportError("שגיאה: " + e.message);
    }
    setImporting(false);
  };

  const confirmImport = () => {
    if (!importPreview) return;
    setSales(prev => {
      let updated = [...prev];
      for (const row of importPreview) {
        const idx = updated.findIndex(s => s.date === row.date);
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], kupa: row.kupa, wolt: row.wolt };
        } else {
          updated.push({ id: Date.now().toString() + Math.random(), date: row.date, kupa: row.kupa, wolt: row.wolt });
        }
      }
      return updated;
    });
    setImportPreview(null);
    alert(`✅ יובאו ${importPreview.length} ימי מכירה בהצלחה!`);
  };

  const monthKey = selectedMonth;
  const monthlySales = sales.filter((s) => s.date?.startsWith(monthKey));
  const totalSales = monthlySales.reduce((a, s) => a + (parseFloat(s.kupa) || 0) + (parseFloat(s.wolt) || 0), 0);
  const totalKupa = monthlySales.reduce((a, s) => a + (parseFloat(s.kupa) || 0), 0);
  const totalWolt = monthlySales.reduce((a, s) => a + (parseFloat(s.wolt) || 0), 0);
  const monthlyInvoices = invoices.filter((i) => i.date?.startsWith(monthKey));
  const monthlyDeliveries = deliveries.filter((d) => d.date?.startsWith(monthKey));

  // פוד קוסט חכם: ספק עם חשבונית החודש → חשבונית בלבד; ספק ללא חשבונית → תעודות משלוח
  const suppliersWithInvoice = new Set(monthlyInvoices.map(i => i.supplierId));
  const invoiceCost = monthlyInvoices.reduce((a, i) => a + (parseFloat(i.total) || 0), 0);
  const deliveryCostNoInvoice = monthlyDeliveries
    .filter(d => !suppliersWithInvoice.has(d.supplierId))
    .reduce((a, d) => a + (parseFloat(d.total) || 0), 0);
  const pettyCashCost = (pettyCash || []).filter(p => p.date?.startsWith(monthKey)).reduce((a, p) => a + (p.amountNet || 0), 0);
  const transfersOut = (transfers || []).filter(t => t.date?.startsWith(monthKey) && t.direction === "out").reduce((a, t) => a + parseFloat(t.total || 0), 0);
  const transfersIn = (transfers || []).filter(t => t.date?.startsWith(monthKey) && t.direction === "in").reduce((a, t) => a + parseFloat(t.total || 0), 0);
  const totalCost = invoiceCost + deliveryCostNoInvoice + pettyCashCost - transfersOut + transfersIn;
  const deliveryCovered = monthlyDeliveries.filter(d => suppliersWithInvoice.has(d.supplierId)).reduce((a, d) => a + (parseFloat(d.total) || 0), 0);
  const totalSalesNetVAT = totalSales / 1.18; // מכירות ללא מע"מ לצורך חישוב פוד קוסט
  const foodCostPct = parseFloat(pct(totalCost, totalSalesNetVAT));

  // Labor cost
  const monthlyHours = hours.filter((h) => h.date?.startsWith(monthKey));
  // חישוב שכר זכיין יחסי לפי ימים שעברו בחודש
  const isCurrentMonth = monthKey === currentMonthKey;
  const franchiseCostProrated = (() => {
    const now = new Date();
    const year = parseInt(monthKey.split("-")[0]);
    const month = parseInt(monthKey.split("-")[1]) - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysPassed = isCurrentMonth ? now.getDate() : daysInMonth;
    const ratio = daysPassed / daysInMonth;
    return employees.filter(e => e.type === "franchise").reduce((a, e) => a + parseFloat(e.monthlyFee || 0) * ratio, 0);
  })();
  const franchiseCost = isCurrentMonth ? franchiseCostProrated : employees.filter(e => e.type === "franchise").reduce((a, e) => a + parseFloat(e.monthlyFee || 0), 0);
  const totalLaborCost = monthlyHours.reduce((a, h) => {
    const emp = employees.find((e) => e.id === h.employeeId);
    if (!emp) return a;
    const rate = emp.type === "franchise" ? 0 : (parseFloat(emp.hourlyRate) || 0) * 1.125;
    return a + (parseFloat(h.hours) || 0) * rate;
  }, 0) + franchiseCost;
  const totalLaborHours = monthlyHours.reduce((a, h) => a + (parseFloat(h.hours) || 0), 0);
  const laborCostPct = parseFloat(pct(totalLaborCost, totalSalesNetVAT));
  const primeCostPct = parseFloat((foodCostPct + laborCostPct).toFixed(1));

  // Operational expenses this month
  const monthlyExpenses = (expenses || []).filter(e => e.date?.startsWith(monthKey));
  const totalExpenses = monthlyExpenses.reduce((a, e) => a + parseFloat(e.amount || 0), 0);

  // חישוב רווח נקי — זהה ל-PnL (מע"מ + עמלות + הוצאות קבועות)
  const totalTaprit = monthlySales.reduce((a, s) => a + parseFloat(s.taprit || 0), 0);
  const totalMishlocha = monthlySales.reduce((a, s) => a + parseFloat(s.mishlocha || 0), 0);
  const totalRegularKupa = totalKupa - totalTaprit - totalMishlocha;
  const netRevenue = (totalRegularKupa / 1.18) + (totalTaprit * 0.90 / 1.18) + (totalMishlocha * 0.85 / 1.18) + (totalWolt * 0.73 / 1.18);
  const totalFixed = (fixedExpenses || []).reduce((a, e) => a + parseFloat(e.amount || 0), 0);
  const netProfit = netRevenue - totalCost - totalLaborCost - totalExpenses - totalFixed;
  const netProfitPct = parseFloat(pct(netProfit, netRevenue));
  const netColor = netProfitPct >= 15 ? "#2E9E6B" : netProfitPct >= 5 ? "#B8862B" : "#D9645C";
  const expensePct = parseFloat(pct(totalExpenses + totalFixed, netRevenue));
  const expenseColor = expensePct <= (settings.expenseGreenMax ?? 20) ? "#2E9E6B" : expensePct <= (settings.expenseYellowMax ?? 28) ? "#B8862B" : "#D9645C";

  const lcColor = laborCostPct <= settings.laborGreenMax ? "#2E9E6B" : laborCostPct <= settings.laborYellowMax ? "#B8862B" : "#D9645C";
  const pcColor = primeCostPct <= 55 ? "#2E9E6B" : primeCostPct <= 65 ? "#B8862B" : "#D9645C";

  const alerts = getPriceAlerts(invoices, products, settings);

  const supplierStats = suppliers.map((sup) => {
    const supInvoices = monthlyInvoices.filter((i) => i.supplierId === sup.id);
    const invoiceCostSup = supInvoices.reduce((a, i) => a + (parseFloat(i.total) || 0), 0);
    // אם אין חשבונית לספק זה החודש — קח מתעודות משלוח
    const hasInvoice = supInvoices.length > 0;
    const deliveryCostSup = hasInvoice ? 0 : monthlyDeliveries
      .filter(d => d.supplierId === sup.id)
      .reduce((a, d) => a + (parseFloat(d.total) || 0), 0);
    const cost = invoiceCostSup + deliveryCostSup;
    return { ...sup, cost, pct: parseFloat(pct(cost, totalSalesNetVAT)), fromDelivery: !hasInvoice && deliveryCostSup > 0 };
  }).filter((s) => s.cost > 0);

  const fcColor = foodCostPct <= settings.greenMax ? "#2E9E6B" : foodCostPct <= settings.yellowMax ? "#B8862B" : "#D9645C";

  // Labor per employee this month
  const franchiseEmployees = employees.filter(e => e.type === "franchise");
  const empStats = employees.map((emp) => {
    if (emp.type === "franchise") {
      return { ...emp, hrs: 0, cost: parseFloat(emp.monthlyFee || 0), isFranchise: true };
    }
    const empHours = monthlyHours.filter((h) => h.employeeId === emp.id);
    const hrs = empHours.reduce((a, h) => a + (parseFloat(h.hours) || 0), 0);
    const cost = hrs * (parseFloat(emp.hourlyRate) || 0) * 1.125;
    return { ...emp, hrs, cost, isFranchise: false };
  }).filter((e) => e.hrs > 0 || e.isFranchise);

  const lcSettings = { greenMax: settings.laborGreenMax, yellowMax: settings.laborYellowMax };

  const buildContext = () => {
    const allSales = [...sales].sort((a,b) => a.date.localeCompare(b.date));
    const monthlySalesData = allSales.filter(s => s.date?.startsWith(monthKey));
    const dayOfWeekStats = {};
    monthlySalesData.forEach(s => {
      const d = new Date(s.date);
      const dayNum = d.getDay();
      if (dayNum === 5) return; // שישי — סגור, לא נכלל בניתוח
      const day = ["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"][dayNum];
      if (!dayOfWeekStats[day]) dayOfWeekStats[day] = { total: 0, count: 0 };
      dayOfWeekStats[day].total += (parseFloat(s.kupa)||0) + (parseFloat(s.wolt)||0);
      dayOfWeekStats[day].count++;
    });
    const dayStats = Object.entries(dayOfWeekStats).map(([d,v]) => `${d}: ממוצע ₪${(v.total/v.count).toFixed(0)}`).join(", ");
    const topSuppliers = supplierStats.slice(0,5).map(s => `${s.name}: ₪${s.cost.toFixed(0)} (${s.pct}%)`).join(", ");
    const priceAlerts = alerts.slice(0,5).map(a => `${a.prod.name} אצל ${suppliers.find(s=>s.id===a.inv.supplierId)?.name||"?"}: +${a.diff.toFixed(1)}%`).join(", ");
    const empData = empStats.map(e => `${e.name}: ${e.hrs}ש, ₪${e.cost.toFixed(0)}`).join(", ");
    const expenseData = (expenses||[]).filter(e=>e.date?.startsWith(monthKey)).reduce((a,e)=>a+parseFloat(e.amount||0),0);

    return `אתה יועץ עסקי מומחה למסעדות מזון מהיר וניהול עלויות. אתה מנתח את עסק "New York Hotdog" בסניף ${BRANCH_NAME} — רשת נקניקיות גורמה כשרה.

תפריט העסק: נקניקיות ניו-יורק (קלאסי ₪37, מנהטן ₪42, ברודווי ₪40, ברוקלין ₪40, הארלם ₪42), טוסט נקניק ₪37, נקניקיית נשנוש ₪13, ילדים ₪18, נאצ'וס ₪15. גם מכירות ב-Wolt.

שעות פעילות: ראשון–חמישי בלבד. שישי — הסניף סגור. מכירות שמופיעות ביום שישי הן הזמנות Wolt שנכנסו אחרי חצות (מוצאי שישי/ליל שבת) ולא מייצגות פעילות עסקית של יום שישי. אל תנתח את שישי כיום עסקי.

נתוני החודש הנוכחי (${monthKey}):
- סה"כ מכירות: ₪${totalSales.toFixed(0)} (קופה: ₪${totalKupa.toFixed(0)} | וולט: ₪${totalWolt.toFixed(0)})
- עלות מזון (פוד קוסט): ₪${totalCost.toFixed(0)} = ${foodCostPct}% | יעד: עד ${settings.greenMax}%
- עלות עבודה (לייבור): ₪${totalLaborCost.toFixed(0)} = ${laborCostPct}% | יעד: עד ${settings.laborGreenMax}%
- פריים קוסט: ${primeCostPct}% | יעד: עד 55%
- הוצאות תפעול: ₪${totalExpenses.toFixed(0)} = ${expensePct.toFixed(1)}%
- רווח נקי: ₪${netProfit.toFixed(0)} = ${netProfitPct}%
- ימי מכירה מוזנים: ${monthlySalesData.length}

ספקים עיקריים החודש: ${topSuppliers || "אין עדיין"}
חריגות מחיר: ${priceAlerts || "אין חריגות"}
עובדים פעילים: ${empData || "אין נתונים"}
הוצאות תפעול החודש: ₪${expenseData.toFixed(0)}
מכירות לפי יום בשבוע (ללא שישי): ${dayStats || "אין מספיק נתונים"}

ענה בעברית, תהיה ספציפי לנתונים האמיתיים, תזהה בעיות ותתן המלצות מעשיות. אל תאמר "אני לא יכול לדעת" — נתח את מה שיש. השתמש בנתונים המספריים הספציפיים בתשובתך.`;
  };

  const sendAIMessage = async () => {
    const msg = aiInput.trim();
    if (!msg || aiLoading) return;
    setAiInput("");
    const userMsg = { role: "user", content: msg };
    setAiMessages(prev => [...prev, userMsg]);
    setAiLoading(true);
    try {
      const systemPrompt = buildContext();
      const history = [...aiMessages, userMsg].slice(-10);
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-5-5",
          max_tokens: 1000,
          system: systemPrompt,
          messages: history.map(m => ({ role: m.role, content: m.content }))
        })
      });
      const data = await response.json();
      const text = data.content?.find(b => b.type === "text")?.text || "שגיאה בקבלת תשובה";
      setAiMessages(prev => [...prev, { role: "assistant", content: text }]);
      setTimeout(() => {
        const el = document.getElementById("ai-messages");
        if (el) el.scrollTop = el.scrollHeight;
      }, 100);
    } catch(e) {
      setAiMessages(prev => [...prev, { role: "assistant", content: "❌ שגיאה: " + e.message }]);
    }
    setAiLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* השלט הראשי: רווח נקי וקו הכסף של החודש */}
      {(() => {
        const [y, m] = selectedMonth.split("-").map(Number);
        const monthLabel = new Date(y, m - 1, 1).toLocaleDateString("he-IL", { month: "long", year: "numeric" });
        const stamp = (iso) => `${new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "numeric" })} ${new Date(iso).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}`;
        const stops = [
          { name: "מכירות", amount: totalSales, note: "כולל מע״מ" },
          { name: "מע״מ ועמלות", amount: -(totalSales - netRevenue), note: `נשאר ₪${nis(netRevenue)}` },
          { name: "מזון", amount: -totalCost, note: `${foodCostPct}%` },
          { name: "עבודה", amount: -totalLaborCost, note: `${laborCostPct}%` },
          { name: "תפעול וקבועות", amount: -(totalExpenses + totalFixed), note: `${expensePct}%` },
          { name: "רווח נקי", amount: netProfit, note: `${netProfitPct}%`, end: true },
        ];
        return (
          <section className="nyh-sign">
            <div className="nyh-sign-head">
              {isCurrentMonth && (() => {
                const d0 = new Date();
                const todayKey = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`;
                const t = sales.find((x) => x.date === todayKey);
                const tk = t ? parseFloat(t.kupa) || 0 : 0, tw = t ? parseFloat(t.wolt) || 0 : 0;
                const upd = lastUpdated.sales ? new Date(lastUpdated.sales) : null;
                const updToday = upd && upd.toDateString() === new Date().toDateString();
                return (
                  <div className="nyh-sign-today">
                    <div className="nyh-sign-label">המכירות היום, {new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "numeric" })}</div>
                    {t && tk + tw > 0 ? (
                      <>
                        <div className="nyh-sign-big"><small>₪</small>{nis(tk + tw)}</div>
                        <div className="nyh-sign-sub">קופה ₪{nis(tk)}, וולט ₪{nis(tw)}{updToday ? `, נכון ל-${upd.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}` : ""}</div>
                      </>
                    ) : (
                      <>
                        <div className="nyh-sign-empty">עוד לא התעדכן</div>
                        <div className="nyh-sign-sub">המכירות של היום נכנסות בעדכון של אחר הצהריים.</div>
                      </>
                    )}
                  </div>
                );
              })()}
              <div>
                <div className="nyh-sign-label">{totalSales > 0 ? `סך המכירות, ${monthLabel}` : monthLabel}</div>
                {totalSales > 0 ? (
                  <>
                    <div className="nyh-sign-big"><small>₪</small>{nis(totalSales)}</div>
                    <div className="nyh-sign-sub">{monthlySales.length} ימי מכירה, ממוצע ₪{nis(totalSales / monthlySales.length)} ליום</div>
                  </>
                ) : (
                  <>
                    <div className="nyh-sign-empty">עוד אין מכירות לחודש הזה</div>
                    <div className="nyh-sign-sub">המכירות מתעדכנות אוטומטית פעמיים ביום, והתמונה מתמלאת כאן.</div>
                  </>
                )}
              </div>
              <div className="nyh-sign-tools">
                {selectedMonth !== currentMonthKey && (
                  <button className="nyh-ghost" onClick={() => setSelectedMonth(currentMonthKey)}>חזרה לחודש הנוכחי</button>
                )}
                <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
              </div>
            </div>

            {totalSales > 0 && (
              <div className="nyh-route" style={{ "--line": BRANCH_COLOR.main }}>
                {stops.map((s) => (
                  <div key={s.name} className={"nyh-stop" + (s.end ? " is-end" : "")}>
                    <div className="nyh-stop-name">{s.name}</div>
                    <div className="nyh-stop-dot" style={s.end ? { background: netProfit >= 0 ? T.green : T.faint } : undefined} />
                    <div className="nyh-stop-amount" style={s.end && netProfit >= 0 ? { color: "#1F7550" } : undefined}>{s.amount < 0 ? "−" : ""}₪{nis(Math.abs(s.amount))}</div>
                    <div className="nyh-stop-note">{s.note}</div>
                  </div>
                ))}
              </div>
            )}

            {(lastUpdated.sales || lastUpdated.hours) && (
              <div className="nyh-sign-foot">
                {lastUpdated.sales && <span>מכירות עודכנו {stamp(lastUpdated.sales)}</span>}
                {lastUpdated.hours && <span>שעות עודכנו {stamp(lastUpdated.hours)}</span>}
              </div>
            )}
          </section>
        );
      })()}

      {/* שלושת המדדים מול היעדים */}
      {totalSales > 0 && (
        <div className="nyh-gauges">
          <Gauge label="פוד קוסט" value={foodCostPct} green={settings.greenMax} yellow={settings.yellowMax}>
            {deliveryCostNoInvoice > 0 && <div className="nyh-gauge-note" style={{ color: "#8A6410" }}>כולל ₪{nis(deliveryCostNoInvoice)} מתעודות משלוח שעוד אין להן חשבונית</div>}
            {deliveryCovered > 0 && <div className="nyh-gauge-note" style={{ color: T.mute }}>₪{nis(deliveryCovered)} מתעודות כבר מכוסים בחשבוניות ולא נספרים פעמיים</div>}
          </Gauge>
          <Gauge label="לייבור קוסט" value={laborCostPct} green={settings.laborGreenMax} yellow={settings.laborYellowMax} />
          <Gauge label="פריים קוסט, מזון ועבודה יחד" value={primeCostPct} green={55} yellow={65} />
        </div>
      )}

      <div className="nyh-tiles">
        <KpiCard label="מכירות בקופה" value={`₪${nis(totalKupa)}`} accent={T.ink} sub={totalSales > 0 ? `${pct(totalKupa, totalSales)}% מהמכירות` : "אין נתונים"} />
        <KpiCard label="מכירות ב-Wolt" value={`₪${nis(totalWolt)}`} accent={T.blue} sub={totalSales > 0 ? `${pct(totalWolt, totalSales)}% מהמכירות` : "אין נתונים"} />
        <KpiCard label="קניות מספקים" value={`₪${nis(totalCost)}`} accent={fcColor} sub={`${monthlyInvoices.length} חשבוניות${deliveryCostNoInvoice > 0 ? " ועוד תעודות משלוח" : ""}`} />
        <KpiCard label="שכר עובדים" value={`₪${nis(totalLaborCost - franchiseCost)}`} accent={lcColor} sub={`${totalLaborHours.toFixed(1)} שעות, כולל 12.5% מעסיק`} />
        {franchiseCost > 0 && <KpiCard label="שכר זכיין" value={`₪${nis(franchiseCost)}`} accent={T.green} sub={isCurrentMonth ? `יחסי ל-${new Date().getDate()} ימים` : "חודש מלא"} />}
      </div>

      {/* משימות פתוחות */}
      {tasks.filter(t => !t.done).length > 0 && (
        <div style={{ borderRadius: 14, overflow: "hidden", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", border: "2px solid #E3E9E5" }}>
          {/* Header */}
          <div style={{ background: BRAND_DEEP, padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 22 }}>✅</span>
              <span style={{ fontWeight: 800, color: "#fff", fontSize: 16 }}>משימות פתוחות</span>
            </div>
            <span style={{ background: "#175C3F", color: "#fff", borderRadius: 20, padding: "3px 12px", fontWeight: 800, fontSize: 14 }}>
              {tasks.filter(t => !t.done).length}
            </span>
          </div>
          {/* Tasks by owner */}
          <div style={{ background: "#fff", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
            {TASK_OWNERS.map(owner => {
              const ownerTasks = tasks.filter(t => !t.done && t.owner === owner);
              if (ownerTasks.length === 0) return null;
              const color = TASK_OWNER_COLORS[owner];
              return (
                <div key={owner}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{ background: color, color: "#fff", borderRadius: 20, padding: "2px 12px", fontWeight: 800, fontSize: 12 }}>{owner}</span>
                    <span style={{ fontSize: 11, color: "#93A09A" }}>{ownerTasks.length} משימות</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {ownerTasks.map(t => (
                      <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: `${color}0d`, border: `1.5px solid ${color}33` }}>
                        <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                        <span style={{ flex: 1, fontSize: 14, color: "#1F2A26", fontWeight: 600 }}>{t.title}</span>
                        {t.note && <span style={{ fontSize: 12, color: "#5F6B66", background: "#F1F6F3", borderRadius: 6, padding: "2px 8px" }}>{t.note}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}



      {/* Labor cost bar */}
      {totalLaborCost > 0 && (
        <Card title="עלות עבודה לפי עובד">
          {empStats.length > 0 && (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginTop: 14 }}>
              <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>עובד</Th><Th>שעות</Th><Th>תעריף</Th><Th>עלות</Th><Th>% ממכירות</Th></tr></thead>
              <tbody>
                {empStats.map((e) => (
                  <tr key={e.id} style={{ borderBottom: "1px solid #E3E9E5", background: e.isFranchise ? "#E7F4EC" : "transparent" }}>
                    <Td>
                      {e.name}
                      {e.isFranchise && <span style={{ fontSize: 10, color: "#2E9E6B", marginRight: 6, background: "#D9EEE1", borderRadius: 4, padding: "1px 5px" }}>זכיין</span>}
                    </Td>
                    <Td style={{ color: "#5F6B66" }}>{e.isFranchise ? "—" : e.hrs.toFixed(1)}</Td>
                    <Td style={{ color: "#5F6B66" }}>{e.isFranchise ? "חודשי" : `₪${fmt(e.hourlyRate)}/שעה`}</Td>
                    <Td style={{ color: e.isFranchise ? "#2E9E6B" : "#E08A4F" }}>₪{fmt(e.cost)}</Td>
                    <Td>{pct(e.cost, totalSalesNetVAT)}%</Td>
                  </tr>
                ))}
                <tr style={{ borderTop: "2px solid #CCD6D0", fontWeight: 700 }}>
                  <Td style={{ color: "#5F6B66" }}>סה״כ</Td>
                  <Td>{totalLaborHours.toFixed(1)}</Td>
                  <Td></Td>
                  <Td style={{ color: "#E08A4F" }}>₪{fmt(totalLaborCost)}</Td>
                  <Td><StatusBadge value={laborCostPct} settings={lcSettings} /></Td>
                </tr>
              </tbody>
            </table>
          )}
        </Card>
      )}

      {supplierStats.length > 0 && (
        <Card title="פוד קוסט לפי ספק — חודש נוכחי">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>ספק</Th><Th>עלות</Th><Th>% מהמכירות</Th><Th>סטטוס</Th></tr></thead>
            <tbody>
              {supplierStats.map((s) => (
                <tr key={s.id} style={{ borderBottom: "1px solid #E3E9E5" }}>
                  <Td>
                    {s.name}
                    {s.fromDelivery && <span style={{ fontSize: 10, color: "#B8862B", marginRight: 6, background: "#FCF4D9", border: "1px solid #B8862B", borderRadius: 4, padding: "1px 5px" }}>תעודה</span>}
                  </Td>
                  <Td>₪{fmt(s.cost)}</Td><Td>{s.pct}%</Td>
                  <Td><StatusBadge value={s.pct} settings={settings} /></Td>
                </tr>
              ))}
              <tr style={{ borderBottom: "1px solid #E3E9E5", fontWeight: 700 }}>
                <Td style={{ color: "#5F6B66" }}>סה״כ</Td><Td>₪{fmt(totalCost)}</Td><Td>{foodCostPct}%</Td>
                <Td><StatusBadge value={foodCostPct} settings={settings} /></Td>
              </tr>
            </tbody>
          </table>
        </Card>
      )}

      {totalSales === 0 && supplierStats.length === 0 && (
        <div style={{ textAlign: "center", color: "#5F6B66", padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🌭</div>
          <div style={{ fontSize: 16 }}>התחל בהכנסת ספקים, מחירי בסיס, מכירות וחשבוניות</div>
        </div>
      )}

      {/* Cash Deposits summary */}
      {(() => {
        const monthCash = cashDeposits.filter(d => d.date?.startsWith(monthKey));
        const monthSalaries = monthCash.filter(d => d.type === "salary");
        const monthOps = monthCash.filter(d => d.type !== "salary");
        const totalWithdrawn = monthOps.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
        const totalDeposited = monthOps.reduce((a, d) => a + parseFloat(d.bankAmount || 0), 0);
        const totalSalaries = monthSalaries.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
        const gap = totalDeposited - (totalWithdrawn - totalSalaries);
        // צבר כולל — לא רק החודש
        const allOps = cashDeposits.filter(d => d.type !== "salary");
        const allSalaries = cashDeposits.filter(d => d.type === "salary").reduce((a, d) => a + parseFloat(d.amount || 0), 0);
        const allWithdrawn = allOps.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
        const allDeposited = allOps.reduce((a, d) => a + parseFloat(d.bankAmount || 0), 0);
        const cumulativePending = Math.max(0, allWithdrawn - allSalaries - allDeposited);
        if (totalWithdrawn === 0 && totalSalaries === 0 && cumulativePending === 0) return null;
        return (
          <Card title="💵 מזומן — בקרת הפקדות החודש">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
              <div style={{ background: "#F8FAF9", borderRadius: 8, padding: "10px 14px", border: "1px solid #E3E9E5" }}>
                <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>סה"כ הוצא מהקופה</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#2E9E6B" }}>₪{fmt(totalWithdrawn)}</div>
              </div>
              {totalSalaries > 0 && (
                <div style={{ background: "#F5EFF9", borderRadius: 8, padding: "10px 14px", border: "1px solid #9A6FB8" }}>
                  <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>משכורות ששולמו</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#9A6FB8" }}>₪{fmt(totalSalaries)}</div>
                </div>
              )}
              <div style={{ background: "#E7F4EC", borderRadius: 8, padding: "10px 14px", border: "1px solid #2E9E6B" }}>
                <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>הופקד בבנק</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#2E9E6B" }}>₪{fmt(totalDeposited)}</div>
              </div>
              <div style={{ background: cumulativePending > 0 ? "#FCF4D9" : "#E7F4EC", borderRadius: 8, padding: "10px 14px", border: `1px solid ${cumulativePending > 0 ? "#B8862B" : "#2E9E6B"}` }}>
                <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>ממתין להפקדה (צבר)</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: cumulativePending > 0 ? "#B8862B" : "#2E9E6B" }}>₪{fmt(cumulativePending)}</div>
                <div style={{ fontSize: 10, color: "#93A09A", marginTop: 2 }}>כולל חודשים קודמים</div>
              </div>
              <div style={{ background: Math.abs(gap) < 5 ? "#E7F4EC" : gap < 0 ? "#FBECEA" : "#FCF4D9", borderRadius: 8, padding: "10px 14px", border: `1px solid ${Math.abs(gap) < 5 ? "#2E9E6B" : gap < 0 ? "#D9645C" : "#B8862B"}` }}>
                <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>הפרש: הופקד vs. נטו לבנק</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: Math.abs(gap) < 5 ? "#2E9E6B" : gap < 0 ? "#D9645C" : "#B8862B" }}>{gap >= 0 ? "+" : ""}₪{fmt(gap)}</div>
                <div style={{ fontSize: 10, color: "#5F6B66", marginTop: 2 }}>{Math.abs(gap) < 5 ? "✓ תקין" : gap < 0 ? "⚠ חסר בבנק" : "⚠ עודף"}</div>
              </div>
            </div>
          </Card>
        );
      })()}

      {/* AI Agent */}
      <div style={{ border: "1px solid #E3E9E5", borderRadius: 12, overflow: "hidden", background: "#fff" }}>
        <div onClick={() => setShowAI(p => !p)} style={{ padding: "14px 20px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: BRAND_DEEP }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 24 }}>🤖</span>
            <div>
              <div style={{ fontWeight: 800, color: "#ffffff", fontSize: 15 }}>סוכן AI — יועץ עסקי</div>
              <div style={{ fontSize: 11, color: "#D9EEE1" }}>מנתח את הנתונים שלך בזמן אמת | מתמחה במסעדות מזון מהיר</div>
            </div>
          </div>
          <span style={{ color: "#ffffff", fontSize: 18 }}>{showAI ? "▲" : "▼ לחץ לפתיחה"}</span>
        </div>

        {showAI && (
          <div style={{ padding: 16 }}>
            {/* Quick action buttons */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {[
                "נתח את הפוד קוסט שלי החודש",
                "איפה אני מפסיד כסף?",
                "מה ה-Prime Cost שלי ואיך לשפר?",
                "נתח את הספקים היקרים ביותר",
                "מה ימי המכירה החזקים/חלשים?",
                "תן לי 3 המלצות לשיפור הרווחיות",
              ].map(q => (
                <button key={q} onClick={() => { setAiInput(q); }} style={{ background: "#E7F4EC", border: "1px solid #2E9E6B", color: "#1F2A26", borderRadius: 20, padding: "5px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                  {q}
                </button>
              ))}
            </div>

            {/* Messages */}
            {aiMessages.length > 0 && (
              <div style={{ maxHeight: 520, overflowY: "auto", marginBottom: 12, display: "flex", flexDirection: "column", gap: 10 }} id="ai-messages">
                {aiMessages.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                    <div style={{
                      maxWidth: "90%", padding: "10px 14px", borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                      background: m.role === "user" ? "#2E9E6B" : "#F8FAF9",
                      color: m.role === "user" ? "#fff" : "#1F2A26", fontSize: 13, lineHeight: 1.7,
                      border: m.role === "assistant" ? "1px solid #E3E9E5" : "none",
                    }}>
                      {m.role === "assistant" && <div style={{ fontSize: 11, color: "#2E9E6B", marginBottom: 6, fontWeight: 700 }}>🤖 יועץ AI</div>}
                      {m.role === "assistant"
                        ? <div dangerouslySetInnerHTML={{ __html: m.content
                            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                            .replace(/^### (.+)$/gm, '<div style="font-weight:800;font-size:14px;margin:10px 0 4px;color:#1F2A26">$1</div>')
                            .replace(/^## (.+)$/gm, '<div style="font-weight:800;font-size:15px;margin:12px 0 6px;color:#2E9E6B">$1</div>')
                            .replace(/^# (.+)$/gm, '<div style="font-weight:900;font-size:16px;margin:12px 0 6px;color:#2E9E6B">$1</div>')
                            .replace(/^- (.+)$/gm, '<div style="margin:3px 0;padding-right:12px">• $1</div>')
                            .replace(/^✅ (.+)$/gm, '<div style="color:#2E9E6B;margin:3px 0">✅ $1</div>')
                            .replace(/^⚠️ (.+)$/gm, '<div style="color:#A87721;margin:3px 0">⚠️ $1</div>')
                            .replace(/^❌ (.+)$/gm, '<div style="color:#C9524A;margin:3px 0">❌ $1</div>')
                            .replace(/\n/g, '<br/>')
                        }} />
                        : m.content
                      }
                    </div>
                  </div>
                ))}
                {aiLoading && (
                  <div style={{ display: "flex", justifyContent: "flex-start" }}>
                    <div style={{ background: "#F8FAF9", border: "1px solid #E3E9E5", borderRadius: "14px 14px 14px 4px", padding: "10px 16px", color: "#2E9E6B", fontSize: 13 }}>
                      ⏳ מנתח את הנתונים...
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Input */}
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendAIMessage(); } }}
                placeholder="שאל אותי כל שאלה על העסק..."
                style={{ ...inputStyle, flex: 1, fontSize: 13 }}
              />
              <Btn onClick={sendAIMessage} style={{ background: aiLoading ? "#93A09A" : "#2E9E6B", minWidth: 70 }} disabled={aiLoading}>
                {aiLoading ? "⏳" : "שלח ➤"}
              </Btn>
              {aiMessages.length > 0 && <Btn onClick={() => setAiMessages([])} style={{ background: "#F1F6F3", color: "#5F6B66", fontSize: 11 }}>נקה</Btn>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Suppliers({ suppliers, setSuppliers, products, setProducts }) {
  const [newSupName, setNewSupName] = useState("");
  const [selSup, setSelSup] = useState(null);
  const [newProd, setNewProd] = useState({ name: "", unit: "ק\"ג", basePrice: "" });

  const [newSupContact, setNewSupContact] = useState("");
  const [newSupPhone, setNewSupPhone] = useState("");
  const [editSupId, setEditSupId] = useState(null);
  const [editSupVals, setEditSupVals] = useState({ name: "", contact: "", phone: "" });
  const [editProdId, setEditProdId] = useState(null);
  const [editProdVals, setEditProdVals] = useState({ name: "", unit: "ק\"ג", basePrice: "" });

  const addSupplier = () => {
    if (!newSupName.trim()) return;
    setSuppliers((p) => [...p, { id: Date.now().toString(), name: newSupName.trim(), contact: newSupContact.trim(), phone: newSupPhone.trim() }]);
    setNewSupName(""); setNewSupContact(""); setNewSupPhone("");
  };
  const addProduct = () => {
    if (!selSup || !newProd.name.trim() || !newProd.basePrice) return;
    setProducts((prev) => [...prev, { id: Date.now().toString(), supplierId: selSup, name: newProd.name.trim(), unit: newProd.unit, basePrice: parseFloat(newProd.basePrice) }]);
    setNewProd({ name: "", unit: "ק\"ג", basePrice: "" });
  };
  const updateBasePrice = (id, val) => setProducts((p) => p.map((pr) => pr.id === id ? { ...pr, basePrice: parseFloat(val) || 0 } : pr));
  const delSupplier = (id) => { setSuppliers((p) => p.filter((s) => s.id !== id)); setProducts((p) => p.filter((pr) => pr.supplierId !== id)); if (selSup === id) setSelSup(null); };
  const delProduct = (id) => setProducts((p) => p.filter((pr) => pr.id !== id));
  const supProds = selSup ? products.filter((p) => p.supplierId === selSup) : [];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20 }}>
      <Card title="רשימת ספקים">
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
          <input value={newSupName} onChange={(e) => setNewSupName(e.target.value)} placeholder="שם ספק *" onKeyDown={(e) => e.key === "Enter" && addSupplier()} style={inputStyle} />
          <input value={newSupContact} onChange={(e) => setNewSupContact(e.target.value)} placeholder="👤 שם איש קשר (אופציונלי)" style={inputStyle} />
          <input value={newSupPhone} onChange={(e) => setNewSupPhone(e.target.value)} placeholder="📞 טלפון (אופציונלי)" style={inputStyle} />
          <Btn onClick={addSupplier}>+ הוסף ספק</Btn>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {suppliers.length === 0 && <div style={{ color: "#5F6B66", fontSize: 13, padding: 8 }}>אין ספקים עדיין</div>}
          {suppliers.map((s) => (
            <div key={s.id} style={{ borderRadius: 8, overflow: "hidden", border: `1px solid ${selSup === s.id ? "#2E9E6B" : "#E3E9E5"}`, marginBottom: 2 }}>
              <div onClick={() => { setSelSup(s.id); setEditSupId(null); }} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "10px 12px", cursor: "pointer",
                background: selSup === s.id ? "#E7F4EC" : "#ffffff", transition: "all 0.15s"
              }}>
                <div>
                  <div style={{ fontWeight: selSup === s.id ? 700 : 400 }}>{s.name}</div>
                  {s.contact && <div style={{ fontSize: 11, color: "#5F6B66" }}>👤 {s.contact}</div>}
                  {s.phone && <div style={{ fontSize: 11, color: "#5F6B66" }}>📞 <a href={`tel:${s.phone}`} onClick={e=>e.stopPropagation()} style={{ color: "#1F2A26", textDecoration: "none" }}>{s.phone}</a></div>}
                </div>
                <span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>
                  <span style={{ color: "#5F6B66" }}>{products.filter((p) => p.supplierId === s.id).length} פריטים</span>
                  <button onClick={(e) => { e.stopPropagation(); setEditSupId(editSupId === s.id ? null : s.id); setEditSupVals({ name: s.name, contact: s.contact||"", phone: s.phone||"" }); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 13 }}>✏️</button>
                  <button onClick={(e) => { e.stopPropagation(); delSupplier(s.id); }} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 16 }}>×</button>
                </span>
              </div>
              {editSupId === s.id && (
                <div style={{ background: "#ffffff", padding: "10px 12px", borderTop: "1px solid #E3E9E5", display: "flex", flexDirection: "column", gap: 6 }}>
                  <input value={editSupVals.name} onChange={e => setEditSupVals(p=>({...p, name: e.target.value}))} placeholder="שם ספק" style={{ ...inputStyle, fontSize: 12 }} />
                  <input value={editSupVals.contact} onChange={e => setEditSupVals(p=>({...p, contact: e.target.value}))} placeholder="👤 שם איש קשר" style={{ ...inputStyle, fontSize: 12 }} />
                  <input value={editSupVals.phone} onChange={e => setEditSupVals(p=>({...p, phone: e.target.value}))} placeholder="📞 טלפון" style={{ ...inputStyle, fontSize: 12 }} />
                  <Btn onClick={() => { setSuppliers(p => p.map(x => x.id===s.id ? {...x, ...editSupVals} : x)); setEditSupId(null); }} style={{ background: "#2E9E6B", fontSize: 12, padding: "5px 10px" }}>💾 שמור</Btn>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card title={selSup ? `מחירי בסיס — ${suppliers.find((s) => s.id === selSup)?.name}` : "← בחר ספק"}>
        {selSup ? (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              <input value={newProd.name} onChange={(e) => setNewProd((p) => ({ ...p, name: e.target.value }))}
                placeholder="שם פריט" style={{ ...inputStyle, flex: 3 }} />
              <select value={newProd.unit} onChange={(e) => setNewProd((p) => ({ ...p, unit: e.target.value }))}
                style={{ ...inputStyle, flex: 1, minWidth: 90 }}>
                {["ק\"ג", "יחידה", "ליטר", "קרטון", "שק", "קופסה", "100 גרם"].map((u) => <option key={u}>{u}</option>)}
              </select>
              <input value={newProd.basePrice} onChange={(e) => setNewProd((p) => ({ ...p, basePrice: e.target.value }))}
                placeholder="מחיר ₪" type="number" style={{ ...inputStyle, flex: 1, minWidth: 90 }} />
              <Btn onClick={addProduct}>הוסף פריט</Btn>
            </div>
            {supProds.length === 0
              ? <div style={{ color: "#aaa", fontSize: 13 }}>הוסף פריטים לספק זה</div>
              : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>פריט</Th><Th>יחידה</Th><Th>מחיר בסיס (₪)</Th><Th>יח׳ לאריזה</Th><Th></Th></tr></thead>
                  <tbody>
                    {supProds.map((p) => (
                      <tr key={p.id} style={{ borderBottom: "1px solid #E3E9E5", background: editProdId === p.id ? "#F3FAF6" : "transparent" }}>
                        {editProdId === p.id ? (
                          <>
                            <Td><input value={editProdVals.name} onChange={e => setEditProdVals(v => ({ ...v, name: e.target.value }))} style={{ ...inputStyle, width: "100%" }} /></Td>
                            <Td>
                              <select value={editProdVals.unit} onChange={e => setEditProdVals(v => ({ ...v, unit: e.target.value }))} style={inputStyle}>
                                {["ק\"ג", "יחידה", "ליטר", "קרטון", "שק", "קופסה", "100 גרם"].map(u => <option key={u}>{u}</option>)}
                              </select>
                            </Td>
                            <Td><input type="number" value={editProdVals.basePrice} onChange={e => setEditProdVals(v => ({ ...v, basePrice: e.target.value }))} style={{ ...inputStyle, width: 90 }} /></Td>
                            <Td>
                              <input type="number" value={editProdVals.unitsPerPack || ""} onChange={e => setEditProdVals(v => ({ ...v, unitsPerPack: e.target.value }))} placeholder="1" style={{ ...inputStyle, width: 70, color: "#4F7FBF" }} />
                              <div style={{ fontSize: 10, color: "#93A09A", marginTop: 2 }}>יח׳ ב{editProdVals.unit || "אריזה"}</div>
                            </Td>
                            <Td>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button onClick={() => {
                                  setProducts(prev => prev.map(pr => pr.id === p.id ? { ...pr, name: editProdVals.name, unit: editProdVals.unit, basePrice: parseFloat(editProdVals.basePrice) || 0, unitsPerPack: parseFloat(editProdVals.unitsPerPack) || 1 } : pr));
                                  setEditProdId(null);
                                }} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>✓</button>
                                <button onClick={() => setEditProdId(null)} style={{ background: "#E3E9E5", color: "#5F6B66", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontSize: 12 }}>✕</button>
                              </div>
                            </Td>
                          </>
                        ) : (
                          <>
                            <Td>{p.name}</Td>
                            <Td style={{ color: "#5F6B66" }}>{p.unit}</Td>
                            <Td>₪{fmt(p.basePrice)}</Td>
                            <Td style={{ color: "#4F7FBF", fontWeight: 600 }}>{p.unitsPerPack > 1 ? `${p.unitsPerPack} יח׳` : <span style={{ color: "#CCD6D0" }}>—</span>}</Td>
                            <Td>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button onClick={() => { setEditProdId(p.id); setEditProdVals({ name: p.name, unit: p.unit, basePrice: String(p.basePrice), unitsPerPack: String(p.unitsPerPack || "") }); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 13 }}>✏️</button>
                                <button onClick={() => delProduct(p.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button>
                              </div>
                            </Td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
          </>
        ) : <div style={{ color: "#aaa", fontSize: 13, padding: 20, textAlign: "center" }}>בחר ספק מהרשימה לניהול מחירי הבסיס</div>}
      </Card>
    </div>
  );
}

// Compress image before upload — reduces mobile photo size from ~5MB to ~500KB
async function compressImage(file, maxWidthPx = 1600, quality = 0.82) {
  if (file.type === "application/pdf") {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res({ base64: r.result.split(",")[1], mediaType: "application/pdf" });
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxWidthPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      res({ base64, mediaType: "image/jpeg" });
    };
    img.onerror = rej;
    img.src = url;
  });
}


function Invoices({ onScan, invoices, setInvoices, suppliers, products, setSuppliers, setProducts, settings, pending, setPending, pettyCash, setPettyCash, transfers = [], setTransfers }) {
  const nowInv = new Date();
  const currentMonthKey = `${nowInv.getFullYear()}-${String(nowInv.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const monthKey = selectedMonth;
  const [transferForm, setTransferForm] = useState({ date: today(), direction: "out", branch: "יבנה", productId: "", qty: "", pricePerUnit: "", note: "" });
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [pettyForm, setPettyForm] = useState({ date: today(), description: "", amount: "" });
  const [showPetty, setShowPetty] = useState(false);

  const monthTransfers = (transfers || []).filter(t => t.date?.startsWith(monthKey));
  const transfersOut = monthTransfers.filter(t => t.direction === "out");
  const transfersIn = monthTransfers.filter(t => t.direction === "in");
  const transferOutCost = transfersOut.reduce((a, t) => a + parseFloat(t.total || 0), 0);
  const transferInCost = transfersIn.reduce((a, t) => a + parseFloat(t.total || 0), 0);
  const [form, setForm] = useState({ supplierId: "", date: today(), invoiceNum: "", items: [] });
  const [newItem, setNewItem] = useState({ productId: "", price: "", qty: "1" });
  const [showForm, setShowForm] = useState(false);
  const [editInvoice, setEditInvoice] = useState(null);

  const supProducts = products.filter((p) => p.supplierId === form.supplierId);
  const addItem = () => {
    if (!newItem.productId || !newItem.price || !newItem.qty) return;
    setForm((f) => ({ ...f, items: [...f.items, { ...newItem, id: Date.now().toString() }] }));
    setNewItem({ productId: "", price: "", qty: "1" });
  };
  const removeItem = (id) => setForm((f) => ({ ...f, items: f.items.filter((i) => i.id !== id) }));
  const saveInvoice = () => {
    if (!form.supplierId || !form.date || form.items.length === 0) return;
    const total = form.items.reduce((a, i) => a + parseFloat(i.price) * parseFloat(i.qty), 0);
    setInvoices((p) => [...p, { ...form, id: Date.now().toString(), total }]);
    setForm({ supplierId: "", date: today(), invoiceNum: "", items: [] });
    setShowForm(false);
  };

  const formAlerts = form.items.filter((item) => {
    const prod = products.find((p) => p.id === item.productId);
    return prod && prod.basePrice > 0 && ((parseFloat(item.price) - prod.basePrice) / prod.basePrice) * 100 > 5;
  });
  const formTotal = form.items.reduce((a, i) => a + (parseFloat(i.price) || 0) * (parseFloat(i.qty) || 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Month selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "8px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        <span style={{ fontSize: 13, color: "#5F6B66" }}>📅 חודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        {selectedMonth !== currentMonthKey && <button onClick={() => setSelectedMonth(currentMonthKey)} style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>← נוכחי</button>}
        {selectedMonth !== currentMonthKey && <span style={{ fontSize: 11, color: "#B8862B", fontWeight: 600 }}>מציג {selectedMonth}</span>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ color: "#888", fontSize: 13 }}>{invoices.filter(i => i.date?.startsWith(monthKey)).length} חשבוניות | {monthKey}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="nyh-ghost" onClick={onScan}>צלם תעודה</button>
          <Btn onClick={() => setShowForm(!showForm)} style={showForm ? { background: "#666" } : {}}>{showForm ? "✕ סגור" : "+ הכנסה ידנית"}</Btn>
        </div>
      </div>

      {showForm && (
        <Card title="הכנסת חשבונית חדשה" accent="#2E9E6B">
          <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
            <select value={form.supplierId} onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value, items: [] }))}
              style={{ ...inputStyle, flex: 2 }}>
              <option value="">— בחר ספק —</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, flex: 1 }} />
            <input value={form.invoiceNum} onChange={(e) => setForm((f) => ({ ...f, invoiceNum: e.target.value }))} placeholder="מס׳ חשבונית" style={{ ...inputStyle, flex: 1 }} />
          </div>

          {form.supplierId && (
            <>
              <div style={{ background: "#F1F6F3", borderRadius: 8, padding: "12px 14px", marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 8, fontWeight: 600 }}>הוספת פריט:</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <select value={newItem.productId} onChange={(e) => {
                    const prod = products.find((p) => p.id === e.target.value);
                    setNewItem((p) => ({ ...p, productId: e.target.value, price: prod ? String(prod.basePrice) : "" }));
                  }} style={{ ...inputStyle, flex: 3 }}>
                    <option value="">— בחר פריט —</option>
                    {supProducts.map((p) => <option key={p.id} value={p.id}>{p.name} | בסיס: ₪{fmt(p.basePrice)}/{p.unit}</option>)}
                  </select>
                  <input value={newItem.qty} onChange={(e) => setNewItem((p) => ({ ...p, qty: e.target.value }))} placeholder="כמות" type="number" style={{ ...inputStyle, flex: 1, minWidth: 70 }} />
                  <input value={newItem.price} onChange={(e) => setNewItem((p) => ({ ...p, price: e.target.value }))} placeholder="מחיר ₪" type="number" style={{ ...inputStyle, flex: 1, minWidth: 90 }} />
                  <Btn onClick={addItem}>הוסף</Btn>
                </div>
              </div>

              {formAlerts.length > 0 && (
                <div style={{ background: "#FBECEA", border: "1px solid #D9645C", borderRadius: 8, padding: "10px 14px", marginBottom: 12, color: "#D9645C", fontSize: 13 }}>
                  ⚠️ <strong>שים לב!</strong> {formAlerts.length} פריט/ים חרגו ביותר מ-5% ממחיר הבסיס. בדוק לפני שמירה!
                </div>
              )}

              {form.items.length > 0 && (
                <>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 14 }}>
                    <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>פריט</Th><Th>כמות</Th><Th>מחיר בסיס</Th><Th>מחיר בחשבונית</Th><Th>סה״כ שורה</Th><Th>סטטוס</Th><Th></Th></tr></thead>
                    <tbody>
                      {form.items.map((item) => {
                        const prod = products.find((p) => p.id === item.productId);
                        const base = parseFloat(prod?.basePrice || 0);
                        const price = parseFloat(item.price);
                        const qty = parseFloat(item.qty);
                        const diff = base > 0 ? ((price - base) / base) * 100 : 0;
                        const alert = diff > 5;
                        return (
                          <tr key={item.id} style={{ borderBottom: "1px solid #E3E9E5", background: alert ? "#FBECEA" : "transparent" }}>
                            <Td>{prod?.name}</Td>
                            <Td>{qty} {prod?.unit}</Td>
                            <Td style={{ color: "#5F6B66" }}>₪{fmt(base)}</Td>
                            <Td style={{ color: alert ? "#D9645C" : "#E3E9E5", fontWeight: alert ? 700 : 400 }}>₪{fmt(price)}</Td>
                            <Td style={{ color: "#1F2A26" }}>₪{fmt(price * qty)}</Td>
                            <Td>{alert ? <span style={{ color: "#D9645C", fontWeight: 700, fontSize: 12 }}>+{diff.toFixed(1)}% ⚠️</span> : <span style={{ color: "#2E9E6B", fontSize: 12 }}>✓ תקין</span>}</Td>
                            <Td><button onClick={() => removeItem(item.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 16 }}>×</button></Td>
                          </tr>
                        );
                      })}
                      <tr style={{ borderTop: "2px solid #CCD6D0" }}>
                        <Td colSpan={4} style={{ color: "#5F6B66", fontWeight: 700 }}>סה״כ חשבונית:</Td>
                        <Td style={{ color: "#1F2A26", fontWeight: 700, fontSize: 15 }}>₪{fmt(formTotal)}</Td>
                        <Td colSpan={2}></Td>
                      </tr>
                    </tbody>
                  </table>
                  <Btn onClick={saveInvoice} style={{ background: "#2E9E6B" }}>💾 שמור חשבונית</Btn>
                </>
              )}
            </>
          )}
        </Card>
      )}

      {/* העברות בין סניפים */}
      <Card title="🔄 העברות בין סניפים">
        <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 10 }}>
          העברת מוצרים לסניף אחר — יוצאת מפחיתה מהפוד קוסט, נכנסת מוסיפה.
        </div>

        {/* Summary */}
        {monthTransfers.length > 0 && (
          <div style={{ display: "flex", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
            {transfersOut.length > 0 && <div style={{ background: "#FBECEA", border: "1px solid #F3CFCB", borderRadius: 8, padding: "8px 14px" }}>
              <div style={{ fontSize: 11, color: "#5F6B66" }}>יצא מהסניף החודש</div>
              <div style={{ fontWeight: 800, color: "#2E9E6B" }}>-₪{fmt(transferOutCost)}</div>
              <div style={{ fontSize: 10, color: "#93A09A" }}>{transfersOut.length} העברות</div>
            </div>}
            {transfersIn.length > 0 && <div style={{ background: "#E7F4EC", border: "1px solid #CFE6D8", borderRadius: 8, padding: "8px 14px" }}>
              <div style={{ fontSize: 11, color: "#5F6B66" }}>נכנס לסניף החודש</div>
              <div style={{ fontWeight: 800, color: "#2E9E6B" }}>+₪{fmt(transferInCost)}</div>
              <div style={{ fontSize: 10, color: "#93A09A" }}>{transfersIn.length} העברות</div>
            </div>}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showTransferForm ? 12 : 0 }}>
          <div />
          <Btn onClick={() => setShowTransferForm(!showTransferForm)} style={{ background: showTransferForm ? "#93A09A" : "#4F7FBF" }}>
            {showTransferForm ? "✕ סגור" : "+ רשום העברה"}
          </Btn>
        </div>

        {showTransferForm && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", background: "#F8FAF9", borderRadius: 8, padding: 12, marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>תאריך</div>
              <input type="date" value={transferForm.date} onChange={e => setTransferForm(f => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, minWidth: 140 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>כיוון</div>
              <select value={transferForm.direction} onChange={e => setTransferForm(f => ({ ...f, direction: e.target.value }))} style={inputStyle}>
                <option value="out">📤 יצא מהסניף</option>
                <option value="in">📥 נכנס לסניף</option>
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>סניף שני</div>
              <select value={transferForm.branch} onChange={e => setTransferForm(f => ({ ...f, branch: e.target.value }))} style={inputStyle}>
                <option value="יבנה">יבנה</option>
                <option value="אשדוד">אשדוד</option>
              </select>
            </div>
            <div style={{ flex: 2, minWidth: 140 }}>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>מוצר</div>
              <select value={transferForm.productId} onChange={e => {
                const prod = products.find(p => p.id === e.target.value);
                setTransferForm(f => ({ ...f, productId: e.target.value, pricePerUnit: prod ? String(prod.basePrice) : "" }));
              }} style={inputStyle}>
                <option value="">— בחר מוצר —</option>
                {suppliers.map(s => (
                  <optgroup key={s.id} label={s.name}>
                    {products.filter(p => p.supplierId === s.id).map(p => (
                      <option key={p.id} value={p.id}>{p.name} | ₪{fmt(p.basePrice)}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>כמות</div>
              <input type="number" value={transferForm.qty} onChange={e => setTransferForm(f => ({ ...f, qty: e.target.value }))} placeholder="0" style={{ ...inputStyle, width: 80 }} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>מחיר ליחידה</div>
              <input type="number" value={transferForm.pricePerUnit} onChange={e => setTransferForm(f => ({ ...f, pricePerUnit: e.target.value }))} placeholder="0" style={{ ...inputStyle, width: 90 }} />
            </div>
            <div style={{ flex: 2 }}>
              <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>הערה</div>
              <input value={transferForm.note} onChange={e => setTransferForm(f => ({ ...f, note: e.target.value }))} placeholder="סיבה..." style={inputStyle} />
            </div>
            <Btn onClick={() => {
              if (!transferForm.productId || !transferForm.qty) return alert("בחר מוצר וכמות");
              const prod = products.find(p => p.id === transferForm.productId);
              const total = parseFloat(transferForm.qty) * parseFloat(transferForm.pricePerUnit || 0);
              setTransfers(p => [...p, {
                id: Date.now().toString(),
                date: transferForm.date,
                direction: transferForm.direction,
                branch: transferForm.branch,
                productId: transferForm.productId,
                productName: prod?.name || "",
                qty: parseFloat(transferForm.qty),
                pricePerUnit: parseFloat(transferForm.pricePerUnit || 0),
                total,
                note: transferForm.note,
              }]);
              setTransferForm(f => ({ ...f, qty: "", note: "", pricePerUnit: prod ? String(prod.basePrice) : "" }));
            }} style={{ background: "#4F7FBF" }}>💾 שמור</Btn>
          </div>
        )}

        {/* History */}
        {monthTransfers.length > 0 && (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #E3E9E5" }}><Th>תאריך</Th><Th>כיוון</Th><Th>סניף</Th><Th>מוצר</Th><Th>כמות</Th><Th>סה״כ</Th><Th>הערה</Th><Th></Th></tr></thead>
            <tbody>
              {[...monthTransfers].reverse().map(t => (
                <tr key={t.id} style={{ borderBottom: "1px solid #F1F6F3" }}>
                  <Td style={{ color: "#5F6B66" }}>{t.date}</Td>
                  <Td><span style={{ fontSize: 11, fontWeight: 700, color: t.direction === "out" ? "#2E9E6B" : "#2E9E6B", background: t.direction === "out" ? "#FBECEA" : "#E7F4EC", borderRadius: 6, padding: "2px 8px" }}>{t.direction === "out" ? "📤 יצא" : "📥 נכנס"}</span></Td>
                  <Td style={{ color: "#5F6B66" }}>{t.branch}</Td>
                  <Td style={{ fontWeight: 600 }}>{t.productName}</Td>
                  <Td>{t.qty}</Td>
                  <Td style={{ fontWeight: 700, color: t.direction === "out" ? "#2E9E6B" : "#2E9E6B" }}>{t.direction === "out" ? "-" : "+"}₪{fmt(t.total)}</Td>
                  <Td style={{ color: "#93A09A", fontSize: 11 }}>{t.note}</Td>
                  <Td><button onClick={() => setTransfers(p => p.filter(x => x.id !== t.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 14 }}>×</button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {monthTransfers.length === 0 && <div style={{ color: "#CCD6D0", fontSize: 12 }}>אין העברות בין סניפים החודש</div>}
      </Card>

      {/* קופה קטנה */}
      <Card title="🛒 קופה קטנה — רכישות יומיות">
        <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 10 }}>בצל, פטרוזיליה וכו׳ — הזן סכום כולל מע"מ, המערכת מחשבת אוטומטית את הנטו (÷1.18)</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 3 }}>תאריך</div>
            <input type="date" value={pettyForm.date} onChange={e => setPettyForm(f => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, minWidth: 150 }} />
          </div>
          <div style={{ flex: 2 }}>
            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 3 }}>תיאור (אופציונלי)</div>
            <input value={pettyForm.description} onChange={e => setPettyForm(f => ({ ...f, description: e.target.value }))} placeholder="בצל, עגבניות..." style={inputStyle} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 3 }}>סכום כולל מע"מ (₪)</div>
            <input type="number" value={pettyForm.amount} onChange={e => setPettyForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" style={{ ...inputStyle, minWidth: 110 }} />
          </div>
          <Btn onClick={() => {
            if (!pettyForm.amount) return;
            const net = parseFloat(pettyForm.amount) / 1.18;
            setPettyCash(p => [...p, { id: Date.now().toString(), date: pettyForm.date, description: pettyForm.description, amountGross: parseFloat(pettyForm.amount), amountNet: Math.round(net * 100) / 100 }]);
            setPettyForm({ date: today(), description: "", amount: "" });
          }} style={{ background: "#B8862B" }}>+ הוסף</Btn>
        </div>

        {/* רשימת קופה קטנה לחודש */}
        {(pettyCash || []).filter(p => p.date?.startsWith(monthKey)).length > 0 && (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #E3E9E5" }}><Th>תאריך</Th><Th>תיאור</Th><Th>כולל מע"מ</Th><Th>נטו (÷1.18)</Th><Th></Th></tr></thead>
            <tbody>
              {[...(pettyCash || [])].filter(p => p.date?.startsWith(monthKey)).reverse().map(p => (
                <tr key={p.id} style={{ borderBottom: "1px solid #F1F6F3" }}>
                  <Td style={{ color: "#5F6B66" }}>{p.date}</Td>
                  <Td>{p.description || "—"}</Td>
                  <Td style={{ color: "#B8862B", fontWeight: 600 }}>₪{fmt(p.amountGross)}</Td>
                  <Td style={{ color: "#1F2A26", fontWeight: 700 }}>₪{fmt(p.amountNet)}</Td>
                  <Td><button onClick={() => setPettyCash(prev => prev.filter(x => x.id !== p.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button></Td>
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid #E3E9E5", fontWeight: 700 }}>
                <Td colSpan={2} style={{ color: "#5F6B66" }}>סה״כ חודש</Td>
                <Td style={{ color: "#B8862B" }}>₪{fmt((pettyCash || []).filter(p => p.date?.startsWith(monthKey)).reduce((a, p) => a + p.amountGross, 0))}</Td>
                <Td style={{ color: "#2E9E6B" }}>₪{fmt((pettyCash || []).filter(p => p.date?.startsWith(monthKey)).reduce((a, p) => a + p.amountNet, 0))}</Td>
                <Td></Td>
              </tr>
            </tbody>
          </table>
        )}
        {(pettyCash || []).filter(p => p.date?.startsWith(monthKey)).length === 0 && (
          <div style={{ color: "#CCD6D0", fontSize: 12 }}>אין רכישות קופה קטנה לחודש זה</div>
        )}
      </Card>

      <Card title="חשבוניות קיימות">
        {invoices.length === 0 && <div style={{ color: "#aaa", fontSize: 13 }}>אין חשבוניות עדיין</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...invoices].filter(inv => inv.date?.startsWith(monthKey)).reverse().map((inv) => {
            const sup = suppliers.find((s) => s.id === inv.supplierId);
            const itemAlerts = (inv.items || []).filter((item) => {
              const prod = products.find((p) => p.id === item.productId);
              return prod && prod.basePrice > 0 && ((parseFloat(item.price) - prod.basePrice) / prod.basePrice) * 100 > 5;
            });
            const isEditing = editInvoice?.id === inv.id;
            return (
              <div key={inv.id} style={{ background: "#ffffff", border: `1px solid ${isEditing ? "#2E9E6B" : "#E3E9E5"}`, borderRadius: 8, overflow: "hidden" }}>
                {/* Row */}
                <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
                  onClick={() => setEditInvoice(isEditing ? null : { ...inv, items: inv.items.map(i => ({ ...i })) })}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{sup?.name || "ספק לא ידוע"}</div>
                    <div style={{ fontSize: 12, color: "#5F6B66" }}>{inv.date} | חשבונית {inv.invoiceNum || "—"} | {(inv.items || []).length} פריטים</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {itemAlerts.length > 0 && <span style={{ background: "#FBECEA", color: "#D9645C", border: "1px solid #D9645C", borderRadius: 5, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>⚠️ {itemAlerts.length} חריגות</span>}
                    <span style={{ color: "#1F2A26", fontWeight: 800, fontSize: 15 }}>₪{fmt(inv.total)}</span>
                    <span style={{ color: "#5F6B66", fontSize: 12 }}>{isEditing ? "▲ סגור" : "✏️ ערוך"}</span>
                    <button onClick={(e) => { e.stopPropagation(); if (window.confirm("למחוק חשבונית זו?")) setInvoices((p) => p.filter((i) => i.id !== inv.id)); }}
                      style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 18 }}>×</button>
                  </div>
                </div>

                {/* Edit panel */}
                {isEditing && (
                  <div style={{ borderTop: "1px solid #E3E9E5", padding: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 14 }}>
                      <div>
                        <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>ספק</div>
                        <select value={editInvoice.supplierId} onChange={e => setEditInvoice(p => ({ ...p, supplierId: e.target.value }))} style={{ ...inputStyle, width: "100%" }}>
                          {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>תאריך</div>
                        <input type="date" value={editInvoice.date} onChange={e => setEditInvoice(p => ({ ...p, date: e.target.value }))} style={{ ...inputStyle, width: "100%" }} />
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>מס׳ חשבונית</div>
                        <input value={editInvoice.invoiceNum || ""} onChange={e => setEditInvoice(p => ({ ...p, invoiceNum: e.target.value }))} style={{ ...inputStyle, width: "100%" }} />
                      </div>
                    </div>

                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 12 }}>
                      <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>פריט</Th><Th>כמות</Th><Th>מחיר ליחידה</Th><Th>סה״כ</Th><Th></Th></tr></thead>
                      <tbody>
                        {editInvoice.items.map((item, idx) => {
                          const prod = products.find(p => p.id === item.productId);
                          return (
                            <tr key={item.id} style={{ borderBottom: "1px solid #E3E9E5" }}>
                              <Td style={{ color: "#1F2A26" }}>{prod?.name || "—"}</Td>
                              <Td><input type="number" value={item.qty} onChange={e => setEditInvoice(p => ({ ...p, items: p.items.map((it, i) => i === idx ? { ...it, qty: e.target.value } : it) }))} style={{ ...inputStyle, width: 70, textAlign: "center" }} /></Td>
                              <Td><input type="number" value={item.price} onChange={e => setEditInvoice(p => ({ ...p, items: p.items.map((it, i) => i === idx ? { ...it, price: e.target.value } : it) }))} style={{ ...inputStyle, width: 90, textAlign: "center", color: "#1F2A26" }} /></Td>
                              <Td style={{ color: "#1F2A26" }}>₪{fmt(parseFloat(item.price || 0) * parseFloat(item.qty || 0))}</Td>
                              <Td><button onClick={() => setEditInvoice(p => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 16 }}>×</button></Td>
                            </tr>
                          );
                        })}
                        <tr style={{ borderTop: "2px solid #CCD6D0", fontWeight: 700 }}>
                          <Td colSpan={3} style={{ color: "#5F6B66" }}>סה״כ</Td>
                          <Td style={{ color: "#2E9E6B" }}>₪{fmt(editInvoice.items.reduce((a, i) => a + parseFloat(i.price || 0) * parseFloat(i.qty || 0), 0))}</Td>
                          <Td></Td>
                        </tr>
                      </tbody>
                    </table>

                    <div style={{ display: "flex", gap: 10 }}>
                      <Btn onClick={() => {
                        const total = editInvoice.items.reduce((a, i) => a + parseFloat(i.price || 0) * parseFloat(i.qty || 0), 0);
                        setInvoices(p => p.map(i => i.id === editInvoice.id ? { ...editInvoice, total } : i));
                        setEditInvoice(null);
                      }} style={{ background: "#2E9E6B" }}>💾 שמור שינויים</Btn>
                      <Btn onClick={() => setEditInvoice(null)} style={{ background: "#93A09A" }}>✕ ביטול</Btn>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function Sales({ sales, setSales }) {
  const [form, setForm] = useState({ date: today(), kupa: "", wolt: "" });
  const [editId, setEditId] = useState(null);
  const [editVals, setEditVals] = useState({ kupa: "", wolt: "" });
  const [importing, setImporting] = useState(false);

  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState("");

  useEffect(() => {
    if (typeof window.XLSX === "undefined") {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      document.head.appendChild(s);
    }
  }, []);

  const addSale = () => {
    if (!form.date) return;
    if (!form.kupa && !form.wolt) return;
    const existing = sales.findIndex((s) => s.date === form.date);
    if (existing >= 0) {
      setSales((p) => p.map((s, i) => i === existing ? { ...s, kupa: form.kupa || "0", wolt: form.wolt || "0" } : s));
    } else {
      setSales((p) => [...p, { ...form, id: Date.now().toString(), kupa: form.kupa || "0", wolt: form.wolt || "0" }]);
    }
    setForm({ date: today(), kupa: "", wolt: "" });
  };

  const startEdit = (s) => {
    setEditId(s.id);
    setEditVals({ kupa: s.kupa || "0", wolt: s.wolt || "0" });
  };

  const saveEdit = (id) => {
    setSales((p) => p.map((s) => s.id === id ? { ...s, kupa: editVals.kupa || "0", wolt: editVals.wolt || "0" } : s));
    setEditId(null);
  };

  const parseXlsxSales = async (file) => {
    setImporting(true);
    setImportError("");
    setImportPreview(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      if (typeof window.XLSX === "undefined") throw new Error("ספריית XLSX לא נטענה — נסה לרענן");
      const wb = window.XLSX.read(uint8, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1 });
      let headerRow = -1;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].some(c => String(c||"").includes("תאריך"))) { headerRow = i; break; }
      }
      if (headerRow === -1) throw new Error("לא נמצאה שורת כותרות בקובץ");
      const headers = rows[headerRow];
      const dateCol = headers.findIndex(h => String(h||"").includes("תאריך"));
      const typeCol = headers.findIndex(h => String(h||"").includes("סוג"));
      const amountCol = headers.findIndex(h => String(h||"").includes("סה") || String(h||"").includes("סכום"));
      const customerCol = headers.findIndex(h => String(h||"").includes("לקוח"));
      const byDate = {};
      for (let i = headerRow + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row[dateCol]) continue;
        const parts = String(row[dateCol] || "").split("/");
        if (parts.length !== 3) continue;
        const isoDate = `${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}`;
        const type = String(row[typeCol] || "");
        const amount = parseFloat(row[amountCol] || 0);
        const customer = String(row[customerCol] || "");
        if (!byDate[isoDate]) byDate[isoDate] = { kupa: 0, taprit: 0, mishlocha: 0, other: 0 };
        if (type === "חיוב") {
          byDate[isoDate].kupa += amount;
        } else if (type === "תעודת משלוח") {
          // All delivery notes go to kupa total, but track by company
          if (customer.includes("Menu") || customer.includes("Ashdod")) byDate[isoDate].taprit += amount;
          else if (customer.includes("משלוחה") || customer.includes("111")) byDate[isoDate].mishlocha += amount;
          else byDate[isoDate].other += amount;
        }
      }
      const preview = Object.entries(byDate)
        .filter(([, v]) => v.kupa > 0 || v.taprit > 0 || v.mishlocha > 0 || v.other > 0)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, v]) => {
          const deliveries = v.taprit + v.mishlocha + v.other;
          const totalKupa = v.kupa + deliveries;
          return { date, kupa: String(Math.round(totalKupa*100)/100), wolt: "0",
            taprit: String(Math.round(v.taprit*100)/100),
            mishlocha: String(Math.round(v.mishlocha*100)/100),
            otherDelivery: String(Math.round(v.other*100)/100) };
        });
      if (preview.length === 0) throw new Error("לא נמצאו נתוני מכירות בקובץ");
      setImportPreview({ type: "caspit", rows: preview });
    } catch(e) { setImportError("שגיאה: " + e.message); }
    setImporting(false);
  };

  const parseCsvWolt = async (file) => {
    setImporting(true);
    setImportError("");
    setImportPreview(null);
    try {
      const text = await file.text();
      // Parse CSV properly handling quoted fields
      const parseCSVLine = (line) => {
        const result = [];
        let cur = "", inQ = false;
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '"') { inQ = !inQ; }
          else if (line[i] === ',' && !inQ) { result.push(cur.trim()); cur = ""; }
          else { cur += line[i]; }
        }
        result.push(cur.trim());
        return result;
      };
      const lines = text.split("\n").filter(l => l.trim());
      const headers = parseCSVLine(lines[0]);
      const dateIdx = headers.findIndex(h => h.includes("שעת") || h.includes("תאריך"));
      const statusIdx = headers.findIndex(h => h.includes("מצב"));
      const priceIdx = headers.findIndex(h => h.includes("מחיר"));
      const byDate = {};
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        if (!cols[dateIdx]) continue;
        const status = (cols[statusIdx] || "").trim();
        if (status !== "delivered") continue;
        const rawDate = cols[dateIdx];
        const match = rawDate.match(/(\d+)\.(\d+)\.(\d+)/);
        if (!match) continue;
        const isoDate = `${match[3]}-${match[2].padStart(2,"0")}-${match[1].padStart(2,"0")}`;
        const amount = parseFloat(cols[priceIdx] || 0);
        if (!isNaN(amount)) byDate[isoDate] = (byDate[isoDate] || 0) + amount;
      }
      const preview = Object.entries(byDate)
        .filter(([, v]) => v > 0)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, v]) => ({ date, kupa: "0", wolt: String(Math.round(v*100)/100) }));
      if (preview.length === 0) throw new Error("לא נמצאו הזמנות וולט בקובץ");
      setImportPreview({ type: "wolt", rows: preview });
    } catch(e) { setImportError("שגיאה: " + e.message); }
    setImporting(false);
  };

  const confirmImport = () => {
    if (!importPreview) return;
    const rows = importPreview.rows;
    setSales(prev => {
      let updated = [...prev];
      for (const row of rows) {
        const idx = updated.findIndex(s => s.date === row.date);
        if (importPreview.type === "caspit") {
          const entry = { kupa: row.kupa, taprit: row.taprit||"0", mishlocha: row.mishlocha||"0", otherDelivery: row.otherDelivery||"0" };
          if (idx >= 0) updated[idx] = { ...updated[idx], ...entry };
          else updated.push({ id: Date.now().toString() + Math.random(), date: row.date, wolt: "0", ...entry });
        } else {
          if (idx >= 0) updated[idx] = { ...updated[idx], wolt: row.wolt };
          else updated.push({ id: Date.now().toString() + Math.random(), date: row.date, kupa: "0", wolt: row.wolt });
        }
      }
      return updated;
    });
    const count = rows.length;
    setImportPreview(null);
    alert(`✅ יובאו ${count} ימי מכירה בהצלחה!`);
  };

  const nowD = new Date();
  const currentMonth = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const monthKey = selectedMonth;
  const monthSales = sales.filter((s) => s.date?.startsWith(monthKey));
  const totalKupa = monthSales.reduce((a, s) => a + (parseFloat(s.kupa) || 0), 0);
  const totalWolt = monthSales.reduce((a, s) => a + (parseFloat(s.wolt) || 0), 0);
  const totalTaprit = monthSales.reduce((a, s) => a + (parseFloat(s.taprit) || 0), 0);
  const totalMishlocha = monthSales.reduce((a, s) => a + (parseFloat(s.mishlocha) || 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Month selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "8px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        <span style={{ fontSize: 13, color: "#5F6B66" }}>📅 חודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        {selectedMonth !== currentMonth && <button onClick={() => setSelectedMonth(currentMonth)} style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>← נוכחי</button>}
        {selectedMonth !== currentMonth && <span style={{ fontSize: 11, color: "#B8862B", fontWeight: 600 }}>מציג {selectedMonth}</span>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16 }}>
        <KpiCard label="🖥️ קופה (Caspit) — חודש נוכחי" value={`₪${fmt(totalKupa)}`}
          sub={<span>מזה: תפריט <strong style={{color:"#46524D"}}>₪{fmt(totalTaprit)}</strong> | משלוחה <strong style={{color:"#D9645C"}}>₪{fmt(totalMishlocha)}</strong></span>}
          accent="#4F7FBF" raw />
        <KpiCard label="📱 Wolt — חודש נוכחי" value={`₪${fmt(totalWolt)}`} sub="הזמנות אונליין" accent="#5F6B66" />
      </div>
      <div style={{ background: "linear-gradient(135deg, #E7F4EC, #F3FAF6)", border: "1px solid #2E9E6B", borderRadius: 10, padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <span style={{ color: "#5F6B66", fontSize: 13 }}>סה״כ מכירות החודש ({monthSales.length} ימים)</span>
        <span style={{ color: "#2E9E6B", fontWeight: 900, fontSize: 22 }}>₪{fmt(totalKupa + totalWolt)}</span>
      </div>

      {/* Import buttons */}
      <Card title="📥 ייבוא נתוני מכירות">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
          <div>
            <label style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontWeight: 700, fontSize: 13, opacity: importing ? 0.6 : 1, display: "inline-block" }}>
              {importing ? "⏳ מעבד..." : "🖥️ ייבוא מ-Caspit (Excel)"}
              <input type="file" accept=".xlsx,.xls" style={{ display: "none" }}
                onChange={e => e.target.files[0] && parseXlsxSales(e.target.files[0])} disabled={importing} />
            </label>
            <div style={{ fontSize: 11, color: "#5F6B66", marginTop: 4 }}>דוח מכירות תקופתי — קופה + תעודות משלוח</div>
          </div>
          <div>
            <label style={{ background: "#9A6FB8", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontWeight: 700, fontSize: 13, opacity: importing ? 0.6 : 1, display: "inline-block" }}>
              {importing ? "⏳ מעבד..." : "📱 ייבוא מ-Wolt (CSV)"}
              <input type="file" accept=".csv" style={{ display: "none" }}
                onChange={e => e.target.files[0] && parseCsvWolt(e.target.files[0])} disabled={importing} />
            </label>
            <div style={{ fontSize: 11, color: "#5F6B66", marginTop: 4 }}>קובץ purchases מ-Wolt — הזמנות delivered בלבד</div>
          </div>
        </div>
        {importError && <div style={{ color: "#D9645C", fontSize: 13, background: "#FBECEA", borderRadius: 8, padding: "8px 12px" }}>❌ {importError}</div>}
        {importPreview && (
          <div style={{ marginTop: 14 }}>
            {importPreview.type === "caspit" ? (
              <>
                <div style={{ fontSize: 13, color: "#5F6B66", marginBottom: 8 }}>
                  📊 Caspit — <strong style={{ color: "#1F2A26" }}>{importPreview.rows.length} ימים</strong> |
                  סה״כ קופה: <strong style={{ color: "#2E9E6B" }}>₪{fmt(importPreview.rows.reduce((a,r) => a+parseFloat(r.kupa||0),0))}</strong> |
                  תפריט: <strong style={{ color: "#1F2A26" }}>₪{fmt(importPreview.rows.reduce((a,r) => a+parseFloat(r.taprit||0),0))}</strong> |
                  משלוחה: <strong style={{ color: "#D9645C" }}>₪{fmt(importPreview.rows.reduce((a,r) => a+parseFloat(r.mishlocha||0),0))}</strong>
                </div>
                <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 12, border: "1px solid #E3E9E5", borderRadius: 8 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead><tr style={{ background: "#F1F6F3" }}><Th>תאריך</Th><Th>סה״כ קופה</Th><Th>מזה: תפריט</Th><Th>מזה: משלוחה</Th></tr></thead>
                    <tbody>
                      {importPreview.rows.map(r => (
                        <tr key={r.date} style={{ borderBottom: "1px solid #E3E9E5" }}>
                          <Td style={{ color: "#5F6B66" }}>{r.date}</Td>
                          <Td style={{ color: "#2E9E6B", fontWeight: 700 }}>₪{fmt(r.kupa)}</Td>
                          <Td style={{ color: "#1F2A26" }}>{parseFloat(r.taprit||0)>0 ? `₪${fmt(r.taprit)}` : "—"}</Td>
                          <Td style={{ color: "#D9645C" }}>{parseFloat(r.mishlocha||0)>0 ? `₪${fmt(r.mishlocha)}` : "—"}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 13, color: "#5F6B66", marginBottom: 8 }}>
                  📱 Wolt — <strong style={{ color: "#1F2A26" }}>{importPreview.rows.length} ימים</strong> |
                  סה״כ: <strong style={{ color: "#1F2A26" }}>₪{fmt(importPreview.rows.reduce((a,r) => a+parseFloat(r.wolt||0),0))}</strong>
                </div>
                <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 12, border: "1px solid #E3E9E5", borderRadius: 8 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead><tr style={{ background: "#F1F6F3" }}><Th>תאריך</Th><Th>וולט ₪</Th></tr></thead>
                    <tbody>
                      {importPreview.rows.map(r => (
                        <tr key={r.date} style={{ borderBottom: "1px solid #E3E9E5" }}>
                          <Td style={{ color: "#5F6B66" }}>{r.date}</Td>
                          <Td style={{ color: "#1F2A26", fontWeight: 700 }}>₪{fmt(r.wolt)}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={confirmImport} style={{ background: "#2E9E6B" }}>✅ אשר וייבא</Btn>
              <Btn onClick={() => setImportPreview(null)} style={{ background: "#93A09A" }}>✕ ביטול</Btn>
            </div>
          </div>
        )}
      </Card>

      <Card title="הכנסת מכירות יומיות">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div>
            <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>תאריך</label>
            <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, minWidth: 160 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>🖥️ קופה (₪)</label>
            <input value={form.kupa} onChange={(e) => setForm((f) => ({ ...f, kupa: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && addSale()} placeholder="0" type="number" style={{ ...inputStyle, minWidth: 120 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>📱 וולט (₪)</label>
            <input value={form.wolt} onChange={(e) => setForm((f) => ({ ...f, wolt: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && addSale()} placeholder="0" type="number" style={{ ...inputStyle, minWidth: 120 }} />
          </div>
          <Btn onClick={addSale}>💾 שמור</Btn>
        </div>
      </Card>

      <Card title="מכירות חודש נוכחי">
        {monthSales.length === 0 && <div style={{ color: "#5F6B66", fontSize: 13 }}>אין נתוני מכירות לחודש זה</div>}
        {monthSales.length > 0 && (() => {
          const sorted = [...monthSales].sort((a, b) => b.date?.localeCompare(a.date));
          const totals = sorted.map(s => (parseFloat(s.kupa) || 0) + (parseFloat(s.wolt) || 0));
          const maxTotal = Math.max(...totals);
          const minTotal = Math.min(...totals.filter(t => t > 0));
          const avgTotal = totals.reduce((a,b) => a+b, 0) / totals.length;
          const DAY_NAMES = ["א׳","ב׳","ג׳","ד׳","ה׳","ו׳","ש׳"];
          const DAY_COLORS = { "א׳":"#4F7FBF","ב׳":"#9A6FB8","ג׳":"#C9524A","ד׳":"#A87721","ה׳":"#2E9E6B","ו׳":"#93A09A","ש׳":"#93A09A" };
          return (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}>
                <Th>יום</Th><Th>תאריך</Th><Th>קופה</Th><Th>וולט</Th><Th>סה״כ יומי</Th><Th>מגמה</Th><Th></Th>
              </tr></thead>
              <tbody>
                {sorted.map((s) => {
                  const dayName = DAY_NAMES[new Date(s.date).getDay()];
                  const dayColor = DAY_COLORS[dayName];
                  const total = (parseFloat(s.kupa) || 0) + (parseFloat(s.wolt) || 0);
                  const isStrong = total >= maxTotal * 0.85;
                  const isWeak = total > 0 && total <= minTotal * 1.15;
                  const barPct = maxTotal > 0 ? (total / maxTotal * 100) : 0;
                  const barColor = isStrong ? "#2E9E6B" : isWeak ? "#D9645C" : "#B8862B";
                  return (
                    <tr key={s.id} style={{ borderBottom: "1px solid #E3E9E5", background: editId === s.id ? "#E7F4EC" : "transparent" }}>
                      <Td>
                        <span style={{ background: dayColor, color: "#fff", borderRadius: 6, padding: "2px 8px", fontWeight: 800, fontSize: 12 }}>{dayName}</span>
                      </Td>
                      <Td style={{ color: "#5F6B66" }}>{s.date}</Td>
                      {editId === s.id ? (
                        <>
                          <Td><input type="number" value={editVals.kupa} onChange={(e) => setEditVals((v) => ({ ...v, kupa: e.target.value }))} style={{ ...inputStyle, width: 110 }} autoFocus /></Td>
                          <Td><input type="number" value={editVals.wolt} onChange={(e) => setEditVals((v) => ({ ...v, wolt: e.target.value }))} style={{ ...inputStyle, width: 110 }} /></Td>
                          <Td style={{ fontWeight: 700 }}>₪{fmt((parseFloat(editVals.kupa) || 0) + (parseFloat(editVals.wolt) || 0))}</Td>
                          <Td></Td>
                          <Td><div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => saveEdit(s.id)} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>שמור</button>
                            <button onClick={() => setEditId(null)} style={{ background: "#CCD6D0", color: "#5F6B66", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>ביטול</button>
                          </div></Td>
                        </>
                      ) : (
                        <>
                          <Td style={{ color: "#5F6B66" }}>₪{fmt(s.kupa || 0)}</Td>
                          <Td style={{ color: "#5F6B66" }}>₪{fmt(s.wolt || 0)}</Td>
                          <Td style={{ fontWeight: 800, color: isStrong ? "#2E9E6B" : isWeak ? "#C9524A" : "#1F2A26" }}>
                            ₪{fmt(total)}
                            {isStrong && <span style={{ fontSize: 10, marginRight: 4 }}>🔥</span>}
                            {isWeak && total > 0 && <span style={{ fontSize: 10, marginRight: 4 }}>❄️</span>}
                          </Td>
                          <Td>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 100 }}>
                              <div style={{ flex: 1, background: "#F1F6F3", borderRadius: 4, height: 8, overflow: "hidden" }}>
                                <div style={{ width: `${barPct}%`, height: "100%", background: barColor, borderRadius: 4, transition: "width 0.3s" }} />
                              </div>
                              <span style={{ fontSize: 10, color: "#93A09A", minWidth: 30 }}>{barPct.toFixed(0)}%</span>
                            </div>
                          </Td>
                          <Td><div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => startEdit(s)} style={{ background: "none", border: "none", color: "#2E9E6B", cursor: "pointer", fontSize: 14 }}>✏️</button>
                            <button onClick={() => setSales((p) => p.filter((i) => i.id !== s.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 14 }}>×</button>
                          </div></Td>
                        </>
                      )}
                    </tr>
                  );
                })}
                <tr style={{ borderTop: "2px solid #CCD6D0", fontWeight: 700, background: "#F8FAF9" }}>
                  <Td colSpan={2} style={{ color: "#5F6B66" }}>סה״כ חודש</Td>
                  <Td style={{ color: "#4F7FBF" }}>₪{fmt(totalKupa)}</Td>
                  <Td style={{ color: "#9A6FB8" }}>₪{fmt(totalWolt)}</Td>
                  <Td style={{ color: "#2E9E6B", fontSize: 15 }}>₪{fmt(totalKupa + totalWolt)}</Td>
                  <Td colSpan={2} style={{ fontSize: 11, color: "#93A09A" }}>ממוצע יומי: ₪{fmt(avgTotal)}</Td>
                </tr>
              </tbody>
            </table>
          );
        })()}
      </Card>
    </div>
  );
}

function Employees({ employees, setEmployees }) {
  const [form, setForm] = useState({ name: "", hourlyRate: "", type: "hourly", monthlyFee: "" });
  const [editId, setEditId] = useState(null);
  const [editVals, setEditVals] = useState({ name: "", hourlyRate: "", type: "hourly", monthlyFee: "" });

  const addEmployee = () => {
    if (!form.name.trim()) return;
    if (form.type === "hourly" && !form.hourlyRate) return;
    if (form.type === "franchise" && !form.monthlyFee) return;
    setEmployees((p) => [...p, { id: Date.now().toString(), name: form.name.trim(), type: form.type, hourlyRate: parseFloat(form.hourlyRate) || 0, monthlyFee: parseFloat(form.monthlyFee) || 0 }]);
    setForm({ name: "", hourlyRate: "", type: "hourly", monthlyFee: "" });
  };

  const saveEdit = (id) => {
    setEmployees((p) => p.map((e) => e.id === id ? { ...e, name: editVals.name, type: editVals.type, hourlyRate: parseFloat(editVals.hourlyRate) || 0, monthlyFee: parseFloat(editVals.monthlyFee) || 0 } : e));
    setEditId(null);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 600 }}>
      <Card title="הוספת עובד חדש">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 3 }}>
            <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>שם עובד</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && addEmployee()} placeholder="שם מלא" style={inputStyle} />
          </div>
          <div style={{ flex: 2 }}>
            <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>סוג</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} style={inputStyle}>
              <option value="hourly">👷 שכיר שעתי</option>
              <option value="franchise">🤝 זכיין/חשבונית</option>
            </select>
          </div>
          {form.type === "hourly" ? (
            <div style={{ flex: 2 }}>
              <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>₪ לשעה</label>
              <input value={form.hourlyRate} onChange={(e) => setForm((f) => ({ ...f, hourlyRate: e.target.value }))} placeholder="45" type="number" style={inputStyle} />
            </div>
          ) : (
            <div style={{ flex: 2 }}>
              <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>₪ לחודש (לפני מע"מ)</label>
              <input value={form.monthlyFee || ""} onChange={(e) => setForm((f) => ({ ...f, monthlyFee: e.target.value }))} placeholder="9000" type="number" style={inputStyle} />
            </div>
          )}
          <Btn onClick={addEmployee}>+ הוסף</Btn>
        </div>
      </Card>

      <Card title="רשימת עובדים">
        {employees.length === 0 && <div style={{ color: "#5F6B66", fontSize: 13 }}>אין עובדים עדיין</div>}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          {employees.length > 0 && <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>שם עובד</Th><Th>סוג</Th><Th>תעריף</Th><Th></Th></tr></thead>}
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} style={{ borderBottom: "1px solid #E3E9E5", background: editId === e.id ? "#E7F4EC" : "transparent" }}>
                {editId === e.id ? (
                  <>
                    <Td><input value={editVals.name} onChange={(ev) => setEditVals((v) => ({ ...v, name: ev.target.value }))} style={{ ...inputStyle, width: "100%" }} autoFocus /></Td>
                    <Td>
                      <select value={editVals.type || "hourly"} onChange={ev => setEditVals(v => ({ ...v, type: ev.target.value }))} style={inputStyle}>
                        <option value="hourly">👷 שכיר שעתי</option>
                        <option value="franchise">🤝 זכיין/חשבונית</option>
                      </select>
                    </Td>
                    <Td>
                      {(editVals.type || "hourly") === "franchise"
                        ? <input type="number" value={editVals.monthlyFee || ""} onChange={ev => setEditVals(v => ({ ...v, monthlyFee: ev.target.value }))} placeholder="9000" style={{ ...inputStyle, width: 100 }} />
                        : <input type="number" value={editVals.hourlyRate} onChange={(ev) => setEditVals((v) => ({ ...v, hourlyRate: ev.target.value }))} style={{ ...inputStyle, width: 100 }} />
                      }
                    </Td>
                    <Td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => saveEdit(e.id)} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>שמור</button>
                        <button onClick={() => setEditId(null)} style={{ background: "#CCD6D0", color: "#5F6B66", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>ביטול</button>
                      </div>
                    </Td>
                  </>
                ) : (
                  <>
                    <Td style={{ fontWeight: 600 }}>{e.name}</Td>
                    <Td><span style={{ fontSize: 11, background: e.type === "franchise" ? "#E7F4EC" : "#FBF1E8", color: e.type === "franchise" ? "#2E9E6B" : "#E08A4F", borderRadius: 6, padding: "2px 8px", fontWeight: 700 }}>{e.type === "franchise" ? "🤝 זכיין" : "👷 שעתי"}</span></Td>
                    <Td style={{ color: e.type === "franchise" ? "#2E9E6B" : "#E08A4F", fontWeight: 700 }}>{e.type === "franchise" ? `₪${fmt(e.monthlyFee || 0)}/חודש` : `₪${fmt(e.hourlyRate)}/שעה`}</Td>
                    <Td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={() => { setEditId(e.id); setEditVals({ name: e.name, type: e.type || "hourly", hourlyRate: String(e.hourlyRate || ""), monthlyFee: String(e.monthlyFee || "") }); }}
                          style={{ background: "none", border: "none", color: "#2E9E6B", cursor: "pointer", fontSize: 14 }}>✏️</button>
                        <button onClick={() => setEmployees((p) => p.filter((x) => x.id !== e.id))}
                          style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 16 }}>×</button>
                      </div>
                    </Td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}


function Hours({ hours, setHours, employees, setEmployees, sales, settings }) {
  const nowD = new Date();
  const currentMonth = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const monthKey = selectedMonth;
  const [form, setForm] = useState({ date: today(), employeeId: "", hours: "" });
  const [editId, setEditId] = useState(null);
  const [editHours, setEditHours] = useState("");
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState("");
  const [activeSection, setActiveSection] = useState("hours"); // "hours" | "employees"
  const [empForm, setEmpForm] = useState({ name: "", hourlyRate: "" });
  const [empEditId, setEmpEditId] = useState(null);
  const [empEditVals, setEmpEditVals] = useState({ name: "", hourlyRate: "" });

  const addHours = () => {
    if (!form.date || !form.employeeId || !form.hours) return;
    const existing = hours.findIndex((h) => h.date === form.date && h.employeeId === form.employeeId);
    if (existing >= 0) {
      setHours((p) => p.map((h, i) => i === existing ? { ...h, hours: form.hours } : h));
    } else {
      setHours((p) => [...p, { id: Date.now().toString(), ...form }]);
    }
    setForm((f) => ({ ...f, hours: "" }));
  };

  const saveEdit = (id) => {
    setHours((p) => p.map((h) => h.id === id ? { ...h, hours: editHours } : h));
    setEditId(null);
  };

  // ייבוא מיכפל CSV
  const importMichpal = async (file) => {
    setImportError("");
    setImportPreview(null);
    try {
      const buffer = await file.arrayBuffer();
      // Decode windows-1255
      const decoder = new TextDecoder("windows-1255");
      const text = decoder.decode(buffer);
      const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

      // Parse rows: תאריך,שעה,קוד פעולה,זיהוי כרטיס,זיהוי בפוזיטיב,מספר חנות
      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",");
        if (cols.length < 5) continue;
        const dateStr = cols[0].trim(); // DD/MM/YYYY
        const timeStr = cols[1].trim(); // HH:MM:SS
        const action = cols[2].trim();  // 0=כניסה, 1=יציאה
        const identity = cols[4].trim(); // "ID - שם - מספר"
        if (!dateStr || !timeStr) continue;

        // Parse date DD/MM/YYYY → YYYY-MM-DD
        const [dd, mm, yyyy] = dateStr.split("/");
        const isoDate = `${yyyy}-${mm.padStart(2,"0")}-${dd.padStart(2,"0")}`;

        // Extract employee name from "97589 - נהוראי מלול - 7078"
        const parts = identity.split(" - ");
        const empName = parts.length >= 2 ? parts[1].trim() : identity;

        rows.push({ date: isoDate, time: timeStr, action, empName });
      }

      // Match pairs: כניסה (0) + יציאה (1) per employee
      // מטפל במשמרות לילה שחוצות חצות וריבוי משמרות
      const preview = [];
      const empNames = [...new Set(rows.map(r => r.empName))];

      empNames.forEach(empName => {
        const empRows = rows
          .filter(r => r.empName === empName)
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

        const availableExits = empRows
          .filter(r => r.action === "1")
          .map(r => ({ ...r, used: false }));

        empRows.filter(r => r.action === "0").forEach(entry => {
          const entryDT = new Date(`${entry.date}T${entry.time}`);

          const matchExit = availableExits.find(x => {
            if (x.used) return false;
            const exitDT = new Date(`${x.date}T${x.time}`);
            const diffMs = exitDT - entryDT;
            return diffMs > 0 && diffMs < 24 * 3600 * 1000;
          });

          if (!matchExit) return;
          matchExit.used = true;

          const exitDT = new Date(`${matchExit.date}T${matchExit.time}`);
          const totalHours = Math.round((exitDT - entryDT) / 3600000 * 4) / 4;

          const normalize = n => n.trim().replace(/\s+/g, " ").replace(/['"]/g, "");
          const csvName = normalize(empName);
          const matchedEmp = employees.find(e => {
            const eName = normalize(e.name);
            return eName === csvName || eName.includes(csvName) || csvName.includes(eName);
          });

          preview.push({
            date: entry.date,
            empName,
            employeeId: matchedEmp?.id || null,
            entry: entry.time,
            exit: matchExit.time,
            exitDate: matchExit.date,
            hours: totalHours,
            matched: !!matchedEmp
          });
        });
      });

      if (preview.length === 0) throw new Error("לא נמצאו משמרות מלאות בקובץ");
      preview.sort((a, b) => a.date.localeCompare(b.date) || a.empName.localeCompare(b.empName));
      setImportPreview(preview);
    } catch(e) {
      setImportError("שגיאה: " + e.message);
    }
  };

  const confirmImport = () => {
    if (!importPreview) return;
    let updated = [...hours];
    let added = 0, updated_count = 0, skipped = 0;
    importPreview.forEach(row => {
      if (!row.employeeId) { skipped++; return; }
      const record = {
        id: Date.now().toString() + Math.random(),
        date: row.date,
        employeeId: row.employeeId,
        hours: String(row.hours),
        entryTime: row.entry,
        exitTime: row.exit,
        exitDate: row.exitDate,
      };
      // Match by date + employee + entry time (supports multiple shifts per day)
      const existing = updated.findIndex(h =>
        h.date === row.date &&
        h.employeeId === row.employeeId &&
        h.entryTime === row.entry
      );
      if (existing >= 0) {
        updated[existing] = { ...updated[existing], ...record, id: updated[existing].id };
        updated_count++;
      } else {
        updated.push(record);
        added++;
      }
    });
    setHours(updated);
    setImportPreview(null);
    alert(`✅ יובאו ${added} רשומות חדשות, עודכנו ${updated_count}${skipped > 0 ? ` | ${skipped} דולגו` : ""}`);
  };

  const monthHours = hours.filter((h) => h.date?.startsWith(monthKey));
  const monthlySales = sales.filter((s) => s.date?.startsWith(monthKey));
  const totalSales = monthlySales.reduce((a, s) => a + (parseFloat(s.kupa) || 0) + (parseFloat(s.wolt) || 0), 0);
  const isCurrentMonthH = monthKey === currentMonth;
  const franchiseCostH = (() => {
    const now = new Date();
    const year = parseInt(monthKey.split("-")[0]);
    const month = parseInt(monthKey.split("-")[1]) - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysPassed = isCurrentMonthH ? now.getDate() : daysInMonth;
    const ratio = daysPassed / daysInMonth;
    return employees.filter(e => e.type === "franchise").reduce((a, e) => a + parseFloat(e.monthlyFee || 0) * (isCurrentMonthH ? ratio : 1), 0);
  })();
  const totalLaborCost = monthHours.reduce((a, h) => {
    const emp = employees.find((e) => e.id === h.employeeId);
    if (!emp || emp.type === "franchise") return a;
    return a + (parseFloat(h.hours) || 0) * (parseFloat(emp.hourlyRate) || 0) * 1.125;
  }, 0) + franchiseCostH;
  const totalLaborHours = monthHours.reduce((a, h) => a + (parseFloat(h.hours) || 0), 0);
  const laborPct = parseFloat(pct(totalLaborCost, totalSales));
  const lcSettings = { greenMax: settings.laborGreenMax, yellowMax: settings.laborYellowMax };

  // Group by date for display
  const byDate = {};
  [...monthHours].sort((a, b) => b.date?.localeCompare(a.date)).forEach((h) => {
    if (!byDate[h.date]) byDate[h.date] = [];
    byDate[h.date].push(h);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Section switcher */}
      <div style={{ display: "flex", gap: 8 }}>
        {[["hours","⏱️ שעות"],["employees","👷 עובדים"]].map(([id, label]) => (
          <button key={id} onClick={() => setActiveSection(id)} style={{ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, fontFamily: "inherit", background: activeSection === id ? "#2E9E6B" : "#ffffff", color: activeSection === id ? "#fff" : "#46524D", boxShadow: activeSection === id ? "0 2px 8px rgba(204,0,0,0.25)" : "0 1px 3px rgba(0,0,0,0.08)" }}>{label}</button>
        ))}
      </div>

      {/* Employees section */}
      {activeSection === "employees" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 600 }}>
          <Card title="הוספת עובד חדש">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ flex: 3 }}>
                <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>שם עובד</label>
                <input value={empForm.name} onChange={e => setEmpForm(f => ({ ...f, name: e.target.value }))} placeholder="שם מלא" style={inputStyle} />
              </div>
              <div style={{ flex: 2 }}>
                <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>סוג</label>
                <select value={empForm.type || "hourly"} onChange={e => setEmpForm(f => ({ ...f, type: e.target.value }))} style={inputStyle}>
                  <option value="hourly">👷 שכיר שעתי</option>
                  <option value="franchise">🤝 זכיין/חשבונית</option>
                </select>
              </div>
              {(empForm.type || "hourly") === "hourly" ? (
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>₪ לשעה</label>
                  <input value={empForm.hourlyRate} onChange={e => setEmpForm(f => ({ ...f, hourlyRate: e.target.value }))} placeholder="45" type="number" style={inputStyle} />
                </div>
              ) : (
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>₪ לחודש</label>
                  <input value={empForm.monthlyFee || ""} onChange={e => setEmpForm(f => ({ ...f, monthlyFee: e.target.value }))} placeholder="9000" type="number" style={inputStyle} />
                </div>
              )}
              <Btn onClick={() => {
                if (!empForm.name.trim()) return;
                const type = empForm.type || "hourly";
                if (type === "hourly" && !empForm.hourlyRate) return;
                if (type === "franchise" && !empForm.monthlyFee) return;
                setEmployees(p => [...p, { id: Date.now().toString(), name: empForm.name.trim(), type, hourlyRate: parseFloat(empForm.hourlyRate) || 0, monthlyFee: parseFloat(empForm.monthlyFee) || 0 }]);
                setEmpForm({ name: "", hourlyRate: "", type: "hourly", monthlyFee: "" });
              }}>+ הוסף</Btn>
            </div>
          </Card>
          <Card title="רשימת עובדים">
            {employees.length === 0 && <div style={{ color: "#5F6B66", fontSize: 13 }}>אין עובדים עדיין</div>}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              {employees.length > 0 && <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>שם עובד</Th><Th>סוג</Th><Th>תעריף</Th><Th></Th></tr></thead>}
              <tbody>
                {employees.map(e => (
                  <tr key={e.id} style={{ borderBottom: "1px solid #E3E9E5", background: empEditId === e.id ? "#E7F4EC" : "transparent" }}>
                    {empEditId === e.id ? (
                      <>
                        <Td><input value={empEditVals.name} onChange={ev => setEmpEditVals(v => ({ ...v, name: ev.target.value }))} style={{ ...inputStyle, width: "100%" }} autoFocus /></Td>
                        <Td>
                          <select value={empEditVals.type || "hourly"} onChange={ev => setEmpEditVals(v => ({ ...v, type: ev.target.value }))} style={inputStyle}>
                            <option value="hourly">👷 שכיר שעתי</option>
                            <option value="franchise">🤝 זכיין/חשבונית</option>
                          </select>
                        </Td>
                        <Td>
                          {(empEditVals.type || "hourly") === "franchise"
                            ? <input type="number" value={empEditVals.monthlyFee || ""} onChange={ev => setEmpEditVals(v => ({ ...v, monthlyFee: ev.target.value }))} placeholder="9000" style={{ ...inputStyle, width: 100 }} />
                            : <input type="number" value={empEditVals.hourlyRate} onChange={ev => setEmpEditVals(v => ({ ...v, hourlyRate: ev.target.value }))} style={{ ...inputStyle, width: 100 }} />
                          }
                        </Td>
                        <Td><div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => {
                            setEmployees(p => p.map(x => x.id === e.id ? { ...x, name: empEditVals.name, type: empEditVals.type || "hourly", hourlyRate: parseFloat(empEditVals.hourlyRate) || 0, monthlyFee: parseFloat(empEditVals.monthlyFee) || 0 } : x));
                            setEmpEditId(null);
                          }} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>שמור</button>
                          <button onClick={() => setEmpEditId(null)} style={{ background: "#CCD6D0", color: "#5F6B66", border: "none", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>ביטול</button>
                        </div></Td>
                      </>
                    ) : (
                      <>
                        <Td style={{ fontWeight: 600 }}>{e.name}</Td>
                        <Td><span style={{ fontSize: 11, background: e.type === "franchise" ? "#E7F4EC" : "#FBF1E8", color: e.type === "franchise" ? "#2E9E6B" : "#E08A4F", borderRadius: 6, padding: "2px 8px", fontWeight: 700 }}>{e.type === "franchise" ? "🤝 זכיין" : "👷 שעתי"}</span></Td>
                        <Td style={{ color: e.type === "franchise" ? "#2E9E6B" : "#E08A4F", fontWeight: 700 }}>{e.type === "franchise" ? `₪${fmt(e.monthlyFee || 0)}/חודש` : `₪${fmt(e.hourlyRate)}/שעה`}</Td>
                        <Td><div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => { setEmpEditId(e.id); setEmpEditVals({ name: e.name, type: e.type || "hourly", hourlyRate: String(e.hourlyRate || ""), monthlyFee: String(e.monthlyFee || "") }); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 14 }}>✏️</button>
                          <button onClick={() => setEmployees(p => p.filter(x => x.id !== e.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 16 }}>×</button>
                        </div></Td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Hours section */}
      {/* Month selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "8px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        <span style={{ fontSize: 13, color: "#5F6B66" }}>📅 חודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        {selectedMonth !== currentMonth && <button onClick={() => setSelectedMonth(currentMonth)} style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>← נוכחי</button>}
        {selectedMonth !== currentMonth && <span style={{ fontSize: 11, color: "#B8862B", fontWeight: 600 }}>מציג {selectedMonth}</span>}
      </div>

      {activeSection === "hours" && (<>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
        <KpiCard label="שעות החודש" value={totalLaborHours.toFixed(1)} accent="#E08A4F" sub={`${Object.keys(byDate).length} ימים`} />
        <KpiCard label="עלות עבודה" value={`₪${fmt(totalLaborCost)}`} accent="#9A6FB8" sub="החודש הנוכחי" />
        <KpiCard label="לייבור קוסט" value={<StatusBadge value={laborPct} settings={lcSettings} />} accent="#E08A4F" raw />
      </div>

      <Card title="הכנסת שעות יומיות">
        {employees.length === 0
          ? <div style={{ color: "#5F6B66", fontSize: 13 }}>יש להוסיף עובדים קודם — לחץ על כפתור <strong>👷 עובדים</strong> למעלה</div>
          : (
            <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>תאריך</label>
                <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, minWidth: 155 }} />
              </div>
              <div style={{ flex: 2 }}>
                <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>עובד</label>
                <select value={form.employeeId} onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))} style={{ ...inputStyle }}>
                  <option value="">— בחר עובד —</option>
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.name} (₪{fmt(e.hourlyRate)}/שעה)</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#5F6B66", display: "block", marginBottom: 4 }}>שעות</label>
                <input type="number" value={form.hours} onChange={(e) => setForm((f) => ({ ...f, hours: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && addHours()}
                  placeholder="8" step="0.5" style={{ ...inputStyle, width: 90 }} />
              </div>
              <Btn onClick={addHours}>💾 שמור</Btn>
            </div>
            <div style={{ borderTop: "1px solid #E3E9E5", paddingTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
              <label style={{ background: "#F8FAF9", border: "1px solid #E3E9E5", borderRadius: 8, padding: "7px 14px", cursor: "pointer", fontSize: 13, color: "#46524D", fontWeight: 600 }}>
                📂 ייבוא מיכפל CSV
                <input type="file" accept=".csv" style={{ display: "none" }} onChange={e => e.target.files[0] && importMichpal(e.target.files[0])} />
              </label>
              <span style={{ fontSize: 12, color: "#93A09A" }}>מייבא שעות אוטומטית מקובץ נוכחות מיכפל</span>
            </div>
            {importError && <div style={{ marginTop: 8, color: "#D9645C", fontSize: 13 }}>❌ {importError}</div>}
            </>
          )}
      </Card>

      {importPreview && (
        <Card title={`📋 תצוגה מקדימה — ${importPreview.length} משמרות`}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #E3E9E5", color: "#5F6B66" }}>
                <Th>תאריך</Th><Th>עובד (מקובץ)</Th><Th>התאמה במערכת</Th><Th>כניסה</Th><Th>יציאה</Th><Th>שעות</Th>
              </tr>
            </thead>
            <tbody>
              {importPreview.map((row, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #E3E9E5", background: !row.matched ? "#FCF4D9" : "transparent" }}>
                  <Td>{row.date}</Td>
                  <Td style={{ fontWeight: 600 }}>{row.empName}</Td>
                  <Td>
                    {row.matched
                      ? <span style={{ color: "#2E9E6B", fontSize: 12 }}>✓ {employees.find(e => e.id === row.employeeId)?.name}</span>
                      : <select
                          style={{ ...inputStyle, fontSize: 12, padding: "4px 8px" }}
                          value={row.employeeId || ""}
                          onChange={e => setImportPreview(p => p.map((r, idx) => idx === i ? { ...r, employeeId: e.target.value, matched: !!e.target.value } : r))}
                        >
                          <option value="">— לא זוהה — בחר ידנית</option>
                          {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                        </select>
                    }
                  </Td>
                  <Td style={{ color: "#5F6B66" }}>{row.entry}</Td>
                  <Td style={{ color: "#5F6B66" }}>{row.exit}</Td>
                  <Td style={{ fontWeight: 700, color: "#E08A4F" }}>{row.hours}</Td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn onClick={confirmImport} style={{ background: "#2E9E6B" }}>✅ אשר וייבא</Btn>
            <Btn onClick={() => setImportPreview(null)} style={{ background: "#93A09A" }}>✕ בטל</Btn>
          </div>
        </Card>
      )}

      <Card title="שעות חודש נוכחי">
        {Object.keys(byDate).length === 0 && <div style={{ color: "#5F6B66", fontSize: 13 }}>אין שעות מוזנות לחודש זה</div>}
        {Object.entries(byDate).map(([date, entries]) => {
          const dayTotal = entries.reduce((a, h) => a + (parseFloat(h.hours) || 0), 0);
          const dayCost = entries.reduce((a, h) => {
            const emp = employees.find((e) => e.id === h.employeeId);
            return a + (parseFloat(h.hours) || 0) * (parseFloat(emp?.hourlyRate) || 0) * 1.125; // כולל 12.5% עלות מעביד
          }, 0);
          return (
            <div key={date} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontWeight: 700, color: "#5F6B66", fontSize: 13 }}>{date}</span>
                <span style={{ fontSize: 12, color: "#5F6B66" }}>{dayTotal.toFixed(1)} שעות | ₪{fmt(dayCost)}</span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #E3E9E5", color: "#93A09A", fontSize: 11 }}>
                    <Th>עובד</Th><Th>▶ כניסה</Th><Th>■ יציאה</Th><Th>שעות</Th><Th>עלות</Th><Th></Th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((h) => {
                    const emp = employees.find((e) => e.id === h.employeeId);
                    const cost = (parseFloat(h.hours) || 0) * (parseFloat(emp?.hourlyRate) || 0);
                    return (
                      <tr key={h.id} style={{ borderBottom: "1px solid #E3E9E5", background: editId === h.id ? "#E7F4EC" : "transparent" }}>
                        <Td style={{ color: "#1F2A26", fontWeight: 600 }}>{emp?.name || "—"}</Td>
                        {/* שעות כניסה/יציאה */}
                        <Td>
                          {h.entryTime
                            ? <span style={{ fontSize: 12, color: "#2E9E6B", fontWeight: 600 }}>▶ {h.entryTime.slice(0,5)}</span>
                            : <span style={{ fontSize: 11, color: "#CCD6D0" }}>—</span>}
                        </Td>
                        <Td>
                          {h.exitTime
                            ? <span style={{ fontSize: 12, color: "#D9645C", fontWeight: 600 }}>
                                ■ {h.exitTime.slice(0,5)}
                                {h.exitDate && h.exitDate !== h.date && <span style={{ fontSize: 10, color: "#93A09A", marginRight: 3 }}>(+1)</span>}
                              </span>
                            : <span style={{ fontSize: 11, color: "#CCD6D0" }}>—</span>}
                        </Td>
                        {editId === h.id ? (
                          <>
                            <Td><input type="number" value={editHours} onChange={(e) => setEditHours(e.target.value)} step="0.5" style={{ ...inputStyle, width: 80 }} autoFocus /></Td>
                            <Td><span style={{ color: "#E08A4F" }}>₪{fmt((parseFloat(editHours) || 0) * (parseFloat(emp?.hourlyRate) || 0))}</span></Td>
                            <Td>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button onClick={() => saveEdit(h.id)} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>✓</button>
                                <button onClick={() => setEditId(null)} style={{ background: "#CCD6D0", color: "#5F6B66", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontSize: 12 }}>✕</button>
                              </div>
                            </Td>
                          </>
                        ) : (
                          <>
                            <Td><span style={{ color: "#E08A4F", fontWeight: 600 }}>{parseFloat(h.hours).toFixed(1)} שעות</span></Td>
                            <Td style={{ color: "#5F6B66" }}>₪{fmt(cost)}</Td>
                            <Td>
                              <div style={{ display: "flex", gap: 8 }}>
                                <button onClick={() => { setEditId(h.id); setEditHours(h.hours); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 13 }}>✏️</button>
                                <button onClick={() => setHours((p) => p.filter((x) => x.id !== h.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button>
                              </div>
                            </Td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
        {totalLaborHours > 0 && (
          <div style={{ borderTop: "2px solid #CCD6D0", paddingTop: 12, display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
            <span style={{ color: "#5F6B66" }}>סה״כ חודש</span>
            <span style={{ color: "#E08A4F" }}>{totalLaborHours.toFixed(1)} שעות | ₪{fmt(totalLaborCost)}</span>
            <StatusBadge value={laborPct} settings={lcSettings} />
          </div>
        )}
      </Card>
      </>)}
    </div>
  );
}

function Deliveries({ onScan, deliveries, setDeliveries, suppliers, products, setSuppliers, setProducts, pending, setPending, invoices, setInvoices }) {
  const [form, setForm] = useState({ supplierId: "", date: today(), deliveryNum: "", items: [] });
  const [newItem, setNewItem] = useState({ productId: "", qty: "1", price: "" });
  const [showForm, setShowForm] = useState(false);
  const [selectedSup, setSelectedSup] = useState("");
  const [scanSupplierFilter, setScanSupplierFilter] = useState("");
  const [expandedDelivery, setExpandedDelivery] = useState(null);
  const [editDelivery, setEditDelivery] = useState(null);

  const nowD = new Date();
  const currentMonth = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const monthKey = selectedMonth;

  const supProducts = products.filter(p => p.supplierId === form.supplierId);

  const addItem = () => {
    if (!newItem.productId || !newItem.price || !newItem.qty) return;
    setForm(f => ({ ...f, items: [...f.items, { ...newItem, id: Date.now().toString() }] }));
    setNewItem({ productId: "", qty: "1", price: "" });
  };

  const saveDelivery = () => {
    if (!form.supplierId || !form.date || form.items.length === 0) return;
    const total = form.items.reduce((a, i) => a + parseFloat(i.price) * parseFloat(i.qty), 0);
    setDeliveries(p => [...p, { ...form, id: Date.now().toString(), total }]);
    setForm({ supplierId: "", date: today(), deliveryNum: "", items: [] });
    setShowForm(false);
  };

  // Group deliveries by supplier for summary
  const supplierSummary = suppliers.map(sup => {
    const supDeliveries = deliveries.filter(d => d.supplierId === sup.id && d.date?.startsWith(monthKey));
    const total = supDeliveries.reduce((a, d) => a + parseFloat(d.total || 0), 0);
    const supInvoiceTotal = invoices
      .filter(i => i.supplierId === sup.id && i.date?.startsWith(monthKey))
      .reduce((a, i) => a + parseFloat(i.total || 0), 0);
    return { ...sup, deliveryCount: supDeliveries.length, deliveryTotal: total, invoiceTotal: supInvoiceTotal };
  }).filter(s => s.deliveryCount > 0);

  const filteredDeliveries = deliveries
    .filter(d => d.date?.startsWith(monthKey))
    .filter(d => !selectedSup || d.supplierId === selectedSup);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Month selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "8px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        <span style={{ fontSize: 13, color: "#5F6B66" }}>📅 חודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        {selectedMonth !== currentMonth && <button onClick={() => setSelectedMonth(currentMonth)} style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>← נוכחי</button>}
        {selectedMonth !== currentMonth && <span style={{ fontSize: 11, color: "#B8862B", fontWeight: 600 }}>מציג {selectedMonth}</span>}
      </div>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ color: "#888", fontSize: 13 }}>{deliveries.length} תעודות משלוח במערכת</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" className="nyh-ghost" onClick={onScan}>צלם תעודה</button>
          <Btn onClick={() => setShowForm(!showForm)} style={showForm ? { background: "#666" } : {}}>{showForm ? "✕ סגור" : "+ הכנסה ידנית"}</Btn>
        </div>
      </div>

      {showForm && (
        <Card title="📋 הכנסת תעודת משלוח ידנית">
          <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
            <select value={form.supplierId} onChange={e => setForm(f => ({ ...f, supplierId: e.target.value, items: [] }))} style={{ ...inputStyle, flex: 2 }}>
              <option value="">— בחר ספק —</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={{ ...inputStyle, flex: 1 }} />
            <input value={form.deliveryNum} onChange={e => setForm(f => ({ ...f, deliveryNum: e.target.value }))} placeholder="מס׳ תעודה" style={{ ...inputStyle, flex: 1 }} />
          </div>

          {form.supplierId && (
            <>
              <div style={{ background: "#F8FAF9", borderRadius: 8, padding: "12px 14px", marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 8, fontWeight: 600 }}>הוספת פריט:</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <select value={newItem.productId} onChange={e => {
                    const prod = products.find(p => p.id === e.target.value);
                    setNewItem(p => ({ ...p, productId: e.target.value, price: prod ? String(prod.basePrice) : "" }));
                  }} style={{ ...inputStyle, flex: 3 }}>
                    <option value="">— בחר פריט —</option>
                    {supProducts.map(p => <option key={p.id} value={p.id}>{p.name} | בסיס: ₪{fmt(p.basePrice)}/{p.unit}</option>)}
                  </select>
                  <input value={newItem.qty} onChange={e => setNewItem(p => ({ ...p, qty: e.target.value }))} placeholder="כמות" type="number" style={{ ...inputStyle, flex: 1, minWidth: 70 }} />
                  <input value={newItem.price} onChange={e => setNewItem(p => ({ ...p, price: e.target.value }))} placeholder="מחיר ₪" type="number" style={{ ...inputStyle, flex: 1, minWidth: 90 }} />
                  <Btn onClick={addItem}>הוסף</Btn>
                </div>
              </div>

              {form.items.length > 0 && (
                <>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 14 }}>
                    <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>פריט</Th><Th>כמות</Th><Th>מחיר</Th><Th>סה״כ</Th><Th></Th></tr></thead>
                    <tbody>
                      {form.items.map(item => {
                        const prod = products.find(p => p.id === item.productId);
                        return (
                          <tr key={item.id} style={{ borderBottom: "1px solid #E3E9E5" }}>
                            <Td>{prod?.name}</Td>
                            <Td>{item.qty} {prod?.unit}</Td>
                            <Td style={{ color: "#1F2A26" }}>₪{fmt(item.price)}</Td>
                            <Td style={{ color: "#2E9E6B", fontWeight: 700 }}>₪{fmt(parseFloat(item.price) * parseFloat(item.qty))}</Td>
                            <Td><button onClick={() => setForm(f => ({ ...f, items: f.items.filter(x => x.id !== item.id) }))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button></Td>
                          </tr>
                        );
                      })}
                      <tr style={{ borderTop: "2px solid #CCD6D0", fontWeight: 700 }}>
                        <Td colSpan={3} style={{ color: "#5F6B66" }}>סה״כ</Td>
                        <Td style={{ color: "#2E9E6B" }}>₪{fmt(form.items.reduce((a, i) => a + parseFloat(i.price) * parseFloat(i.qty), 0))}</Td>
                        <Td></Td>
                      </tr>
                    </tbody>
                  </table>
                  <Btn onClick={saveDelivery} style={{ background: "#2E9E6B" }}>✅ שמור תעודה</Btn>
                </>
              )}
            </>
          )}
        </Card>
      )}


      {/* Monthly summary per supplier */}
      {supplierSummary.length > 0 && (
        <Card title={`📊 השוואה חודשית — ${monthKey}`}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #CCD6D0" }}><Th>ספק</Th><Th>תעודות</Th><Th>סה״כ תעודות</Th><Th>חשבונית שהתקבלה</Th><Th>הפרש</Th></tr></thead>
            <tbody>
              {supplierSummary.map(s => {
                const diff = s.invoiceTotal - s.deliveryTotal;
                const diffColor = Math.abs(diff) < 1 ? "#2E9E6B" : Math.abs(diff) < 50 ? "#B8862B" : "#D9645C";
                return (
                  <tr key={s.id} style={{ borderBottom: "1px solid #E3E9E5" }}>
                    <Td style={{ fontWeight: 700 }}>{s.name}</Td>
                    <Td style={{ color: "#5F6B66" }}>{s.deliveryCount}</Td>
                    <Td style={{ color: "#1F2A26", fontWeight: 700 }}>₪{fmt(s.deliveryTotal)}</Td>
                    <Td style={{ color: s.invoiceTotal > 0 ? "#46524D" : "#93A09A" }}>{s.invoiceTotal > 0 ? `₪${fmt(s.invoiceTotal)}` : "טרם התקבלה"}</Td>
                    <Td style={{ color: diffColor, fontWeight: 700 }}>{s.invoiceTotal > 0 ? (diff > 0 ? `+₪${fmt(diff)}` : diff < -0.5 ? `-₪${fmt(Math.abs(diff))}` : "✓ תואם") : "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Filter + list */}
      <Card title="כל תעודות המשלוח">
        <div style={{ marginBottom: 12 }}>
          <select value={selectedSup} onChange={e => setSelectedSup(e.target.value)} style={{ ...inputStyle, width: "auto", minWidth: 200 }}>
            <option value="">כל הספקים</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {filteredDeliveries.length === 0 && <div style={{ color: "#aaa", fontSize: 13 }}>אין תעודות משלוח עדיין</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...filteredDeliveries].reverse().map(d => {
            const sup = suppliers.find(s => s.id === d.supplierId);
            const isOpen = expandedDelivery === d.id;
            const isEditing = editDelivery?.id === d.id;
            return (
              <div key={d.id} style={{ border: `1px solid ${isOpen ? "#2E9E6B" : "#E3E9E5"}`, borderRadius: 10, overflow: "hidden" }}>
                {/* Header row */}
                <div onClick={() => { setExpandedDelivery(isOpen ? null : d.id); setEditDelivery(null); }}
                  style={{ background: isOpen ? "#F3FAF6" : "#ffffff", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{sup?.name || "ספק לא ידוע"}</div>
                    <div style={{ fontSize: 12, color: "#5F6B66", marginTop: 2 }}>{d.date} | תעודה {d.deliveryNum || "—"} | {(d.items || []).length} פריטים</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ color: "#2E9E6B", fontWeight: 800, fontSize: 15 }}>₪{fmt(d.total)}</span>
                    <span style={{ color: "#5F6B66", fontSize: 13 }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {isOpen && (
                  <div style={{ borderTop: "1px solid #E3E9E5", padding: 16 }}>
                    {isEditing ? (
                      // Edit mode
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
                          <div>
                            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>ספק</div>
                            <select value={editDelivery.supplierId} onChange={e => setEditDelivery(p => ({ ...p, supplierId: e.target.value }))} style={inputStyle}>
                              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>תאריך</div>
                            <input type="date" value={editDelivery.date} onChange={e => setEditDelivery(p => ({ ...p, date: e.target.value }))} style={inputStyle} />
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>מס׳ תעודה</div>
                            <input value={editDelivery.deliveryNum || ""} onChange={e => setEditDelivery(p => ({ ...p, deliveryNum: e.target.value }))} style={inputStyle} />
                          </div>
                        </div>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 12 }}>
                          <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #E3E9E5" }}><Th>פריט</Th><Th>כמות</Th><Th>יחידה</Th><Th>מחיר</Th><Th>סה״כ</Th><Th></Th></tr></thead>
                          <tbody>
                            {(editDelivery.items || []).map((item, i) => {
                              const prod = products.find(p => p.id === item.productId);
                              const supProds = products.filter(p => p.supplierId === editDelivery.supplierId);
                              return (
                                <tr key={i} style={{ borderBottom: "1px solid #E3E9E5" }}>
                                  <Td>
                                    <select value={item.productId || ""} onChange={e => {
                                      const p = products.find(x => x.id === e.target.value);
                                      setEditDelivery(prev => ({ ...prev, items: prev.items.map((it, idx) => idx === i ? { ...it, productId: e.target.value, price: p ? String(p.basePrice) : it.price } : it) }));
                                    }} style={{ ...inputStyle, fontSize: 12 }}>
                                      <option value="">— בחר פריט —</option>
                                      {supProds.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                  </Td>
                                  <Td><input type="number" value={item.qty} onChange={e => setEditDelivery(prev => ({ ...prev, items: prev.items.map((it, idx) => idx === i ? { ...it, qty: e.target.value } : it) }))} style={{ ...inputStyle, width: 70 }} /></Td>
                                  <Td style={{ color: "#5F6B66" }}>{prod?.unit || "—"}</Td>
                                  <Td><input type="number" value={item.price} onChange={e => setEditDelivery(prev => ({ ...prev, items: prev.items.map((it, idx) => idx === i ? { ...it, price: e.target.value } : it) }))} style={{ ...inputStyle, width: 90 }} /></Td>
                                  <Td style={{ fontWeight: 700 }}>₪{fmt(parseFloat(item.price || 0) * parseFloat(item.qty || 0))}</Td>
                                  <Td><button onClick={() => setEditDelivery(prev => ({ ...prev, items: prev.items.filter((_, idx) => idx !== i) }))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button></Td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <div style={{ display: "flex", gap: 8 }}>
                          <Btn onClick={() => {
                            const total = (editDelivery.items || []).reduce((a, i) => a + parseFloat(i.price || 0) * parseFloat(i.qty || 0), 0);
                            setDeliveries(p => p.map(x => x.id === d.id ? { ...editDelivery, total } : x));
                            setEditDelivery(null);
                          }} style={{ background: "#2E9E6B" }}>💾 שמור שינויים</Btn>
                          <Btn onClick={() => setEditDelivery(null)} style={{ background: "#93A09A" }}>✕ בטל</Btn>
                        </div>
                      </>
                    ) : (
                      // View mode
                      <>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 12 }}>
                          <thead><tr style={{ color: "#5F6B66", borderBottom: "1px solid #E3E9E5" }}><Th>פריט</Th><Th>כמות</Th><Th>יחידה</Th><Th>מחיר</Th><Th>סה״כ</Th></tr></thead>
                          <tbody>
                            {(d.items || []).map((item, i) => {
                              const prod = products.find(p => p.id === item.productId);
                              return (
                                <tr key={i} style={{ borderBottom: "1px solid #E3E9E5" }}>
                                  <Td style={{ fontWeight: 600 }}>{prod?.name || "—"}</Td>
                                  <Td>{item.qty}</Td>
                                  <Td style={{ color: "#5F6B66" }}>{prod?.unit || "—"}</Td>
                                  <Td>₪{fmt(item.price)}</Td>
                                  <Td style={{ fontWeight: 700, color: "#2E9E6B" }}>₪{fmt(parseFloat(item.price || 0) * parseFloat(item.qty || 0))}</Td>
                                </tr>
                              );
                            })}
                            <tr style={{ borderTop: "2px solid #E3E9E5", fontWeight: 700 }}>
                              <Td colSpan={4} style={{ color: "#5F6B66" }}>סה״כ</Td>
                              <Td style={{ color: "#2E9E6B", fontSize: 15 }}>₪{fmt(d.total)}</Td>
                            </tr>
                          </tbody>
                        </table>
                        <div style={{ display: "flex", gap: 8 }}>
                          <Btn onClick={() => setEditDelivery({ ...d, items: d.items.map(i => ({ ...i })) })} style={{ background: "#5F6B66" }}>✏️ ערוך</Btn>
                          <Btn onClick={() => { if (window.confirm("למחוק תעודה זו?")) { setDeliveries(p => p.filter(x => x.id !== d.id)); setExpandedDelivery(null); } }} style={{ background: "#D9645C" }}>🗑 מחק</Btn>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}


const EXPENSE_CATEGORIES = ["שכירות", "חשמל", "ארנונה", "מים", "גז", "טלפון/אינטרנט", "ביטוח", "תחזוקה", "שיווק/פרסום", "ציוד", "ניקיון", "אחר"];

function Expenses({ expenses, setExpenses }) {
  const [form, setForm] = useState({ date: today(), category: "שכירות", description: "", amount: "" });
  const [showForm, setShowForm] = useState(false);

  const nowD = new Date();
  const currentMonth = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const monthKey = selectedMonth;
  const monthExpenses = expenses.filter(e => e.date?.startsWith(monthKey));
  const totalMonth = monthExpenses.reduce((a, e) => a + parseFloat(e.amount || 0), 0);

  const byCategory = EXPENSE_CATEGORIES.map(cat => ({
    cat,
    total: monthExpenses.filter(e => e.category === cat).reduce((a, e) => a + parseFloat(e.amount || 0), 0)
  })).filter(x => x.total > 0);

  const addExpense = () => {
    if (!form.date || !form.amount) return;
    setExpenses(p => [...p, { ...form, id: Date.now().toString() }]);
    setForm({ date: today(), category: "שכירות", description: "", amount: "" });
    setShowForm(false);
  };

  const delExpense = (id) => { if (window.confirm("למחוק הוצאה זו?")) setExpenses(p => p.filter(e => e.id !== id)); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Month selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "8px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
        <span style={{ fontSize: 13, color: "#5F6B66" }}>📅 חודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        {selectedMonth !== currentMonth && <button onClick={() => setSelectedMonth(currentMonth)} style={{ background: BRAND_DEEP, color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit" }}>← נוכחי</button>}
        {selectedMonth !== currentMonth && <span style={{ fontSize: 11, color: "#B8862B", fontWeight: 600 }}>מציג {selectedMonth}</span>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ color: "#888", fontSize: 13 }}>סה״כ הוצאות תפעול החודש: <span style={{ color: "#D9645C", fontWeight: 700, fontSize: 16 }}>₪{fmt(totalMonth)}</span></div>
        <Btn onClick={() => setShowForm(!showForm)} style={showForm ? { background: "#666" } : {}}>{showForm ? "✕ סגור" : "+ הוצאה חדשה"}</Btn>
      </div>

      {showForm && (
        <Card title="הוספת הוצאה תפעולית">
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
            <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={{ ...inputStyle, flex: 1 }} />
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} style={{ ...inputStyle, flex: 2 }}>
              {EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="תיאור (אופציונלי)" style={{ ...inputStyle, flex: 2 }} />
            <input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="סכום ₪" style={{ ...inputStyle, flex: 1, minWidth: 100 }} />
            <Btn onClick={addExpense} style={{ background: "#2E9E6B" }}>💾 שמור</Btn>
          </div>
        </Card>
      )}

      {byCategory.length > 0 && (
        <Card title="סיכום לפי קטגוריה — חודש נוכחי">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {byCategory.map(({ cat, total }) => (
              <div key={cat} style={{ background: "#F1F6F3", borderRadius: 8, padding: "10px 16px", minWidth: 140 }}>
                <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>{cat}</div>
                <div style={{ fontWeight: 700, color: "#D9645C", fontSize: 15 }}>₪{fmt(total)}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="כל ההוצאות">
        {expenses.length === 0 && <div style={{ color: "#aaa", fontSize: 13 }}>אין הוצאות עדיין</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {[...expenses].reverse().map(e => (
            <div key={e.id} style={{ background: "#ffffff", border: "1px solid #E3E9E5", borderRadius: 8, padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700 }}>{e.category} {e.description ? `— ${e.description}` : ""}</div>
                <div style={{ fontSize: 12, color: "#5F6B66" }}>{e.date}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ color: "#D9645C", fontWeight: 800, fontSize: 15 }}>₪{fmt(e.amount)}</span>
                <button onClick={() => delExpense(e.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 18 }}>×</button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}


// ───────── קליטת תעודות ספקים: צילום → קריאה → שיוך למוצרים → בדיקות → אישור ─────────
const newId = () => `${Date.now()}${Math.floor(Math.random() * 900 + 100)}`;
const n2 = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const DOC_LABEL = { invoice: "חשבונית", delivery: "תעודת משלוח" };
const TONES = {
  red: { background: "#FBECEA", color: "#B4433B" },
  yellow: { background: "#FCF3D6", color: "#8A6410" },
  blue: { background: "#E4EDF9", color: "#2F5FA8" },
  green: { background: "#E7F4EC", color: "#1F7550" },
  gray: { background: "#ECEEF0", color: "#5F6B66" },
};

// מסמכים שנסרקו בגרסה הקודמת מומרים למבנה החדש כדי שיוצגו באותו מסך
function normalizePending(item) {
  if (item.v === 2) return item;
  return {
    ...item, v: 2, docType: "invoice",
    supId: item.isNewSupplier ? "" : item.supId,
    date: item.scanResult?.date || "", docNum: item.scanResult?.invoiceNum || "",
    lines: (item.itemsAnalysis || []).map((i, k) => ({ id: String(k), name: i.name, unit: i.unit, qty: i.qty, price: i.price, productId: i.existingProd?.id || "", match: "sure" })),
    pages: [],
  };
}

function analyzeDoc(raw, { suppliers, products, invoices = [], deliveries = [], pending = [] }) {
  const item = normalizePending(raw);
  const sup = suppliers.find((s) => s.id === item.supId) || null;
  const lines = (item.lines || []).map((l) => {
    const prod = l.productId ? products.find((p) => p.id === l.productId) || null : null;
    const qty = n2(l.qty), price = n2(l.price), base = prod ? n2(prod.basePrice) : 0;
    const diff = prod && base > 0 && price > 0 ? ((price - base) / base) * 100 : 0;
    const flags = [];
    if (!prod) flags.push({ k: "new", t: "מוצר חדש", tone: "blue" });
    else if (l.match === "maybe") flags.push({ k: "maybe", t: "לוודא שיוך", tone: "yellow" });
    if (!(qty > 0)) flags.push({ k: "qty", t: "חסרה כמות", tone: "red" });
    if (!(price > 0)) flags.push({ k: "price", t: "חסר מחיר", tone: "red" });
    else if (l.priceFromBase) flags.push({ k: "base", t: "אין מחיר בתעודה, נלקח מחיר הבסיס", tone: "gray" });
    if (diff > 5) flags.push({ k: "up", t: `יקר ב-${diff.toFixed(1)}% ממחיר הבסיס`, tone: "red" });
    else if (diff < -5) flags.push({ k: "down", t: `זול ב-${Math.abs(diff).toFixed(1)}% ממחיר הבסיס`, tone: "green" });
    const lt = n2(l.lineTotal);
    if (lt > 0 && qty > 0 && price > 0 && !l.priceFromBase && Math.abs(qty * price - lt) > Math.max(0.06, lt * 0.005)) {
      flags.push({ k: "math", t: `החשבון לא מסתדר: בתעודה רשום ₪${fmt(lt)}`, tone: "red" });
    }
    if (l.unclear) flags.push({ k: "unclear", t: "קריאה לא ודאית", tone: "yellow" });
    return { l, prod, qty, price, base, diff, flags, sum: qty * price };
  });
  const sum = lines.reduce((a, x) => a + x.sum, 0);
  const docFlags = [];
  if (!sup) docFlags.push({ k: "sup", t: item.supName ? `ספק חדש: ${item.supName}` : "לא זוהה ספק", tone: "blue" });
  const num = String(item.docNum || "").trim();
  if (!num) docFlags.push({ k: "num", t: "חסר מספר תעודה", tone: "yellow" });
  if (num && sup) {
    const same = (a) => String(a || "").trim() === num;
    const dup = invoices.some((i) => i.supplierId === sup.id && same(i.invoiceNum))
      || deliveries.some((d) => d.supplierId === sup.id && same(d.deliveryNum))
      || pending.some((p) => { const q = normalizePending(p); return q.id !== item.id && q.supId === sup.id && same(q.docNum); });
    if (dup) docFlags.push({ k: "dup", t: "תעודה עם המספר הזה כבר קיימת במערכת", tone: "red" });
  }
  const sub = n2(item.docSubtotal), tot = n2(item.docTotal);
  const pricesOnDoc = lines.length > 0 && !lines.some((x) => x.l.priceFromBase);
  if (pricesOnDoc && sum > 0) {
    const gap = sub > 0 ? sum - sub : tot > 0 ? (sum * VAT - tot) / VAT : 0;
    const limit = sub > 0 ? 1 : 1.5;
    if (Math.abs(gap) > limit) {
      const expected = sub > 0 ? sub : tot / VAT;
      docFlags.push({ k: "sum", t: `סכום השורות ₪${fmt(sum)}, בתעודה ₪${fmt(expected)} לפני מע״מ${item.pageNote ? `. בתעודה רשום עמוד ${item.pageNote}, ייתכן שחסר עמוד` : ""}`, tone: "red" });
    }
  }
  if (lines.length === 0) docFlags.push({ k: "empty", t: "לא נמצאו שורות", tone: "red" });
  const quiet = { down: 1, base: 1 };
  const reviewLines = lines.filter((x) => x.flags.some((f) => !quiet[f.k])).length;
  const blocked = lines.length === 0 || lines.some((x) => !(x.qty > 0) || !(x.price > 0)) || (!sup && !String(item.supName || "").trim());
  return { item, sup, lines, sum, docFlags, reviewLines, clean: docFlags.length === 0 && reviewLines === 0, blocked };
}

function approveDoc(raw, { suppliers, products, setSuppliers, setProducts, setInvoices, setDeliveries, setPending }) {
  const item = normalizePending(raw);
  let sup = suppliers.find((s) => s.id === item.supId);
  if (!sup) {
    const name = String(item.supName || "ספק חדש").trim();
    sup = suppliers.find((s) => s.name.trim() === name) || { id: newId(), name };
    if (!suppliers.includes(sup)) { const created = sup; setSuppliers((p) => [...p, created]); }
  }
  let nextProducts = products;
  const items = (item.lines || []).map((l) => {
    const price = n2(l.price);
    let prod = l.productId ? nextProducts.find((p) => p.id === l.productId) : null;
    if (!prod) {
      const name = String(l.newName || l.name || "מוצר").trim();
      prod = nextProducts.find((p) => p.supplierId === sup.id && p.name.trim() === name);
      if (!prod) {
        prod = { id: newId(), supplierId: sup.id, name, unit: l.unit || "יחידה", basePrice: price };
        nextProducts = [...nextProducts, prod];
      }
    } else if (l.updateBase && price > 0 && price !== n2(prod.basePrice)) {
      const pid = prod.id;
      nextProducts = nextProducts.map((p) => (p.id === pid ? { ...p, basePrice: price } : p));
    }
    return { id: newId(), productId: prod.id, price: String(price), qty: String(n2(l.qty)) };
  });
  if (nextProducts !== products) setProducts(nextProducts);
  const total = items.reduce((a, i) => a + parseFloat(i.price) * parseFloat(i.qty), 0);
  const rec = { id: newId(), supplierId: sup.id, date: item.date || today(), items, total, pages: item.pages || [] };
  if (item.docType === "delivery") setDeliveries((p) => [...p, { ...rec, deliveryNum: item.docNum || "" }]);
  else setInvoices((p) => [...p, { ...rec, invoiceNum: item.docNum || "" }]);
  setPending((p) => p.filter((x) => x.id !== item.id));
}

// מבנה התשובה שהמודל מחויב להחזיר. כך שמות עם גרשיים (ק"ג, בע"מ) לא שוברים את הקריאה
const DOC_TOOL = {
  name: "save_document",
  description: "שמירת תוכן תעודת ספק שנקראה מהצילום",
  input_schema: {
    type: "object",
    properties: {
      docType: { type: "string", enum: ["invoice", "delivery"] },
      supplierId: { type: "string" },
      supplierName: { type: "string" },
      date: { type: "string", description: "YYYY-MM-DD" },
      docNum: { type: "string" },
      pageNote: { type: "string" },
      items: { type: "array", items: { type: "object", properties: {
        name: { type: "string" }, sku: { type: "string" }, unit: { type: "string" },
        qty: { type: "number" }, price: { type: ["number", "null"] }, lineTotal: { type: ["number", "null"] },
        productId: { type: "string" }, match: { type: "string", enum: ["sure", "maybe", "new"] }, unclear: { type: "boolean" },
      }, required: ["name", "qty", "price", "match"] } },
      subtotal: { type: ["number", "null"] },
      total: { type: ["number", "null"] },
      notes: { type: "string" },
    },
    required: ["docType", "supplierName", "date", "docNum", "items"],
  },
};

// תאריך מהתעודה: מקבל גם 02/12/2026 או 2.12.26, ומחזיר YYYY-MM-DD
function normDocDate(raw) {
  const t = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/);
  if (!m) return today();
  const y = m[3].length === 2 ? "20" + m[3] : m[3];
  return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

// קריאת תעודה (עמוד אחד או יותר) והחזרת מסמך ממתין לאישור
async function readSupplierDoc(files, { suppliers, products }) {
  const pagesForAi = [];
  const pagesToKeep = [];
  for (const file of files) {
    const big = await compressImage(file);
    pagesForAi.push(big);
    if (file.type !== "application/pdf") pagesToKeep.push(await compressImage(file, 1400, 0.72));
  }
  const catalog = suppliers.map((s) => ({
    id: s.id, name: s.name,
    products: products.filter((p) => p.supplierId === s.id).map((p) => ({ id: p.id, name: p.name, unit: p.unit })),
  }));
  const prompt = `אתה קורא תעודות ספקים של מסעדה בישראל: חשבוניות מס ותעודות משלוח. בתמונות המצורפות ${files.length > 1 ? `${files.length} עמודים של אותה תעודה` : "תעודה אחת"}. הצילום עשוי להיות מסובב, עקום או חלקי.

הספקים והמוצרים שקיימים במערכת:
${JSON.stringify(catalog)}

מה לעשות:
1. זהה את הספק. אם הוא קיים ברשימה (גם בשם מעט שונה) החזר את ה-id שלו ב-supplierId. אחרת השאר ריק.
2. קבע סוג: "invoice" לחשבונית מס או חשבונית מס/קבלה, "delivery" לתעודת משלוח.
3. קרא כל שורת פריט, בלי לדלג ובלי לאחד שורות.
4. לכל שורה חפש את המוצר המתאים ברשימת המוצרים של אותו ספק בלבד, והחזר את ה-id שלו ב-productId.
   match: "sure" כשזה בבירור אותו מוצר (אותו פריט, אותו גודל אריזה, אותו מותג). "maybe" כשזה דומה אבל יש הבדל בגודל, במשקל או במותג. "new" כשאין מוצר מתאים, ואז productId ריק.
   אל תשייך מוצר רק בגלל מילה משותפת.
5. qty היא הכמות. price הוא מחיר ליחידה לפני מע״מ ואחרי הנחת שורה. lineTotal הוא סך השורה כפי שרשום בתעודה.
   אם בתעודה אין מחירים (נפוץ בתעודת משלוח) החזר null ב-price וב-lineTotal. לעולם אל תנחש מחיר.
   אם המחירים בתעודה כוללים מע״מ, חלק אותם ב-1.18.
6. בדוק לכל שורה ש-qty × price שווה ל-lineTotal. אם לא, קרא שוב את הספרות. אם עדיין לא מסתדר או שספרה מכוסה או מטושטשת, סמן unclear: true.
7. subtotal הוא הסכום לפני מע״מ כפי שרשום בתעודה, total הוא הסכום לתשלום כולל מע״מ. מה שלא רשום: null.
8. pageNote: אם רשום מספר עמוד מתוך כמה (למשל "1/2") החזר אותו, אחרת ריק.

חובה להחזיר את התוצאה בקריאה לכלי save_document. אל תכתוב תשובה בטקסט.`;

  const ask = async (extra) => {
    const response = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 8000,
        tools: [DOC_TOOL],
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: [
          ...pagesForAi.map((p) => ({ type: p.mediaType === "application/pdf" ? "document" : "image", source: { type: "base64", media_type: p.mediaType, data: p.base64 } })),
          { type: "text", text: prompt + extra },
        ] }],
      }),
    });
    const rawText = await response.text();
    let data;
    try { data = JSON.parse(rawText); } catch { throw new Error(response.status === 413 ? "הקבצים גדולים מדי, נסה פחות עמודים" : `השרת החזיר תשובה לא תקינה (${response.status})`); }
    if (data.error) throw new Error(data.error.message || String(data.error));
    const tool = (data.content || []).find((b) => b.type === "tool_use" && b.input && Array.isArray(b.input.items));
    if (tool) return { r: tool.input };
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
    const from = text.indexOf("{"), to = text.lastIndexOf("}");
    if (from >= 0 && to > from) {
      try { return { r: JSON.parse(text.slice(from, to + 1)) }; } catch { /* נופל לאבחון למטה */ }
    }
    const blocks = (data.content || []).map((b) => b.type).join(",") || "ריק";
    return { why: `סיבת עצירה: ${data.stop_reason || "?"}, חלקים: ${blocks}, תשובה: ${text.slice(0, 160) || "ריקה"}` };
  };
  let got = await ask("");
  if (!got.r) got = await ask("\n\nחשוב: החזר את התוצאה רק דרך הכלי save_document.");
  if (!got.r) throw new Error("לא התקבלה קריאה תקינה. " + got.why);
  const r = got.r;

  let sup = suppliers.find((s) => s.id === r.supplierId);
  const scanName = String(r.supplierName || "").trim();
  if (!sup && scanName) {
    const low = scanName.toLowerCase();
    sup = suppliers.find((s) => s.name.trim().toLowerCase() === low)
      || suppliers.find((s) => s.name.toLowerCase().includes(low) || low.includes(s.name.toLowerCase()));
  }
  const supProducts = sup ? products.filter((p) => p.supplierId === sup.id) : [];
  const lines = (r.items || []).map((it) => {
    let prod = supProducts.find((p) => p.id === it.productId);
    if (!prod) {
      const low = String(it.name || "").trim().toLowerCase();
      prod = supProducts.find((p) => p.name.trim().toLowerCase() === low);
    }
    const scanned = n2(it.price);
    const priceFromBase = !(scanned > 0) && !!prod && n2(prod.basePrice) > 0;
    return {
      id: newId(), name: String(it.name || "").trim(), sku: String(it.sku || ""), unit: it.unit || (prod && prod.unit) || "יחידה",
      qty: String(it.qty ?? ""), price: priceFromBase ? String(prod.basePrice) : scanned > 0 ? String(scanned) : "",
      lineTotal: n2(it.lineTotal) || null, productId: prod ? prod.id : "",
      match: prod ? (it.match === "maybe" ? "maybe" : "sure") : "new",
      priceFromBase, unclear: !!it.unclear,
    };
  });

  const pages = [];
  for (const p of pagesToKeep) {
    if (p.base64.length > 950000) continue; // מגבלת גודל מסמך ב-Firestore
    const pid = newId();
    await save("nyh_img_" + pid, { data: p.base64, mediaType: p.mediaType });
    pages.push(pid);
  }
  return {
    id: newId(), v: 2, timestamp: new Date().toISOString(), status: "pending",
    docType: r.docType === "delivery" ? "delivery" : "invoice",
    supId: sup ? sup.id : "", supName: sup ? sup.name : scanName,
    date: normDocDate(r.date), docNum: String(r.docNum || "").trim(),
    pageNote: String(r.pageNote || ""), docSubtotal: n2(r.subtotal) || null, docTotal: n2(r.total) || null,
    notes: String(r.notes || ""), lines, pages,
  };
}

function Flag({ f }) {
  return <span className="nyh-pill" style={{ ...TONES[f.tone], whiteSpace: "normal" }}>{f.t}</span>;
}

// הצילום המקורי: תמונות ממוזערות, לחיצה פותחת להשוואה מול השורות
function DocPages({ ids = [], urls = [] }) {
  const [imgs, setImgs] = useState(urls);
  const [open, setOpen] = useState(null);
  const [zoom, setZoom] = useState(false);
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return undefined;
    let live = true;
    Promise.all(key.split(",").map((id) => load("nyh_img_" + id))).then((res) => {
      if (live) setImgs(res.filter(Boolean).map((x) => `data:${x.mediaType};base64,${x.data}`));
    });
    return () => { live = false; };
  }, [key]);
  if (imgs.length === 0) return null;
  return (
    <div className="nyh-pages">
      {imgs.map((src, i) => (
        <button key={i} type="button" onClick={() => { setOpen(i); setZoom(false); }} aria-label={`פתח את עמוד ${i + 1} של הצילום`}>
          <img src={src} alt="" />
        </button>
      ))}
      {open !== null && (
        <div className="nyh-lightbox" onClick={() => setOpen(null)}>
          <div className="nyh-lightbox-bar">
            <button type="button" className="nyh-ghost" onClick={(e) => { e.stopPropagation(); setZoom((z) => !z); }}>{zoom ? "הקטן" : "הגדל"}</button>
            <button type="button" className="nyh-ghost" onClick={() => setOpen(null)}>סגור</button>
          </div>
          <div className="nyh-lightbox-scroll">
            <img src={imgs[open]} alt="צילום התעודה" onClick={(e) => { e.stopPropagation(); setZoom((z) => !z); }} style={zoom ? { width: "220%", maxWidth: "none", maxHeight: "none" } : {}} />
          </div>
        </div>
      )}
    </div>
  );
}

function PendingDoc({ raw, ctx, setPending }) {
  const a = analyzeDoc(raw, ctx);
  const { item, sup, lines } = a;
  const supProducts = sup ? ctx.products.filter((p) => p.supplierId === sup.id) : [];
  const patch = (changes) => setPending((p) => p.map((x) => (x.id === item.id ? { ...normalizePending(x), ...changes } : x)));
  const patchLine = (id, changes) => patch({ lines: item.lines.map((l) => (l.id === id ? { ...l, ...changes } : l)) });
  const setProduct = (l, productId) => {
    const prod = ctx.products.find((p) => p.id === productId);
    const changes = { productId, match: productId ? "sure" : "new", updateBase: false };
    if (prod && l.priceFromBase) changes.price = String(prod.basePrice);
    if (prod && !(n2(l.price) > 0) && n2(prod.basePrice) > 0) { changes.price = String(prod.basePrice); changes.priceFromBase = true; }
    patchLine(l.id, changes);
  };
  const setSupplier = (supId) => patch({ supId, lines: item.lines.map((l) => ({ ...l, productId: "", match: "new", updateBase: false })) });
  const reject = () => { if (window.confirm("למחוק את התעודה הזו בלי לשמור?")) setPending((p) => p.filter((x) => x.id !== item.id)); };
  const small = { ...inputStyle, padding: "7px 9px" };

  return (
    <div className="nyh-card nyh-doc">
      <div className="nyh-doc-head">
        <div>
          <div className="nyh-card-title" style={{ margin: 0 }}>{DOC_LABEL[item.docType]} {item.docNum}</div>
          <div style={{ color: T.mute, fontSize: 13, marginTop: 2 }}>{sup ? sup.name : item.supName || "ספק לא מזוהה"}</div>
        </div>
        {a.clean
          ? <span className="nyh-pill" style={TONES.green}>הכול תקין</span>
          : <span className="nyh-pill" style={TONES.yellow}>{a.reviewLines > 0 ? `${a.reviewLines} שורות לבדיקה` : "לבדיקה"}</span>}
      </div>

      {a.docFlags.length > 0 && <div className="nyh-flags" style={{ marginBottom: 12 }}>{a.docFlags.map((f) => <Flag key={f.k} f={f} />)}</div>}
      <DocPages ids={item.pages} />

      <div className="nyh-doc-fields">
        <label><span>ספק</span>
          <select value={sup ? sup.id : ""} onChange={(e) => setSupplier(e.target.value)} style={small}>
            <option value="">ספק חדש</option>
            {ctx.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {!sup && <label><span>שם הספק החדש</span><input value={item.supName || ""} onChange={(e) => patch({ supName: e.target.value })} style={small} /></label>}
        <label><span>סוג</span>
          <select value={item.docType} onChange={(e) => patch({ docType: e.target.value })} style={small}>
            <option value="invoice">חשבונית</option>
            <option value="delivery">תעודת משלוח</option>
          </select>
        </label>
        <label><span>מספר</span><input value={item.docNum || ""} onChange={(e) => patch({ docNum: e.target.value })} style={small} /></label>
        <label><span>תאריך</span><input type="date" value={item.date || ""} onChange={(e) => patch({ date: e.target.value })} style={small} /></label>
      </div>

      <div className="nyh-dl nyh-dl-head"><span>מוצר במערכת</span><span>כמות</span><span>מחיר ליחידה</span><span>סה״כ</span></div>
      {lines.map(({ l, prod, base, diff, flags, sum }) => (
        <div key={l.id} className="nyh-dl">
          <div className="nyh-dl-main">
            <div className="nyh-dl-name">{l.name}{l.sku ? <small> מק״ט {l.sku}</small> : null}</div>
            <select value={prod ? prod.id : ""} onChange={(e) => setProduct(l, e.target.value)} style={small} aria-label="שיוך למוצר במערכת">
              <option value="">מוצר חדש</option>
              {supProducts.map((p) => <option key={p.id} value={p.id}>{p.name} · ₪{fmt(p.basePrice)}</option>)}
            </select>
            {!prod && <input value={l.newName ?? l.name} onChange={(e) => patchLine(l.id, { newName: e.target.value })} style={{ ...small, marginTop: 6 }} aria-label="שם המוצר החדש" />}
          </div>
          <label><span>כמות</span><input type="number" inputMode="decimal" value={l.qty} onChange={(e) => patchLine(l.id, { qty: e.target.value })} style={small} /></label>
          <label><span>מחיר</span><input type="number" inputMode="decimal" value={l.price} onChange={(e) => patchLine(l.id, { price: e.target.value, priceFromBase: false })} style={small} /></label>
          <div className="nyh-dl-sum">₪{fmt(sum)}</div>
          {(flags.length > 0 || (prod && Math.abs(diff) > 0.05)) && (
            <div className="nyh-flags nyh-dl-flags">
              {flags.map((f) => <Flag key={f.k} f={f} />)}
              {prod && base > 0 && Math.abs(diff) > 0.05 && !l.priceFromBase && (
                <label className="nyh-check">
                  <input type="checkbox" checked={!!l.updateBase} onChange={(e) => patchLine(l.id, { updateBase: e.target.checked })} />
                  עדכן מחיר בסיס מ-₪{fmt(base)} ל-₪{fmt(l.price)}
                </label>
              )}
            </div>
          )}
        </div>
      ))}

      <div className="nyh-doc-foot">
        <div>
          <div style={{ fontSize: 13, color: T.mute }}>סה״כ לפני מע״מ</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>₪{fmt(a.sum)}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="nyh-ghost" onClick={reject}>מחק</button>
          <button type="button" className="nyh-btn" disabled={a.blocked} style={a.blocked ? { opacity: 0.45, cursor: "not-allowed" } : {}} onClick={() => approveDoc(item, { ...ctx, setPending })}>אשר ושמור</button>
        </div>
      </div>
      {a.blocked && <div style={{ color: "#B4433B", fontSize: 13, marginTop: 8 }}>כדי לאשר צריך כמות ומחיר בכל שורה.</div>}
    </div>
  );
}

function DocIntake({ suppliers, products, invoices, deliveries, pending, setPending, onReview }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastId, setLastId] = useState(null);
  const previews = useRef([]);
  const addFiles = (list) => {
    const picked = Array.from(list || []).filter((f) => f && (String(f.type).startsWith("image/") || f.type === "application/pdf"));
    if (picked.length === 0) return;
    setError(""); setLastId(null);
    setFiles((prev) => [...prev, ...picked.map((file) => ({ file, url: file.type === "application/pdf" ? "" : URL.createObjectURL(file) }))].slice(0, 4));
  };
  const [dragging, setDragging] = useState(false);
  const adder = useRef(addFiles);
  adder.current = addFiles;
  // הדבקה מהלוח (Ctrl+V), למשל תמונה שהועתקה מווטסאפ
  useEffect(() => {
    const onPaste = (e) => {
      const list = Array.from((e.clipboardData && e.clipboardData.files) || []);
      if (list.length > 0) { e.preventDefault(); adder.current(list); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);
  const dropProps = {
    onDragOver: (e) => { e.preventDefault(); if (!busy) setDragging(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); },
    onDrop: (e) => { e.preventDefault(); setDragging(false); if (!busy) addFiles(e.dataTransfer.files); },
  };
  useEffect(() => { previews.current = files; }, [files]);
  useEffect(() => () => { previews.current.forEach((f) => f.url && URL.revokeObjectURL(f.url)); }, []);
  const read = async () => {
    setBusy(true); setError("");
    try {
      const item = await readSupplierDoc(files.map((f) => f.file), { suppliers, products });
      setPending((p) => [...p, item]);
      setLastId(item.id);
      setFiles([]);
    } catch (e) {
      setError(e.message || "הקריאה נכשלה");
    }
    setBusy(false);
  };
  const last = lastId ? pending.find((p) => p.id === lastId) : null;
  const a = last ? analyzeDoc(last, { suppliers, products, invoices, deliveries, pending }) : null;
  const waiting = pending.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 720 }}>
      <div className={"nyh-card nyh-drop" + (dragging ? " is-over" : "")} {...dropProps}>
        <div className="nyh-card-title">צילום תעודה מספק</div>
        <div style={{ color: T.mute, fontSize: 14, marginBottom: 14 }}>חשבונית או תעודת משלוח, תעודה אחת בכל פעם. אם יש לה כמה עמודים, הוסף את כולם לפני הקריאה.</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label className="nyh-btn" style={{ cursor: "pointer", opacity: busy ? 0.5 : 1 }}>
            צלם עכשיו
            <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} disabled={busy} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </label>
          <label className="nyh-ghost" style={{ cursor: "pointer", opacity: busy ? 0.5 : 1 }}>
            בחר מהגלריה או קובץ
            <input type="file" accept="image/*,application/pdf" multiple style={{ display: "none" }} disabled={busy} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
        <div className="nyh-drop-hint">{dragging ? "שחרר כאן כדי להוסיף" : "במחשב אפשר גם לגרור לכאן תמונה מווטסאפ, או להדביק עם Ctrl+V"}</div>

        {files.length > 0 && (
          <>
            <div className="nyh-pages" style={{ marginTop: 16 }}>
              {files.map((f, i) => (
                <div key={i} className="nyh-page-pick">
                  {f.url ? <img src={f.url} alt={`עמוד ${i + 1}`} /> : <div className="nyh-page-pdf">PDF</div>}
                  {!busy && <button type="button" onClick={() => setFiles((p) => p.filter((_, k) => k !== i))} aria-label={`הסר את עמוד ${i + 1}`}>×</button>}
                </div>
              ))}
            </div>
            <button type="button" className="nyh-btn" style={{ marginTop: 14, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={read}>
              {busy ? "קורא את התעודה, כחצי דקה" : files.length > 1 ? `קרא את התעודה (${files.length} עמודים)` : "קרא את התעודה"}
            </button>
          </>
        )}
        {error && <div style={{ ...TONES.red, borderRadius: 8, padding: "10px 12px", marginTop: 14, fontSize: 14 }}>הקריאה נכשלה: {error}</div>}
      </div>

      {a && (
        <div className="nyh-card">
          <div className="nyh-doc-head">
            <div>
              <div className="nyh-card-title" style={{ margin: 0 }}>נקלט: {DOC_LABEL[a.item.docType]} {a.item.docNum}</div>
              <div style={{ color: T.mute, fontSize: 13, marginTop: 2 }}>{a.sup ? a.sup.name : a.item.supName || "ספק לא מזוהה"} · {a.item.date}</div>
            </div>
            <span className="nyh-pill" style={a.clean ? TONES.green : TONES.yellow}>{a.clean ? "הכול תקין" : "יש מה לבדוק"}</span>
          </div>
          <div style={{ fontSize: 15, marginBottom: 10 }}>{a.lines.length === 1 ? "שורה אחת" : `${a.lines.length} שורות`}, ₪{fmt(a.sum)} לפני מע״מ. ממתין לאישור.</div>
          <div className="nyh-flags">
            {a.docFlags.map((f) => <Flag key={f.k} f={f} />)}
            {a.lines.flatMap((x) => x.flags.filter((f) => f.k !== "base").map((f) => <Flag key={x.l.id + f.k} f={{ ...f, t: `${x.l.name}: ${f.t}` }} />))}
          </div>
        </div>
      )}

      {onReview && waiting > 0 && (
        <button type="button" className="nyh-ghost" style={{ alignSelf: "flex-start" }} onClick={onReview}>
          {waiting === 1 ? "תעודה אחת ממתינה לאישור" : `${waiting} תעודות ממתינות לאישור`}, מעבר לבדיקה
        </button>
      )}
    </div>
  );
}

function Notifications({ pending, setPending, suppliers, products, invoices, setInvoices, deliveries = [], setDeliveries, setSuppliers, setProducts, settings, setSettings }) {
  const priceAlerts = getPriceAlerts(invoices, products, settings);
  const dismiss = (keys) => setSettings((prev) => ({ ...prev, dismissedAlerts: [...new Set([...((prev && prev.dismissedAlerts) || []), ...keys])] }));
  const ctx = { suppliers, products, invoices, deliveries, pending, setSuppliers, setProducts, setInvoices, setDeliveries };
  const cleanDocs = pending.filter((raw) => { const a = analyzeDoc(raw, ctx); return a.clean && !a.blocked; });
  const approveClean = () => cleanDocs.forEach((raw) => approveDoc(raw, { ...ctx, setPending }));

  if (pending.length === 0 && priceAlerts.length === 0) {
    return (
      <Card title="אין התראות פתוחות">
        <div style={{ color: T.mute, padding: "8px 0 4px" }}>תעודות שמחכות לאישור וחריגות מחיר יופיעו כאן.</div>
      </Card>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {pending.length > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{pending.length === 1 ? "תעודה אחת מחכה לאישור" : `${pending.length} תעודות מחכות לאישור`}</div>
          {cleanDocs.length > 1 && <button type="button" className="nyh-ghost" onClick={approveClean}>אשר את {cleanDocs.length} התקינות</button>}
        </div>
      )}

      {pending.map((raw) => <PendingDoc key={raw.id} raw={raw} ctx={ctx} setPending={setPending} />)}

      {priceAlerts.length > 0 && (
        <div className="nyh-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div className="nyh-card-title" style={{ margin: 0 }}>חריגות מחיר ({priceAlerts.length})</div>
            {priceAlerts.length > 1 && (
              <button className="nyh-ghost" onClick={() => { if (window.confirm(`להסיר את כל ${priceAlerts.length} ההתראות?`)) dismiss(priceAlerts.map(alertKey)); }}>הסר הכול</button>
            )}
          </div>
          <div style={{ color: T.mute, fontSize: 13, marginBottom: 10 }}>פריטים שנקנו ביותר מ-5% מעל מחיר הבסיס. התראה שהוסרה לא חוזרת.</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><Th>תאריך</Th><Th>ספק</Th><Th>פריט</Th><Th>מחיר בסיס</Th><Th>מחיר בחשבונית</Th><Th>חריגה</Th><Th></Th></tr></thead>
            <tbody>
              {priceAlerts.map((a) => (
                <tr key={alertKey(a)} style={{ borderBottom: `1px solid ${T.line}` }}>
                  <Td>{a.inv.date}</Td>
                  <Td>{suppliers.find((s) => s.id === a.inv.supplierId)?.name || "—"}</Td>
                  <Td style={{ fontWeight: 600 }}>{a.prod.name}</Td>
                  <Td>₪{fmt(a.prod.basePrice)}</Td>
                  <Td>₪{fmt(a.item.price)}</Td>
                  <Td><span className="nyh-pill" style={{ background: T.redBg, color: "#B4433B" }}>+{a.diff.toFixed(1)}%</span></Td>
                  <Td style={{ textAlign: "left" }}><button className="nyh-ghost" onClick={() => dismiss([alertKey(a)])}>הסר</button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CashDeposits({ cashDeposits, setCashDeposits, sales, employees = [] }) {
  const [form, setForm] = useState({ date: today(), amount: "", bankAmount: "", note: "" });
  const [editId, setEditId] = useState(null);
  const [editVals, setEditVals] = useState({});
  const [salaryForm, setSalaryForm] = useState({ date: today(), employeeId: "", amount: "", note: "" });
  const [showSalary, setShowSalary] = useState(false);

  const nowD = new Date();
  const currentMonth = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const monthKey = selectedMonth;

  const addDeposit = () => {
    if (!form.amount) return alert("נא להזין סכום");
    setCashDeposits(p => [...p, { id: Date.now().toString(), type: "deposit", ...form }]);
    setForm({ date: today(), amount: "", bankAmount: "", note: "" });
  };

  const addSalary = () => {
    if (!salaryForm.amount || !salaryForm.employeeId) return alert("נא לבחור עובד ולהזין סכום");
    const emp = employees.find(e => e.id === salaryForm.employeeId);
    setCashDeposits(p => [...p, {
      id: Date.now().toString(),
      type: "salary",
      date: salaryForm.date,
      amount: salaryForm.amount,
      employeeId: salaryForm.employeeId,
      employeeName: emp?.name || "",
      note: salaryForm.note || `משכורת — ${emp?.name}`
    }]);
    setSalaryForm({ date: today(), employeeId: "", amount: "", note: "" });
    setShowSalary(false);
  };

  const deleteDeposit = (id) => setCashDeposits(p => p.filter(d => d.id !== id));

  const saveEdit = (id) => {
    setCashDeposits(p => p.map(d => d.id === id ? { ...d, ...editVals } : d));
    setEditId(null);
  };

  // Monthly stats — הוצא/הופקד רק החודש
  const monthDeposits = cashDeposits.filter(d => d.date?.startsWith(monthKey));
  const monthSalaries = monthDeposits.filter(d => d.type === "salary");
  const monthCashOps = monthDeposits.filter(d => d.type !== "salary");
  const totalWithdrawn = monthCashOps.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
  const totalDeposited = monthCashOps.reduce((a, d) => a + parseFloat(d.bankAmount || 0), 0);
  const totalSalaries = monthSalaries.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
  const pendingDeposit = Math.max(0, totalWithdrawn - totalSalaries - totalDeposited);
  const gap = totalDeposited - (totalWithdrawn - totalSalaries);

  // צבר כולל — כל הזמנים (מה שלא הופקד מתגלגל)
  const allOps = cashDeposits.filter(d => d.type !== "salary");
  const allSalaries = cashDeposits.filter(d => d.type === "salary").reduce((a, d) => a + parseFloat(d.amount || 0), 0);
  const allWithdrawn = allOps.reduce((a, d) => a + parseFloat(d.amount || 0), 0);
  const allDeposited = allOps.reduce((a, d) => a + parseFloat(d.bankAmount || 0), 0);
  const cumulativePending = Math.max(0, allWithdrawn - allSalaries - allDeposited);

  const sortedDeposits = [...cashDeposits].sort((a, b) => b.date?.localeCompare(a.date));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
        <KpiCard label="💵 סה״כ הוצא מהקופה החודש" value={`₪${fmt(totalWithdrawn)}`} accent="#2E9E6B" />
        <KpiCard label="🏦 סה״כ הופקד בבנק החודש" value={`₪${fmt(totalDeposited)}`} accent="#2E9E6B" />
        <KpiCard label="⏳ ממתין להפקדה (צבר)" value={`₪${fmt(cumulativePending)}`} accent={cumulativePending > 0 ? "#B8862B" : "#2E9E6B"} sub="כולל חודשים קודמים" />
        <KpiCard label="👷 משכורות ששולמו" value={`₪${fmt(totalSalaries)}`} accent="#9A6FB8" sub={`${monthSalaries.length} תשלומים`} />
        <KpiCard
          label="📊 הפרש: הופקד vs. הוצא"
          accent={Math.abs(gap) < 5 ? "#2E9E6B" : gap < 0 ? "#D9645C" : "#B8862B"}
          value={
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: Math.abs(gap) < 5 ? "#2E9E6B" : gap < 0 ? "#D9645C" : "#B8862B" }}>
                {gap >= 0 ? "+" : ""}₪{fmt(gap)}
              </div>
              <div style={{ fontSize: 11, color: "#5F6B66", marginTop: 2 }}>
                {Math.abs(gap) < 5 ? "✓ כל הכסף הגיע לבנק" : gap < 0 ? "⚠ חסר בבנק" : "⚠ הופקד יותר מהוצא"}
              </div>
            </div>
          }
          raw
        />
      </div>

      {/* Salary form */}
      <Card title="👷 תשלום משכורת במזומן">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showSalary ? 14 : 0 }}>
          <div style={{ fontSize: 13, color: "#5F6B66" }}>רשום תשלום משכורת שניתן במזומן לעובד</div>
          <Btn onClick={() => setShowSalary(!showSalary)} style={{ background: showSalary ? "#93A09A" : "#9A6FB8" }}>{showSalary ? "✕ סגור" : "+ תשלום משכורת"}</Btn>
        </div>
        {showSalary && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: 1, minWidth: 130 }}>
              <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>תאריך</div>
              <input type="date" value={salaryForm.date} onChange={e => setSalaryForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
            </div>
            <div style={{ flex: 2, minWidth: 150 }}>
              <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>עובד</div>
              <select value={salaryForm.employeeId} onChange={e => setSalaryForm(f => ({ ...f, employeeId: e.target.value }))} style={inputStyle}>
                <option value="">— בחר עובד —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 110 }}>
              <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>סכום ₪</div>
              <input type="number" value={salaryForm.amount} onChange={e => setSalaryForm(f => ({ ...f, amount: e.target.value }))} placeholder="5000" style={inputStyle} />
            </div>
            <div style={{ flex: 2, minWidth: 150 }}>
              <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>הערה (אופציונלי)</div>
              <input value={salaryForm.note} onChange={e => setSalaryForm(f => ({ ...f, note: e.target.value }))} placeholder="משכורת אפריל..." style={inputStyle} />
            </div>
            <Btn onClick={addSalary} style={{ background: "#9A6FB8" }}>💾 שמור</Btn>
          </div>
        )}
        {/* Salary history */}
        {monthSalaries.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 12, color: "#9A6FB8", fontWeight: 700, marginBottom: 8 }}>תשלומי משכורת החודש</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ borderBottom: "1px solid #E3E9E5", color: "#5F6B66" }}><Th>תאריך</Th><Th>עובד</Th><Th>סכום</Th><Th>הערה</Th><Th></Th></tr></thead>
              <tbody>
                {monthSalaries.map(d => (
                  <tr key={d.id} style={{ borderBottom: "1px solid #F1F6F3" }}>
                    <Td style={{ color: "#5F6B66" }}>{d.date}</Td>
                    <Td style={{ fontWeight: 700 }}>{d.employeeName || "—"}</Td>
                    <Td style={{ color: "#9A6FB8", fontWeight: 700 }}>₪{fmt(d.amount)}</Td>
                    <Td style={{ color: "#5F6B66" }}>{d.note || "—"}</Td>
                    <Td><button onClick={() => setCashDeposits(p => p.filter(x => x.id !== d.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button></Td>
                  </tr>
                ))}
                <tr style={{ borderTop: "2px solid #E3E9E5", fontWeight: 700 }}>
                  <Td colSpan={2} style={{ color: "#5F6B66" }}>סה״כ</Td>
                  <Td style={{ color: "#9A6FB8" }}>₪{fmt(totalSalaries)}</Td>
                  <Td colSpan={2}></Td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {/* Add form */}
      <Card title="💵 רישום הוצאת מזומן מהקופה">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 1, minWidth: 130 }}>
            <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>תאריך</div>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
          </div>
          <div style={{ flex: 1, minWidth: 120 }}>
            <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>💵 סכום שהוצא מהקופה ₪ *</div>
            <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" style={inputStyle} />
          </div>
          <div style={{ flex: 1, minWidth: 120 }}>
            <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>🏦 סכום שהגיע לבנק ₪</div>
            <input type="number" value={form.bankAmount} onChange={e => setForm(f => ({ ...f, bankAmount: e.target.value }))} placeholder="אם כבר הופקד" style={inputStyle} />
          </div>
          <div style={{ flex: 2, minWidth: 160 }}>
            <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 4 }}>הערה</div>
            <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="לדוגמה: עילי הפקיד" style={inputStyle} />
          </div>
          <Btn onClick={addDeposit} style={{ background: BRAND_DEEP, marginBottom: 1 }}>+ הוסף</Btn>
        </div>
      </Card>

      {/* Deposits list */}
      <Card title="📋 רשימת הוצאות והפקדות">
        {sortedDeposits.length === 0 && (
          <div style={{ color: "#5F6B66", fontSize: 13, padding: 20, textAlign: "center" }}>אין רשומות עדיין</div>
        )}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          {sortedDeposits.length > 0 && (
            <thead>
              <tr style={{ borderBottom: "1px solid #E3E9E5" }}>
                <Th>תאריך</Th>
                <Th>הוצא מהקופה</Th>
                <Th>הגיע לבנק</Th>
                <Th>הפרש</Th>
                <Th>סטטוס</Th>
                <Th>הערה</Th>
                <Th></Th>
              </tr>
            </thead>
          )}
          <tbody>
            {sortedDeposits.map(d => {
              const withdrawn = parseFloat(d.amount || 0);
              const banked = parseFloat(d.bankAmount || 0);
              const diff = banked > 0 ? banked - withdrawn : null;
              const isOk = diff !== null && Math.abs(diff) < 5;
              const isEdit = editId === d.id;

              return (
                <tr key={d.id} style={{ borderBottom: "1px solid #E3E9E5", background: isEdit ? "#F3FAF6" : "transparent" }}>
                  {isEdit ? (
                    <>
                      <Td><input type="date" value={editVals.date} onChange={e => setEditVals(p => ({ ...p, date: e.target.value }))} style={{ ...inputStyle, width: 130 }} /></Td>
                      <Td><input type="number" value={editVals.amount} onChange={e => setEditVals(p => ({ ...p, amount: e.target.value }))} style={{ ...inputStyle, width: 100 }} /></Td>
                      <Td><input type="number" value={editVals.bankAmount} onChange={e => setEditVals(p => ({ ...p, bankAmount: e.target.value }))} style={{ ...inputStyle, width: 100 }} /></Td>
                      <Td></Td>
                      <Td></Td>
                      <Td><input value={editVals.note} onChange={e => setEditVals(p => ({ ...p, note: e.target.value }))} style={{ ...inputStyle, width: 160 }} /></Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => saveEdit(d.id)} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>✓</button>
                          <button onClick={() => setEditId(null)} style={{ background: "#E3E9E5", color: "#5F6B66", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontSize: 12 }}>✕</button>
                        </div>
                      </Td>
                    </>
                  ) : (
                    <>
                      <Td style={{ color: "#5F6B66" }}>{d.date}</Td>
                      <Td style={{ fontWeight: 700, color: "#2E9E6B" }}>₪{fmt(withdrawn)}</Td>
                      <Td style={{ fontWeight: 700, color: banked > 0 ? "#2E9E6B" : "#93A09A" }}>
                        {banked > 0 ? `₪${fmt(banked)}` : "—"}
                      </Td>
                      <Td style={{ color: diff === null ? "#93A09A" : isOk ? "#2E9E6B" : "#D9645C", fontWeight: diff !== null ? 700 : 400 }}>
                        {diff === null ? "—" : `${diff >= 0 ? "+" : ""}₪${fmt(diff)}`}
                      </Td>
                      <Td>
                        {!d.bankAmount
                          ? <span style={{ background: "#FCF4D9", color: "#B8862B", border: "1px solid #B8862B", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>⏳ ממתין</span>
                          : isOk
                            ? <span style={{ background: "#E7F4EC", color: "#2E9E6B", border: "1px solid #2E9E6B", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>✓ תקין</span>
                            : <span style={{ background: "#FBECEA", color: "#D9645C", border: "1px solid #D9645C", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 700 }}>⚠ פער</span>
                        }
                      </Td>
                      <Td style={{ color: "#5F6B66" }}>{d.note || "—"}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => { setEditId(d.id); setEditVals({ date: d.date, amount: d.amount, bankAmount: d.bankAmount || "", note: d.note || "" }); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 13 }}>✏️</button>
                          <button onClick={() => deleteDeposit(d.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15 }}>×</button>
                        </div>
                      </Td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Settings({ settings, setSettings }) {
  const [form, setForm] = useState(settings);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, maxWidth: 700 }}>
      <Card title="🍔 סף פוד קוסט">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟢 ירוק — עד (%)</label>
            <input type="number" value={form.greenMax} onChange={(e) => setForm((f) => ({ ...f, greenMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟡 צהוב — עד (%)</label>
            <input type="number" value={form.yellowMax} onChange={(e) => setForm((f) => ({ ...f, yellowMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div style={{ color: "#5F6B66", fontSize: 12, background: "#ffffff", borderRadius: 8, padding: 10, border: "1px solid #E3E9E5" }}>
            🔴 אדום — מעל {form.yellowMax || "—"}%
          </div>
        </div>
      </Card>
      <Card title="👷 סף לייבור קוסט">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟢 ירוק — עד (%)</label>
            <input type="number" value={form.laborGreenMax} onChange={(e) => setForm((f) => ({ ...f, laborGreenMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟡 צהוב — עד (%)</label>
            <input type="number" value={form.laborYellowMax} onChange={(e) => setForm((f) => ({ ...f, laborYellowMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div style={{ color: "#5F6B66", fontSize: 12, background: "#ffffff", borderRadius: 8, padding: 10, border: "1px solid #E3E9E5" }}>
            🔴 אדום — מעל {form.laborYellowMax || "—"}%
          </div>
        </div>
      </Card>
      <Card title="🏢 סף הוצאות הנהלה וכלליות">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟢 ירוק — עד (%)</label>
            <input type="number" value={form.expenseGreenMax ?? 20} onChange={(e) => setForm((f) => ({ ...f, expenseGreenMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div>
            <label style={{ color: "#5F6B66", fontSize: 13, display: "block", marginBottom: 4 }}>🟡 צהוב — עד (%)</label>
            <input type="number" value={form.expenseYellowMax ?? 28} onChange={(e) => setForm((f) => ({ ...f, expenseYellowMax: parseFloat(e.target.value) }))} style={inputStyle} />
          </div>
          <div style={{ color: "#5F6B66", fontSize: 12, background: "#ffffff", borderRadius: 8, padding: 10, border: "1px solid #E3E9E5" }}>
            🔴 אדום — מעל {form.expenseYellowMax ?? 28}%
          </div>
        </div>
      </Card>
      <div style={{ gridColumn: "1 / -1" }}>
        <Btn onClick={() => setSettings(form)} style={{ background: "#2E9E6B" }}>💾 שמור הגדרות</Btn>
      </div>
      </div>
    </div>
  );
}

const VAT = 1.18;
const COMMISSION_WOLT = 0.27;
const COMMISSION_TAPRIT = 0.10;
const COMMISSION_MISHLOCHA = 0.15;

const FIXED_EXPENSE_CATEGORIES = ["שכירות", "ארנונה", "חשמל", "מים", "גז", "טלפון/אינטרנט", "ביטוח", "דמי זכיינות", "שיווק/פרסום", "תחזוקה", "ניקיון", "הנהלת חשבונות", "אחר"];

function PnL({ sales, invoices, hours, employees, expenses, deliveries, fixedExpenses, setFixedExpenses, pettyCash = [] }) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [showFixedForm, setShowFixedForm] = useState(false);
  const [fixedForm, setFixedForm] = useState({ category: "שכירות", description: "", amount: "" });
  const [editFixedId, setEditFixedId] = useState(null);
  const [editFixedVals, setEditFixedVals] = useState({});
  const [simMode, setSimMode] = useState(false);
  const [sim, setSim] = useState({ kupa: "", wolt: "", cogs: "", labor: "", otherExpenses: "" });

  // ── נתוני חודש ──
  const monthSales = sales.filter(s => s.date?.startsWith(selectedMonth));
  const monthInvoices = invoices.filter(i => i.date?.startsWith(selectedMonth));
  const monthHours = hours.filter(h => h.date?.startsWith(selectedMonth));
  const monthExpenses = expenses.filter(e => e.date?.startsWith(selectedMonth));
  const monthDeliveries = deliveries.filter(d => d.date?.startsWith(selectedMonth));

  // ── הכנסות נטו (ללא מע"מ, אחרי עמלות) ──
  const grossKupa = monthSales.reduce((a, s) => a + parseFloat(s.kupa || 0), 0);
  const grossWolt = monthSales.reduce((a, s) => a + parseFloat(s.wolt || 0), 0);
  const grossTaprit = monthSales.reduce((a, s) => a + parseFloat(s.taprit || 0), 0);
  const grossMishlocha = monthSales.reduce((a, s) => a + parseFloat(s.mishlocha || 0), 0);
  const grossRegularKupa = grossKupa - grossTaprit - grossMishlocha;

  const netRegularKupa = grossRegularKupa / VAT;
  const netTaprit = (grossTaprit * (1 - COMMISSION_TAPRIT)) / VAT;
  const netMishlocha = (grossMishlocha * (1 - COMMISSION_MISHLOCHA)) / VAT;
  const netWolt = (grossWolt * (1 - COMMISSION_WOLT)) / VAT;
  const totalRevenue = netRegularKupa + netTaprit + netMishlocha + netWolt;

  const commissionWoltAmount = grossWolt * COMMISSION_WOLT / VAT;
  const commissionTapritAmount = grossTaprit * COMMISSION_TAPRIT / VAT;
  const commissionMishlochAmount = grossMishlocha * COMMISSION_MISHLOCHA / VAT;
  const totalCommissions = commissionWoltAmount + commissionTapritAmount + commissionMishlochAmount;

  // ── עלות מכר (פוד קוסט) ──
  // חשבוניות + תעודות ספקים ללא חשבונית
  const invoiceSupplierIds = new Set(monthInvoices.map(i => i.supplierId));
  const deliveryCost = monthDeliveries
    .filter(d => !invoiceSupplierIds.has(d.supplierId))
    .reduce((a, d) => a + parseFloat(d.total || 0), 0);
  const invoiceCost = monthInvoices.reduce((a, i) => a + parseFloat(i.total || 0), 0);
  const pettyCashMonth = (pettyCash || []).filter(p => p.date?.startsWith(selectedMonth));
  const pettyCashNet = pettyCashMonth.reduce((a, p) => a + (p.amountNet || 0), 0);
  const totalCOGS = invoiceCost + deliveryCost + pettyCashNet;
  const grossProfit = totalRevenue - totalCOGS;
  const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue * 100).toFixed(1) : 0;

  // ── הוצאות תפעול ──
  const isCurrentMonthPnL = selectedMonth === `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}`;
  const franchiseCostPnL = (() => {
    const now = new Date();
    const year = parseInt(selectedMonth.split("-")[0]);
    const month = parseInt(selectedMonth.split("-")[1]) - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysPassed = isCurrentMonthPnL ? now.getDate() : daysInMonth;
    const ratio = daysPassed / daysInMonth;
    return employees.filter(e => e.type === "franchise").reduce((a, e) => a + parseFloat(e.monthlyFee || 0) * (isCurrentMonthPnL ? ratio : 1), 0);
  })();
  const laborCost = monthHours.reduce((a, h) => {
    const emp = employees.find(e => e.id === h.employeeId);
    if (!emp || emp.type === "franchise") return a;
    return a + (parseFloat(h.hours) || 0) * (parseFloat(emp.hourlyRate) || 0) * 1.125;
  }, 0) + franchiseCostPnL;

  const variableExpenses = monthExpenses.reduce((a, e) => a + parseFloat(e.amount || 0), 0);
  const totalFixed = fixedExpenses.reduce((a, e) => a + parseFloat(e.amount || 0), 0);
  const totalOperating = laborCost + variableExpenses + totalFixed;

  // ── רווח ──
  const operatingProfit = grossProfit - totalOperating;
  const operatingMargin = totalRevenue > 0 ? (operatingProfit / totalRevenue * 100).toFixed(1) : 0;

  // ── סימולציה — חישוב הכנסה נטו לפי קופה/וולט עם עמלות ומע"מ ──
  const simGrossKupa = sim.kupa ? parseFloat(sim.kupa) : grossKupa;
  const simGrossWolt = sim.wolt ? parseFloat(sim.wolt) : grossWolt;
  // בסימולציה — קופה ללא הפרדת תפריט/משלוחה (מחשב ממוצע)
  const simTapritRatio = grossKupa > 0 ? grossTaprit / grossKupa : 0;
  const simMishlochRatio = grossKupa > 0 ? grossMishlocha / grossKupa : 0;
  const simTaprit = simGrossKupa * simTapritRatio;
  const simMishlocha = simGrossKupa * simMishlochRatio;
  const simRegularKupa = simGrossKupa - simTaprit - simMishlocha;
  const simRevenue = (simRegularKupa / VAT) + (simTaprit * (1 - COMMISSION_TAPRIT) / VAT) + (simMishlocha * (1 - COMMISSION_MISHLOCHA) / VAT) + (simGrossWolt * (1 - COMMISSION_WOLT) / VAT);
  const simCOGS = sim.cogs ? parseFloat(sim.cogs) : totalCOGS;
  const simLabor = sim.labor ? parseFloat(sim.labor) : laborCost;
  const simOther = sim.otherExpenses ? parseFloat(sim.otherExpenses) : variableExpenses;
  const simGrossProfit = simRevenue - simCOGS;
  const simOperating = simLabor + simOther + totalFixed;
  const simNetProfit = simGrossProfit - simOperating;
  const simGrossMargin = simRevenue > 0 ? (simGrossProfit / simRevenue * 100).toFixed(1) : 0;
  const simNetMargin = simRevenue > 0 ? (simNetProfit / simRevenue * 100).toFixed(1) : 0;

  const addFixed = () => {
    if (!fixedForm.amount) return;
    setFixedExpenses(p => [...p, { id: Date.now().toString(), ...fixedForm, amount: parseFloat(fixedForm.amount) }]);
    setFixedForm({ category: "שכירות", description: "", amount: "" });
    setShowFixedForm(false);
  };

  const Row = ({ label, amount, sub, bold, color, indent, border }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: `${border ? "10px" : "6px"} 16px`, borderTop: border ? "2px solid #E3E9E5" : "none", marginTop: border ? 4 : 0, background: bold ? "#F8FAF9" : "transparent", borderRadius: bold ? 8 : 0 }}>
      <span style={{ fontSize: indent ? 12 : 13, color: indent ? "#5F6B66" : "#1F2A26", fontWeight: bold ? 700 : 400, paddingRight: indent ? 16 : 0 }}>{label}{sub && <span style={{ fontSize: 11, color: "#93A09A", marginRight: 6 }}>{sub}</span>}</span>
      <span style={{ fontWeight: bold ? 800 : 500, fontSize: bold ? 15 : 13, color: color || (amount < 0 ? "#D9645C" : amount > 0 ? "#1F2A26" : "#93A09A") }}>
        {amount !== null ? `₪${fmt(Math.abs(amount))}` : "—"}
      </span>
    </div>
  );

  const pColor = (v) => v > 0 ? "#2E9E6B" : v < 0 ? "#C9524A" : "#93A09A";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Month selector + sim toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#fff", border: "1px solid #E3E9E5", borderRadius: 10, padding: "12px 16px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", flexWrap: "wrap" }}>
        <span style={{ fontWeight: 700, color: "#1F2A26" }}>📅 דו"ח לחודש:</span>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        <span style={{ fontSize: 12, color: "#93A09A" }}>נתונים כפי שהוזנו</span>
        <div style={{ marginRight: "auto" }}>
          <button onClick={() => setSimMode(!simMode)} style={{ padding: "7px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, fontFamily: "inherit", background: simMode ? "#9A6FB8" : "#F1F6F3", color: simMode ? "#fff" : "#46524D", boxShadow: simMode ? "0 2px 8px rgba(124,58,237,0.3)" : "none" }}>
            🔮 {simMode ? "סגור סימולציה" : "הפעל סימולציה"}
          </button>
        </div>
      </div>

      {/* Simulation inputs */}
      {simMode && (
        <div style={{ background: "#F5EFF9", border: "2px solid #7c3aed33", borderRadius: 12, padding: 16 }}>
          <div style={{ fontWeight: 800, color: "#9A6FB8", marginBottom: 12, fontSize: 14 }}>🔮 סימולציה — הזן צפי ידני</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            {[
              { key: "kupa", label: `💰 קופה צפויה ברוטו (₪)`, placeholder: fmt(grossKupa), hint: "כולל מע\"מ" },
              { key: "wolt", label: `📱 וולט צפוי ברוטו (₪)`, placeholder: fmt(grossWolt), hint: `אחרי עמלה ${(COMMISSION_WOLT*100).toFixed(0)}%` },
              { key: "cogs", label: "🛒 עלות מכר צפויה (₪)", placeholder: fmt(totalCOGS), hint: "לפני מע\"מ" },
              { key: "labor", label: "👷 עלות עבודה צפויה (₪)", placeholder: fmt(laborCost), hint: "כולל עלות מעביד" },
              { key: "otherExpenses", label: "🏢 הוצאות אחרות (₪)", placeholder: fmt(variableExpenses), hint: "משתנות" },
            ].map(({ key, label, placeholder, hint }) => (
              <div key={key}>
                <div style={{ fontSize: 11, color: "#9A6FB8", marginBottom: 2, fontWeight: 600 }}>{label}</div>
                {hint && <div style={{ fontSize: 10, color: "#93A09A", marginBottom: 4 }}>{hint}</div>}
                <input type="number" value={sim[key]} onChange={e => setSim(s => ({ ...s, [key]: e.target.value }))} placeholder={placeholder} style={{ ...inputStyle, borderColor: "#7c3aed44" }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        {[
          { label: "הכנסה נטו", actual: totalRevenue, sim: simRevenue, accent: "#4F7FBF", sub: "ללא מע״מ ואחרי עמלות" },
          { label: "רווח גולמי", actual: grossProfit, sim: simGrossProfit, accent: grossProfit > 0 ? "#2E9E6B" : "#C9524A", sub: `${grossMargin}% | צפי: ${simGrossMargin}%` },
          { label: "רווח נקי", actual: operatingProfit, sim: simNetProfit, accent: operatingProfit > 0 ? "#2E9E6B" : "#C9524A", sub: `${operatingMargin}% | צפי: ${simNetMargin}%` },
          { label: "פוד קוסט", actual: totalRevenue > 0 ? totalCOGS/totalRevenue*100 : 0, sim: simRevenue > 0 ? simCOGS/simRevenue*100 : 0, accent: "#2E9E6B", isPct: true },
        ].map(({ label, actual, sim: sv, accent, sub, isPct }) => (
          <div key={label} style={{ background: "#fff", border: "1px solid #E3E9E5", borderRadius: 12, padding: 14, borderTop: `3px solid ${accent}`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: 12, color: "#5F6B66", marginBottom: 6 }}>{label}</div>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
              <div>
                <div style={{ fontSize: 11, color: "#93A09A", marginBottom: 2 }}>אמת</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: accent }}>{isPct ? `${actual.toFixed(1)}%` : `₪${fmt(actual)}`}</div>
              </div>
              {simMode && (
                <>
                  <div style={{ color: "#E3E9E5", fontSize: 18, marginBottom: 2 }}>→</div>
                  <div>
                    <div style={{ fontSize: 11, color: "#9A6FB8", marginBottom: 2 }}>צפי</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#9A6FB8" }}>{isPct ? `${sv.toFixed(1)}%` : `₪${fmt(sv)}`}</div>
                  </div>
                </>
              )}
            </div>
            {sub && !simMode && <div style={{ fontSize: 11, color: "#93A09A", marginTop: 4 }}>{sub}</div>}
          </div>
        ))}
      </div>

      {/* P&L Statement */}
      <div style={{ background: "#fff", border: "1px solid #E3E9E5", borderRadius: 14, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>

        {/* Revenue section */}
        <div style={{ background: "linear-gradient(135deg, #0284c720, #0284c708)", padding: "12px 16px", fontWeight: 800, color: "#4F7FBF", fontSize: 14, borderBottom: "1px solid #E3E9E5" }}>💰 הכנסות</div>
        <Row label="קופה רגילה" amount={netRegularKupa} indent sub={`₪${fmt(grossRegularKupa)} ברוטו`} />
        <Row label={`תפריט (אחרי עמלה ${(COMMISSION_TAPRIT*100).toFixed(0)}%)`} amount={netTaprit} indent sub={`₪${fmt(grossTaprit)} ברוטו`} />
        <Row label={`משלוחה (אחרי עמלה ${(COMMISSION_MISHLOCHA*100).toFixed(0)}%)`} amount={netMishlocha} indent sub={`₪${fmt(grossMishlocha)} ברוטו`} />
        <Row label={`וולט (אחרי עמלה ${(COMMISSION_WOLT*100).toFixed(0)}%)`} amount={netWolt} indent sub={`₪${fmt(grossWolt)} ברוטו`} />
        <Row label="סה״כ עמלות שהופחתו" amount={-totalCommissions} indent color="#D9645C" />
        <div style={{ background: "#0284c710", padding: "8px 16px", display: "flex", justifyContent: "space-between", borderTop: "1px solid #0284c730" }}>
          <span style={{ fontWeight: 800, color: "#4F7FBF" }}>סה״כ הכנסה נטו</span>
          <span style={{ fontWeight: 900, color: "#4F7FBF", fontSize: 16 }}>₪{fmt(totalRevenue)}</span>
        </div>

        {/* COGS */}
        <div style={{ background: "#cc000015", padding: "12px 16px", fontWeight: 800, color: "#2E9E6B", fontSize: 14, borderTop: "1px solid #E3E9E5" }}>🛒 עלות מכר (פוד קוסט)</div>
        <Row label="חשבוניות ספקים" amount={invoiceCost} indent />
        {deliveryCost > 0 && <Row label="תעודות משלוח (ללא חשבונית)" amount={deliveryCost} indent />}
        {pettyCashNet > 0 && <Row label={`קופה קטנה (${pettyCashMonth.length} רכישות)`} amount={pettyCashNet} indent />}
        <div style={{ background: "#cc000010", padding: "8px 16px", display: "flex", justifyContent: "space-between", borderTop: "1px solid #cc000030" }}>
          <span style={{ fontWeight: 800, color: "#2E9E6B" }}>סה״כ עלות מכר</span>
          <span style={{ fontWeight: 900, color: "#2E9E6B", fontSize: 16 }}>₪{fmt(totalCOGS)}</span>
        </div>

        {/* Gross profit */}
        <div style={{ background: grossProfit > 0 ? "#E7F4EC" : "#FBECEA", padding: "12px 16px", display: "flex", justifyContent: "space-between", borderTop: "2px solid #E3E9E5" }}>
          <span style={{ fontWeight: 800, fontSize: 15, color: pColor(grossProfit) }}>📊 רווח גולמי</span>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontWeight: 900, fontSize: 20, color: pColor(grossProfit) }}>₪{fmt(grossProfit)}</div>
            <div style={{ fontSize: 12, color: "#5F6B66" }}>{grossMargin}% מהמחזור</div>
          </div>
        </div>

        {/* Operating expenses */}
        <div style={{ background: "#f59e0b15", padding: "12px 16px", fontWeight: 800, color: "#A87721", fontSize: 14, borderTop: "1px solid #E3E9E5" }}>👷 הוצאות תפעול</div>
        <Row label="עלות עבודה" amount={laborCost} indent sub={`${monthHours.reduce((a,h) => a+(parseFloat(h.hours)||0), 0).toFixed(1)} שעות`} />
        {variableExpenses > 0 && <Row label="הוצאות משתנות (שהוזנו)" amount={variableExpenses} indent />}

        {/* Fixed expenses */}
        <div style={{ padding: "6px 16px", background: "#FCF4D9", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F2DD95" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#A87721" }}>הוצאות קבועות</span>
          <button onClick={() => setShowFixedForm(!showFixedForm)} style={{ background: "none", border: "1px solid #A87721", color: "#A87721", borderRadius: 6, padding: "3px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "inherit" }}>+ הוסף/ערוך</button>
        </div>

        {showFixedForm && (
          <div style={{ padding: "10px 16px", background: "#FCF4D9", borderTop: "1px solid #F2DD95", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
            <select value={fixedForm.category} onChange={e => setFixedForm(f => ({ ...f, category: e.target.value }))} style={{ ...inputStyle, flex: 2, minWidth: 130 }}>
              {FIXED_EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <input value={fixedForm.description} onChange={e => setFixedForm(f => ({ ...f, description: e.target.value }))} placeholder="פירוט (אופציונלי)" style={{ ...inputStyle, flex: 2 }} />
            <input type="number" value={fixedForm.amount} onChange={e => setFixedForm(f => ({ ...f, amount: e.target.value }))} placeholder="סכום ₪" style={{ ...inputStyle, flex: 1, minWidth: 90 }} />
            <Btn onClick={addFixed} style={{ background: "#2E9E6B" }}>+ הוסף</Btn>
          </div>
        )}

        {fixedExpenses.map(e => (
          <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 16px 5px 32px", borderTop: "1px solid #F1F6F3" }}>
            {editFixedId === e.id ? (
              <>
                <div style={{ display: "flex", gap: 6, flex: 1 }}>
                  <select value={editFixedVals.category} onChange={ev => setEditFixedVals(v => ({ ...v, category: ev.target.value }))} style={{ ...inputStyle, fontSize: 12, flex: 2 }}>
                    {FIXED_EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <input value={editFixedVals.description || ""} onChange={ev => setEditFixedVals(v => ({ ...v, description: ev.target.value }))} style={{ ...inputStyle, fontSize: 12, flex: 2 }} />
                  <input type="number" value={editFixedVals.amount} onChange={ev => setEditFixedVals(v => ({ ...v, amount: ev.target.value }))} style={{ ...inputStyle, fontSize: 12, width: 90 }} />
                  <button onClick={() => { setFixedExpenses(p => p.map(x => x.id === e.id ? { ...x, ...editFixedVals, amount: parseFloat(editFixedVals.amount) } : x)); setEditFixedId(null); }} style={{ background: "#2E9E6B", color: "#fff", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>✓</button>
                  <button onClick={() => setEditFixedId(null)} style={{ background: "#E3E9E5", color: "#5F6B66", border: "none", borderRadius: 5, padding: "3px 8px", cursor: "pointer", fontSize: 12 }}>✕</button>
                </div>
              </>
            ) : (
              <>
                <span style={{ fontSize: 12, color: "#5F6B66" }}>{e.category}{e.description ? ` — ${e.description}` : ""}</span>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#1F2A26" }}>₪{fmt(e.amount)}</span>
                  <button onClick={() => { setEditFixedId(e.id); setEditFixedVals({ category: e.category, description: e.description || "", amount: String(e.amount) }); }} style={{ background: "none", border: "none", color: "#5F6B66", cursor: "pointer", fontSize: 12 }}>✏️</button>
                  <button onClick={() => setFixedExpenses(p => p.filter(x => x.id !== e.id))} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 14 }}>×</button>
                </div>
              </>
            )}
          </div>
        ))}
        {fixedExpenses.length === 0 && <div style={{ padding: "6px 32px", fontSize: 11, color: "#CCD6D0" }}>לא הוזנו הוצאות קבועות — הוסף שכירות, ארנונה וכו׳</div>}

        <div style={{ background: "#f59e0b10", padding: "8px 16px", display: "flex", justifyContent: "space-between", borderTop: "1px solid #F2DD95" }}>
          <span style={{ fontWeight: 800, color: "#A87721" }}>סה״כ הוצאות תפעול</span>
          <span style={{ fontWeight: 900, color: "#A87721", fontSize: 16 }}>₪{fmt(totalOperating)}</span>
        </div>

        {/* Operating profit */}
        <div style={{ background: operatingProfit > 0 ? "#E7F4EC" : "#FBECEA", padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px solid #E3E9E5" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: pColor(operatingProfit) }}>
              {operatingProfit > 0 ? "✅ רווח נקי" : "❌ הפסד"}
            </div>
            <div style={{ fontSize: 12, color: "#5F6B66", marginTop: 2 }}>{operatingMargin}% מהמחזור</div>
          </div>
          <div style={{ fontWeight: 900, fontSize: 28, color: pColor(operatingProfit) }}>
            {operatingProfit < 0 ? "-" : ""}₪{fmt(Math.abs(operatingProfit))}
          </div>
        </div>
      </div>

      {/* Missing data warning */}
      {(monthSales.length === 0 || (invoiceCost === 0 && deliveryCost === 0)) && (
        <div style={{ background: "#FCF4D9", border: "1px solid #F2DD95", borderRadius: 10, padding: "12px 16px", fontSize: 13, color: "#7A5B00" }}>
          ⚠️ {monthSales.length === 0 ? "אין נתוני מכירות לחודש זה. " : ""}
          {invoiceCost === 0 && deliveryCost === 0 ? "אין נתוני עלויות לחודש זה. " : ""}
          הדו"ח חלקי בלבד.
        </div>
      )}
    </div>
  );
}

const TASK_OWNERS = ["יניב", "אוהד", "עילי"];
const TASK_OWNER_COLORS = { "יניב": "#D9645C", "אוהד": "#4F7FBF", "עילי": "#2E9E6B" };

function Tasks({ tasks, setTasks }) {
  const [form, setForm] = useState({ title: "", owner: "יניב", note: "" });
  const [showForm, setShowForm] = useState(false);

  const addTask = () => {
    if (!form.title.trim()) return;
    setTasks(p => [...p, { id: Date.now().toString(), title: form.title.trim(), owner: form.owner, note: form.note.trim(), done: false, createdAt: today() }]);
    setForm({ title: "", owner: "יניב", note: "" });
    setShowForm(false);
  };

  const toggle = (id) => setTasks(p => p.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const del = (id) => setTasks(p => p.filter(t => t.id !== id));

  const open = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 13, color: "#5F6B66" }}>{open.length} משימות פתוחות | {done.length} הושלמו</div>
        <Btn onClick={() => setShowForm(!showForm)} style={showForm ? { background: "#666" } : {}}>{showForm ? "✕ סגור" : "+ משימה חדשה"}</Btn>
      </div>

      {showForm && (
        <Card title="משימה חדשה">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="תיאור המשימה *" style={inputStyle} onKeyDown={e => e.key === "Enter" && addTask()} autoFocus />
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: "#5F6B66", marginBottom: 4 }}>מיועד ל</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {TASK_OWNERS.map(o => (
                    <button key={o} onClick={() => setForm(f => ({ ...f, owner: o }))}
                      style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `2px solid ${form.owner === o ? TASK_OWNER_COLORS[o] : "#E3E9E5"}`, background: form.owner === o ? TASK_OWNER_COLORS[o] : "#fff", color: form.owner === o ? "#fff" : "#5F6B66", cursor: "pointer", fontWeight: 700, fontSize: 13, fontFamily: "inherit" }}>
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="הערה (אופציונלי)" style={inputStyle} />
            <Btn onClick={addTask} style={{ background: "#2E9E6B" }}>➕ הוסף משימה</Btn>
          </div>
        </Card>
      )}

      {/* Open tasks */}
      {TASK_OWNERS.map(owner => {
        const ownerTasks = open.filter(t => t.owner === owner);
        if (ownerTasks.length === 0) return null;
        const color = TASK_OWNER_COLORS[owner];
        return (
          <div key={owner} style={{ borderRadius: 12, overflow: "hidden", border: `1px solid ${color}33`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <div style={{ background: `${color}15`, padding: "10px 16px", fontWeight: 800, color, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ background: color, color: "#fff", borderRadius: 20, padding: "2px 10px", fontSize: 13 }}>{owner}</span>
              <span style={{ color: "#5F6B66", fontWeight: 400, fontSize: 12 }}>{ownerTasks.length} משימות</span>
            </div>
            <div style={{ background: "#fff", padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
              {ownerTasks.map(t => (
                <div key={t.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", borderRadius: 8, background: "#F8FAF9", border: "1px solid #E3E9E5" }}>
                  <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} style={{ marginTop: 2, width: 16, height: 16, cursor: "pointer", accentColor: color }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#1F2A26" }}>{t.title}</div>
                    {t.note && <div style={{ fontSize: 11, color: "#93A09A", marginTop: 2 }}>{t.note}</div>}
                    <div style={{ fontSize: 10, color: "#CCD6D0", marginTop: 2 }}>{t.createdAt}</div>
                  </div>
                  <button onClick={() => del(t.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 15, padding: 0 }}>×</button>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Done tasks */}
      {done.length > 0 && (
        <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #E3E9E5", opacity: 0.7 }}>
          <div style={{ background: "#F8FAF9", padding: "10px 16px", fontWeight: 700, color: "#93A09A", fontSize: 13 }}>✅ הושלמו ({done.length})</div>
          <div style={{ background: "#fff", padding: "8px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
            {done.map(t => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8 }}>
                <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} style={{ width: 16, height: 16, cursor: "pointer" }} />
                <span style={{ flex: 1, fontSize: 13, color: "#93A09A", textDecoration: "line-through" }}>{t.title}</span>
                <span style={{ fontSize: 11, background: `${TASK_OWNER_COLORS[t.owner]}22`, color: TASK_OWNER_COLORS[t.owner], borderRadius: 10, padding: "1px 8px", fontWeight: 700 }}>{t.owner}</span>
                <button onClick={() => del(t.id)} style={{ background: "none", border: "none", color: "#D9645C", cursor: "pointer", fontSize: 14 }}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <div style={{ textAlign: "center", color: "#93A09A", padding: 40, fontSize: 14 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>✅</div>
          אין משימות — הכל נקי!
        </div>
      )}
    </div>
  );
}

// בורר חודש בעברית: חצים לחודש הקודם והבא, ורשימה מהחודש הראשון של המערכת ועד החודש הנוכחי
const FIRST_MONTH = BRANCH_ID === "yavne" ? "2026-10" : "2026-01";
function MonthPicker({ value, onChange }) {
  const now = new Date();
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const label = (k) => { const [y, m] = k.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("he-IL", { month: "long", year: "numeric" }); };
  const shift = (k, by) => { const [y, m] = k.split("-").map(Number); return key(new Date(y, m - 1 + by, 1)); };
  const current = key(now);
  const options = [];
  for (let k = current; k >= FIRST_MONTH; k = shift(k, -1)) options.push(k);
  if (!options.includes(value)) options.push(value);
  return (
    <div className="nyh-mp">
      <button type="button" onClick={() => onChange(shift(value, -1))} disabled={value <= FIRST_MONTH} aria-label="החודש הקודם" title="החודש הקודם">›</button>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="בחירת חודש">
        {options.map((k) => <option key={k} value={k}>{label(k)}</option>)}
      </select>
      <button type="button" onClick={() => onChange(shift(value, 1))} disabled={value >= current} aria-label="החודש הבא" title="החודש הבא">‹</button>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="nyh-card">
      <div className="nyh-card-title">{title}</div>
      {children}
    </div>
  );
}

function KpiCard({ label, value, sub, accent, raw }) {
  return (
    <div className="nyh-kpi">
      <div className="nyh-kpi-label"><i style={{ background: accent }} />{label}</div>
      {raw ? <div style={{ marginTop: 8 }}>{value}</div> : <div className="nyh-kpi-value">{value}</div>}
      {sub && <div className="nyh-kpi-sub">{sub}</div>}
    </div>
  );
}

// מד מול יעד: מסילה בשלושה אזורים וסמן במקום שבו עומדים עכשיו
function Gauge({ label, value, green, yellow, children }) {
  const v = Number(value) || 0;
  const max = Math.max(yellow * 1.4, v * 1.08, 1);
  const at = (x) => Math.max(0, Math.min(100, (x / max) * 100));
  const state = v <= green ? 0 : v <= yellow ? 1 : 2;
  const pill = [
    { text: "תקין", color: "#1F7550", bg: T.greenBg },
    { text: "גבולי", color: "#8A6410", bg: T.yellowBg },
    { text: "גבוה", color: "#B4433B", bg: T.redBg },
  ][state];
  return (
    <div className="nyh-gauge">
      <div className="nyh-gauge-top">
        <span className="nyh-gauge-label">{label}</span>
        <span className="nyh-pill" style={{ background: pill.bg, color: pill.color }}>{pill.text}</span>
      </div>
      <div className="nyh-gauge-num">{v}<span>%</span></div>
      <div className="nyh-track" role="img" aria-label={`${label} ${v}%, יעד עד ${green}%`}>
        <i style={{ width: `${at(green)}%`, background: T.green }} />
        <i style={{ width: `${at(yellow) - at(green)}%`, background: T.yellow }} />
        <i style={{ background: T.red }} />
        <b style={{ insetInlineStart: `${at(v)}%` }} />
      </div>
      <div className="nyh-gauge-scale">יעד עד {green}%, גבולי עד {yellow}%</div>
      {children}
    </div>
  );
}

function Btn({ onClick, children, style = {} }) {
  return (
    <button className="nyh-btn" onClick={onClick} style={style}>
      {children}
    </button>
  );
}

function Th({ children, style = {} }) {
  return <th style={{ textAlign: "right", padding: "8px 10px", fontWeight: 600, fontSize: 12.5, color: T.mute, borderBottom: `2px solid ${T.line2}`, whiteSpace: "nowrap", ...style }}>{children}</th>;
}

function Td({ children, style = {}, colSpan }) {
  return <td colSpan={colSpan} style={{ padding: "9px 10px", fontSize: 14, ...style }}>{children}</td>;
}

const inputStyle = {
  background: "#ffffff", border: `1px solid ${T.line2}`, borderRadius: 8,
  color: T.ink, padding: "9px 12px", fontSize: 14,
  width: "100%", boxSizing: "border-box"
};

function today() {
  return new Date().toISOString().split("T")[0];
}
