"use strict";
/* Житло Прага: пошук, вікно квартири, лист, калькулятор. Дані лежать у flats.js (бот оновлює кожні 30 хвилин). */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "\u00a0"), K = n => num(n) + "\u00a0Kč";
const flat = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const BOT = "https://t.me/kvartyry_praha_bot?start=", CITY = { praha: "Прага", brno: "Брно", ostrava: "Острава" };
const [ID, PLACE, LAY, AREA, PRICE, PART, STREET, OWN, DEAL, SUS, SEEN, URL_, PETS, IMG, ZONE, LAT, LON, COST, SAME] = Array(19).keys();
const Z = SITE.zones, MED = SITE.med;                       // зона → [назва, місто, кількість]; типові ціни
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
const byId = new Map(FLATS.map(f => [f[ID], f]));
for (const f of FLATS) for (const x of f[SAME]) byId.set(x[0], f);
let favs = new Set(lsGet("zp_fav") || []);

/* ---- лічильник: без cookie, без імен. Адресу дає бот, коли він увімкнений ---- */
const me = Math.random().toString(36).slice(2, 12);
const hit = (e, x = "") => {
  if (!SITE.api || location.protocol === "file:" || lsGet("zp_skip")) return;
  const from = document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).host : "";
  fetch(SITE.api + "/s/hit", { method: "POST", mode: "no-cors", keepalive: true, credentials: "omit",
    body: JSON.stringify({ e, x: String(x).slice(0, 60), v: me, p: location.pathname.split("/").pop() || "index", r: from }) }).catch(() => { });
};
hit("view");
let alive = false; const t0 = Date.now();
const wake = () => { if (alive || Date.now() - t0 < 1500) return; alive = true; hit("live") };
for (const e of ["pointermove", "touchstart", "scroll", "keydown", "wheel"]) addEventListener(e, wake, { passive: true });
setInterval(() => document.hidden || !alive || hit("ping"), 40000);
const skipMe = () => { if (location.hash === "#ne-rahuvaty") { lsSet("zp_skip", 1); const a = $("#skip"); if (a) a.textContent = "Готово, цей браузер більше не рахуємо" } };
skipMe(); addEventListener("hashchange", skipMe);
document.addEventListener("click", ev => {
  const a = ev.target.closest("a[href]"); if (!a) return;
  if (a.href.startsWith("https://t.me/")) hit("bot", a.href.split("start=")[1] || "");
  else if (/sreality|bezrealitky/.test(a.href)) hit("orig");
});

const script = src => new Promise((ok, bad) => { const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = bad; document.head.append(e) });
window.PH = window.PH || {};
const pics = f => f[IMG] ? [f[IMG], ...(PH[f[ID]] || [])] : [];

/* ---- картка ---- */
const pic = (u, big) => !u ? "" : u.startsWith("s:") ? "https://" + u.slice(2).replace("/", ".sdn.cz/") + `?fl=res,${big ? "800,600" : "400,300"},3|shr,,20|jpg,80`
  : "https://api.bezrealitky.cz/media/cache/" + u.slice(2);
const orig = u => u.startsWith("s:") ? "https://www.sreality.cz/detail/pronajem/byt/" + u.slice(2) : "https://www.bezrealitky.cz/nemovitosti-byty-domy/" + u.slice(2);
const ago = t => { const h = (Date.now() - new Date(t)) / 36e5; return h < 24 ? "сьогодні" : h < 48 ? "вчора" : Math.floor(h / 24) + " дн. тому" };
const where = f => [f[STREET], f[PART]].filter(Boolean).join(", ") || (Z[f[ZONE]] || [])[0] || CITY[f[PLACE].split("-")[0]];
const zoneName = f => { const c = f[PLACE].split("-")[0], z = Z[f[ZONE]]; return c === "praha" ? (z ? z[0] : "Прага") : CITY[c] };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.400-7 10-7 10z"/></svg>';
const dup = f => { const n = f[SAME].length + 1; return n > 1 ? `<div class="dup">${n} ${n < 5 ? "оголошення" : "оголошень"} про таку квартиру</div>` : "" };
const card = f => `<article class="f" data-id="${E(f[ID])}"><button class="ph" type="button" data-open aria-label="Відкрити квартиру ${E(f[LAY])}, ${K(f[PRICE])}">${f[IMG]
  ? `<img src="${E(pic(f[IMG], devicePixelRatio > 1))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}</button>${f[SUS]
  ? '<span class="tag bad">Підозріло дешево</span>' : f[DEAL] ? `<span class="tag">−${f[DEAL]}% від ринку</span>` : ""}
<button class="fav" type="button" data-fav aria-pressed="${favs.has(f[ID])}" aria-label="Зберегти">${HEART}</button>
<div class="p"><b>${K(f[PRICE])}</b><span>${ago(f[SEEN])}</span></div><div class="t">${E(f[LAY])}${f[AREA] ? ` · ${f[AREA]} м²` : ""}${f[OWN] ? " · від власника" : ""}</div>
<div class="a">${E(where(f))}${f[PART] || !f[STREET] ? "" : ", " + E(zoneName(f))}</div>${dup(f)}<div class="g"><button type="button" data-open>Опис і фото</button><a href="${E(orig(f[URL_]))}" rel="nofollow noopener" target="_blank">Оголошення</a></div></article>`;
const ARR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const arrows = () => $$(".f[data-id]").forEach(c => {
  const f = byId.get(c.dataset.id); if (!f || c.dataset.n || pics(f).length < 2) return;
  c.dataset.n = 0; $(".ph", c).insertAdjacentHTML("afterend", `<button class="ar l" type="button" data-ph="-1" aria-label="Попереднє фото">${ARR}</button><button class="ar" type="button" data-ph="1" aria-label="Наступне фото">${ARR}</button><span class="dots">${pics(f).map((_, k) => `<i${k ? "" : ' class="on"'}></i>`).join("")}</span>`);
});
const flip = (c, d) => { const f = byId.get(c.dataset.id), p = pics(f), k = (+c.dataset.n + d + p.length) % p.length; c.dataset.n = k; let i = $(".ph img", c); if (!i) { i = new Image(); i.alt = ""; i.referrerPolicy = "no-referrer"; $(".ph", c).append(i) } i.src = pic(p[k], devicePixelRatio > 1); $$(".dots i", c).forEach((x, n) => x.classList.toggle("on", n === k)) };
document.addEventListener("error", e => { if (e.target.tagName === "IMG" && !e.target.closest(".thumbs")) e.target.remove() }, true);

/* ---- лист ---- */
function letter(o, f) {
  const m = !["one", "par1"].includes(o.who);
  const wh = f ? where(f) : "", room = f && /Кімната/.test(f[LAY]);
  const lay = f ? (f[LAY] === "Кімната" ? "" : " " + f[LAY]) : "";
  const cz = [f ? `zaujal mě Váš inzerát na pronájem ${room ? "pokoje" : "bytu" + lay}${wh ? ` (${wh})` : ""} za ${num(f[PRICE])} Kč měsíčně. Je ještě volný?` : "zaujal mě Váš inzerát na pronájem bytu. Je ještě volný?"];
  const uk = [f ? `мене зацікавило ваше оголошення про оренду ${room ? "кімнати" : "квартири" + lay}${wh ? ` (${wh})` : ""} за ${num(f[PRICE])} Kč на місяць. Чи ще вільна?` : "мене зацікавило ваше оголошення про оренду квартири. Чи ще вільна?"];
  const add = (a, b) => { cz.push(a); uk.push(b) };
  const WHO = {
    one: ["Bydlení hledám pro jednu osobu.", "Шукаю житло для себе одного чи однієї."], pair: ["Bydlení hledáme pro dva, jsme pár.", "Шукаємо житло для двох, ми пара."],
    fam1: ["Jsme rodina s jedním dítětem.", "Ми сім’я з однією дитиною."], fam2: ["Jsme rodina se dvěma dětmi.", "Ми сім’я з двома дітьми."], fam3: ["Jsme rodina se třemi dětmi.", "Ми сім’я з трьома дітьми."],
    par1: ["Budu bydlet s jedním dítětem.", "Житиму з однією дитиною."], two: ["Bydlet budeme dva dospělí.", "Житимемо двоє дорослих."], three: ["Bydlet budeme tři dospělí.", "Житимемо троє дорослих."], four: ["Bydlet budeme čtyři dospělí.", "Житимемо четверо дорослих."] };
  add(...(WHO[o.who] || WHO.one));
  if (o.job === "work") m ? add("Pracujeme a máme pravidelný příjem.", "Працюємо, маємо регулярний дохід.") : add("Pracuji a mám pravidelný příjem.", "Працюю, маю регулярний дохід.");
  if (o.job === "study") m ? add("Studujeme.", "Навчаємось.") : add("Studuji.", "Навчаюсь.");
  if (o.pets === "0") m ? add("Zvířata nemáme.", "Тварин не маємо.") : add("Zvířata nemám.", "Тварин не маю.");
  if (o.pets === "1") m ? add("Máme domácího mazlíčka.", "Маємо домашню тварину.") : add("Mám domácího mazlíčka.", "Маю домашню тварину.");
  if (o.docs) m ? add("Máme platné povolení k pobytu v ČR.", "Маємо дійсний дозвіл на перебування в Чехії.") : add("Mám platné povolení k pobytu v ČR.", "Маю дійсний дозвіл на перебування в Чехії.");
  if (o.when === "now") add(`Nastěhovat se ${m ? "můžeme" : "mohu"} ihned.`, `Заїхати ${m ? "можемо" : "можу"} одразу.`);
  if (o.when === "next" || (o.when === "date" && o.date)) { const t = new Date(), nx = new Date(t.getFullYear(), t.getMonth() + 1, 1), [y, mo, d] = o.when === "next" ? [nx.getFullYear(), nx.getMonth() + 1, 1] : o.date.split("-").map(Number); add(`Nastěhovat se ${m ? "můžeme" : "mohu"} od ${d}. ${mo}. ${y}.`, `Заїхати ${m ? "можемо" : "можу"} з ${String(d).padStart(2, "0")}.${String(mo).padStart(2, "0")}.${y}.`) }
  add(`Bylo by možné domluvit prohlídku? ${m ? "Můžeme" : "Mohu"} přijít, kdy se Vám to bude hodit.`, `Чи можна домовитися про перегляд? ${m ? "Можемо" : "Можу"} прийти, коли вам буде зручно.`);
  const nm = o.name.trim() ? "\n" + o.name.trim() : "";
  return ["Dobrý den,\n\n" + cz.join(" ") + "\n\nDěkuji a přeji hezký den" + nm, "Добрий день,\n\n" + uk.join(" ") + "\n\nДякую і гарного дня" + nm];
}
let seq = 0;
function letterUI(box, f) {
  const id = "l" + (++seq), s = Object.assign({ who: "one", job: "", pets: "", docs: false, when: "", date: "", name: "" }, lsGet("zp_ltr") || {});
  const opt = l => l.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  box.innerHTML = `<div class="ltr"><div class="g2"><label>Як тебе звати<input class="in" id="${id}n" autocomplete="given-name" maxlength="40" placeholder="Ім’я для підпису"></label>
<label>Хто житиме у квартирі<select id="${id}p">${opt([["one", "Тільки я"], ["pair", "Ми пара"], ["par1", "Я з дитиною"], ["fam1", "Сім’я, 1 дитина"], ["fam2", "Сім’я, 2 дітей"], ["fam3", "Сім’я, 3 дітей"], ["two", "2 дорослих (друзі, колеги)"], ["three", "3 дорослих"], ["four", "4 дорослих"]])}</select></label>
<label>Робота чи навчання<select id="${id}j">${opt([["", "Не писати про це"], ["work", "Працюю, є дохід"], ["study", "Навчаюсь"]])}</select></label>
<label>Домашні тварини<select id="${id}a">${opt([["", "Не писати про це"], ["0", "Тварин немає"], ["1", "Є тварина"]])}</select></label>
<label>Коли готові переїхати<select id="${id}w">${opt([["", "Не писати про це"], ["now", "Хоч зараз"], ["next", "З 1-го числа наступного місяця"], ["date", "Обрати дату"]])}</select><input class="in" type="date" id="${id}d" aria-label="Дата переїзду" hidden></label>
<label>Документи в Чехії<select id="${id}k">${opt([["", "Не писати про це"], ["1", "Є дозвіл на перебування"]])}</select></label></div>
<label class="lab" style="margin-top:20px" for="${id}t">Лист чеською. Текст можна правити прямо тут</label><textarea id="${id}t" lang="cs" spellcheck="false"></textarea>
<div class="act"><button class="btn" type="button" data-copy>Скопіювати</button><button class="btn o" type="button" data-re hidden>Зібрати заново</button>${f ? `<a class="btn o" href="${E(orig(f[URL_]))}" target="_blank" rel="nofollow noopener">Відкрити оголошення</a>` : ""}</div>
<p class="lab" style="margin-top:20px">Що тут написано</p><div class="uk"></div></div>`;
  const q = x => $("#" + id + x), ta = q("t"); let own = false;
  q("n").value = s.name; q("p").value = s.who; q("w").value = s.when; q("d").hidden = s.when !== "date"; q("j").value = s.job; q("a").value = s.pets; q("d").value = s.date; q("k").value = s.docs ? "1" : "";
  const read = () => ({ name: q("n").value, who: q("p").value, when: q("w").value, job: q("j").value, pets: q("a").value, date: q("d").value, docs: !!q("k").value });
  const make = () => { const [a, b] = letter(read(), f); ta.value = a; $(".uk", box).textContent = b; own = false; $("[data-re]", box).hidden = true };
  box.addEventListener("input", e => {
    if (e.target === ta) { own = true; $("[data-re]", box).hidden = false; $(".uk", box).textContent = "Текст змінено вручну. Щоб знову побачити переклад, натисни «Зібрати заново»."; return }
    q("d").hidden = q("w").value !== "date"; lsSet("zp_ltr", read()); if (!own) make();
  });
  $("[data-re]", box).addEventListener("click", make);
  $("[data-copy]", box).addEventListener("click", async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(ta.value) } catch { ta.select(); document.execCommand("copy") }
    b.textContent = "Скопійовано"; hit("letter"); setTimeout(() => b.textContent = "Скопіювати", 1800);
  });
  make();
}

/* ---- калькулятор заселення ---- */
function calcUI(box, f) {
  const id = "c" + (++seq);
  if (f) return costUI(box, f);
  box.innerHTML = `<div class="g2"><label>Оренда за місяць<input class="in" inputmode="numeric" id="${id}r" placeholder="наприклад 20 000"></label><label>Комунальні за місяць<input class="in" inputmode="numeric" id="${id}u" placeholder="наприклад 3 000"></label>
<label>Застава (kauce)<select id="${id}k"><option value="0">Немає</option><option value="1" selected>1 місяць</option><option value="2">2 місяці</option><option value="3">3 місяці</option></select></label>
<label>Комісія агентству<select id="${id}p"><option value="0">Немає</option><option value="0.5">Пів місяця</option><option value="1">1 місяць</option></select></label></div><div class="tot"><span></span><b></b></div><p class="m"></p>`;
  const q = x => $("#" + id + x), v = x => +q(x).value.replace(/\D/g, "") || 0;
  const run = () => {
    const r = v("r"), u = v("u"), k = +q("k").value * r, p = +q("p").value * r;
    $(".tot span", box).textContent = r ? "Разом у день заселення" : "Впиши оренду, і порахуємо суму";
    $(".tot b", box).textContent = r ? K(r + u + k + p) : "";
    $("p.m", box).textContent = r ? `Далі щомісяця: ${K(r + u)}.${k ? ` Заставу ${K(k)} повертають після виїзду, якщо все ціле.` : ""}` : "";
  };
  box.addEventListener("input", e => { if (e.target.inputMode === "numeric") { const n = e.target.value.replace(/\D/g, "").slice(0, 7); e.target.value = n ? num(+n) : "" } run() });
  run();
}

/* скільки на заселення саме в цю квартиру: беремо з оголошення, невідоме не вигадуємо */
function costUI(box, f) {
  const [fee, dep, com] = f[COST] || [0, 0, 0], id = "k" + (++seq), rent = f[PRICE];
  const row = (k, t, v, known, note) => `<label class="cr${known ? "" : " un"}"><span>${t}<small>${note}</small></span><input class="in" inputmode="numeric" id="${id}${k}" value="${v ? num(v) : ""}" placeholder="0"></label>`;
  box.innerHTML = `<div class="cost">${row("r", "Перший місяць оренди", rent, 1, "з оголошення")}
${row("u", "Комунальні за місяць", fee > 0 ? fee : 0, fee, fee < 0 ? "вже входять у ціну" : fee ? "з оголошення" : "не вказано, запитай власника")}
${row("k", "Застава, її повертають", dep, dep, dep ? "з оголошення" : "не вказано, часто 1–2 місяці оренди")}
${row("p", "Комісія агентству", com > 0 ? com : 0, com || f[OWN], com > 0 ? "з оголошення" : f[OWN] ? "здає власник, без комісії" : com ? "згадана в оголошенні, суму уточни" : "не вказано, часто 1 місяць оренди")}</div>
<div class="tot"><span></span><b></b></div><p class="m">Суми можна змінити, якщо власник назвав інші.</p>`;
  const v = k => +$("#" + id + k).value.replace(/\D/g, "") || 0, miss = [[fee, "u", "комунальні"], [dep, "k", "заставу"], [com > 0 || f[OWN] ? 1 : 0, "p", "комісію"]];
  const run = () => {
    const un = miss.filter(([ok, k]) => !ok && !v(k)).map(x => x[2]);
    $(".tot span", box).textContent = un.length ? `Щонайменше. Ще додай ${un.join(", ")}` : "Разом у день заселення"; $(".tot b", box).textContent = (un.length ? "від " : "") + K(v("r") + v("u") + v("k") + v("p"));
  };
  box.addEventListener("input", e => { const n = e.target.value.replace(/\D/g, "").slice(0, 7); e.target.value = n ? num(+n) : ""; run() }); run();
}

/* ---- вікно квартири ---- */
const dlg = $("#dlg");
function gallery(box, list) {
  if (!list.length) { box.innerHTML = '<div class="big"></div>'; return }
  let k = 0;
  box.innerHTML = `<div class="bigw"><img class="big" alt="" referrerpolicy="no-referrer">${list.length > 1 ? `<button class="ar l" type="button" data-d="-1" aria-label="Попереднє фото">${ARR}</button><button class="ar" type="button" data-d="1" aria-label="Наступне фото">${ARR}</button><span class="cnt"></span>` : ""}</div>${list.length > 1 ? `<div class="thumbs">${list.map((u, n) => `<button type="button" data-n="${n}" aria-label="Фото ${n + 1}"><img src="${E(pic(u))}" alt="" referrerpolicy="no-referrer"></button>`).join("")}</div>` : ""}`;
  const go = n => { k = (n + list.length) % list.length; $(".big", box).src = pic(list[k], 1); if ($(".cnt", box)) $(".cnt", box).textContent = `${k + 1} / ${list.length}`; $$(".thumbs button", box).forEach((b, i) => b.classList.toggle("on", i === k)) };
  box.onclick = e => { const a = e.target.closest("[data-d]"), t = e.target.closest("[data-n]"); if (a) go(k + +a.dataset.d); else if (t) go(+t.dataset.n) };
  let x0 = 0; const w = $(".bigw", box); w.ontouchstart = e => x0 = e.touches[0].clientX; w.ontouchend = e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40 && list.length > 1) go(k + (d < 0 ? 1 : -1)) };
  box.step = d => go(k + d); go(0);
}
addEventListener("keydown", e => { if (dlg.open && /^Arrow(Left|Right)$/.test(e.key) && !e.target.closest("input,select,textarea")) $(".gal", dlg)?.step?.(e.key === "ArrowLeft" ? -1 : 1) });
const pack = u => { u = u.startsWith("//") ? "https:" + u : u; let m = u.match(/^https:\/\/([a-z0-9-]+)\.sdn\.cz\/([^?]+)/); if (m) return "s:" + m[1] + "/" + m[2]; m = u.match(/^https:\/\/api\.bezrealitky\.cz\/media\/cache\/([^?]+)/); return m ? "b:" + m[1] : "" };
const seen = new Map();
let turn = 0;
async function more(f) {
  const my = ++turn, box = $("#dsc", dlg), link = `<a href="${E(orig(f[URL_]))}" target="_blank" rel="nofollow noopener">Відкрити оголошення</a>`;
  let d = seen.get(f[ID]);
  try {
    if (!d) {
      if (!SITE.api) throw 0;
      const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
      const r = await fetch(SITE.api + "/s/flat?id=" + encodeURIComponent(f[ID]), { signal: c.signal, credentials: "omit" }); clearTimeout(t);
      if (!r.ok) throw 0; d = await r.json(); if (d.tr) seen.set(f[ID], d);
    }
  } catch { d = null }
  if (my !== turn || !dlg.open) return;
  box.className = "";
  if (d && d.gone) { box.innerHTML = `<p>Схоже, цю квартиру вже зняли з публікації. ${link}</p>`; return }
  if (!d) { box.innerHTML = `<p>Опис зараз не завантажився. ${link}, там він чеською.</p>`; return }
  const full = (d.img || []).map(pack).filter(Boolean); if (full.length > pics(f).length) gallery($(".gal", dlg), full);
  if (d.cost && d.cost.some(Boolean) && !f[COST].some(Boolean)) { f[COST] = d.cost; const b = $("[data-t=calc][aria-pressed=true]", dlg); if (b) b.click() }
  const fe = (d.facts || []).find(x => x[0] === "Комунальні"); $("#fees", dlg).textContent = fe ? (fe[1] === "входять у ціну" ? "на місяць, комунальні вже в ціні" : `на місяць, плюс комунальні ${fe[1]}`) : "оренда на місяць, комунальні окремо";
  $(".facts", dlg).insertAdjacentHTML("beforeend", (d.facts || []).map(([a, b]) => `<dt>${E(a)}</dt><dd>${E(b)}</dd>`).join(""));
  const txt = String(d.desc || "").trim();
  box.innerHTML = txt ? `<p class="txt"></p>${txt.length > 700 ? '<button class="chip" type="button" id="all">Показати все</button>' : ""}<p class="m src">Автоматичний переклад. Оригінал чеською: ${link}</p>` : `<p>Власник не додав опису. ${link}</p>`;
  if (txt) { const p = $(".txt", box); p.textContent = txt; if (txt.length > 700) { p.classList.add("cut"); $("#all", box).onclick = e => { p.classList.remove("cut"); e.target.remove() } } }
}
function open(f, tab) {
  const m = (MED[f[ZONE]] || MED[f[PLACE]] || {})[f[LAY]], c = f[PLACE].split("-")[0];
  dlg.innerHTML = `<button class="x" type="button" aria-label="Закрити">×</button><div class="dg"><div class="gal"></div><div class="bd"><div class="pp">${K(f[PRICE])}</div><p class="m" style="margin-top:4px" id="fees">оренда на місяць</p>
<dl class="facts"><dt>Планування</dt><dd>${E(f[LAY])}</dd>${f[AREA] ? `<dt>Площа</dt><dd>${f[AREA]} м², ${K(f[PRICE] / f[AREA])} за м²</dd>` : ""}<dt>Адреса</dt><dd>${E(where(f))}, ${E(zoneName(f))}</dd><dt>Здає</dt><dd>${f[OWN] ? "власник" : "агентство"}</dd>${m ? `<dt>Типова ціна</dt><dd>${K(m)} за ${E(f[LAY])} тут</dd>` : ""}<dt>З’явилась</dt><dd>${ago(f[SEEN])}</dd></dl>
${f[SUS] ? '<p style="color:var(--red)">Ціна набагато нижча за схожі. Не надсилай гроші, поки не побачиш квартиру.</p>' : ""}
<div class="act"><a class="btn" href="${E(orig(f[URL_]))}" target="_blank" rel="nofollow noopener">Контакти в оголошенні</a>${f[LAT] && $("#map") ? '<button class="btn o" type="button" data-map>На мапі</button>' : ""}<a class="btn o" href="${BOT}sf_${E(f[ID])}">Відкрити в боті</a></div></div></div>
<div class="dsc"><h3>Опис</h3><div id="dsc" class="wait">Читаємо й перекладаємо опис…</div></div>
${f[SAME].length ? `<div class="dsc same"><h3>Ще оголошення про таку квартиру</h3><p class="m">Та сама вулиця, площа, планування й майже та сама ціна. Порівняй, де вигідніше.</p><div class="links">${f[SAME].map(x => `<a href="${E(orig(x[1]))}" target="_blank" rel="nofollow noopener">${K(x[3])}, ${x[2] ? "власник" : "агентство"}, ${x[1][0] === "s" ? "Sreality" : "Bezrealitky"}</a>`).join("")}</div></div>` : ""}
<div class="tabs" role="tablist"><button class="chip" type="button" data-t="calc">Скільки на заселення</button><button class="chip" type="button" data-t="ltr">Лист власнику</button></div><div class="pane"></div>`;
  const show = t => { $$("[data-t]", dlg).forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t)); const old = $(".pane", dlg), p = old.cloneNode(false); old.replaceWith(p); t === "calc" ? calcUI(p, f) : letterUI(p, f) };
  $(".tabs", dlg).onclick = e => { const b = e.target.closest("[data-t]"); if (b) show(b.dataset.t) };
  gallery($(".gal", dlg), pics(f)); show("calc"); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; more(f);
  $("[data-map]", dlg)?.addEventListener("click", () => { dlg.close(); showOnMap(f) });
  if (tab) $(".tabs", dlg).scrollIntoView();
  hit("open");
}
dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest(".x")) dlg.close() });
document.addEventListener("click", e => {
  const c = e.target.closest(".f[data-id]"); if (!c) return;
  const f = byId.get(c.dataset.id); if (!f) return;
  const ab = e.target.closest("[data-ph]"); if (ab) return flip(c, +ab.dataset.ph);
  const fb = e.target.closest("[data-fav]"), ob = e.target.closest("[data-open]");
  if (fb) { favs.has(f[ID]) ? favs.delete(f[ID]) : favs.add(f[ID]); fb.setAttribute("aria-pressed", favs.has(f[ID])); lsSet("zp_fav", [...favs]); if (st && st.fav) run(); else favCount() }
  else if (ob) open(f, ob.dataset.open);
});

/* ---- мапа: MapLibre + OpenFreeMap у наших кольорах ---- */
let MAP = null, PIN = null, side = () => { };
const wideMap = matchMedia("(min-width:1100px)");
const CENTER = { praha: [14.4341, 50.0835, 11], brno: [16.6068, 49.1951, 11.6], ostrava: [18.2625, 49.8209, 11] };
const PAL = { bg: "#f3efe2", water: "#8fbcb0", park: "#d3e0b8", res: "#f6f3e9", bld: "#e8e1cc", road: "#ffffff", casing: "#e0d8c0", rail: "#cfc8b4", text: "#58665e", halo: "#f9f6ec", ink: "#0c3b26", deal: "#e0a800" };
const LINES = {
  A: "Nemocnice Motol,Petřiny,Nádraží Veleslavín,Bořislavka,Dejvická,Hradčanská,Malostranská,Staroměstská,Můstek,Muzeum,Náměstí Míru,Jiřího z Poděbrad,Flora,Želivského,Strašnická,Skalka,Depo Hostivař",
  B: "Zličín,Stodůlky,Luka,Lužiny,Hůrka,Nové Butovice,Jinonice,Radlická,Smíchovské nádraží,Anděl,Karlovo náměstí,Národní třída,Můstek,Náměstí Republiky,Florenc,Křižíkova,Invalidovna,Palmovka,Českomoravská,Vysočanská,Kolbenova,Hloubětín,Rajská zahrada,Černý Most",
  C: "Letňany,Prosek,Střížkov,Ládví,Kobylisy,Nádraží Holešovice,Vltavská,Florenc,Hlavní nádraží,Muzeum,I. P. Pavlova,Vyšehrad,Pražského povstání,Pankrác,Budějovická,Kačerov,Roztyly,Chodov,Opatov,Háje",
};
const LCOL = { A: "#1BA350", B: "#F2B705", C: "#E3001B" };
const kk = n => n >= 1000 ? (n / 1000).toFixed(n % 1000 >= 100 ? 1 : 0).replace(".", ",") + " т." : String(n);
function restyle(st) {
  st.layers = st.layers.filter(l => !/^boundary|aeroway|highway-shield|road_shield/.test(l.id));
  for (const l of st.layers) {
    const p = l.paint = l.paint || {}, id = l.id;
    if (l.type === "background") p["background-color"] = PAL.bg;
    else if (l.type === "fill") { p["fill-color"] = /water/.test(id) ? PAL.water : /park|wood|grass|landcover/.test(id) ? PAL.park : /building/.test(id) ? PAL.bld : PAL.res; if (/building/.test(id)) p["fill-outline-color"] = PAL.casing }
    else if (l.type === "line") p["line-color"] = /water/.test(id) ? PAL.water : /rail/.test(id) ? PAL.rail : /casing/.test(id) ? PAL.casing : PAL.road;
    else if (l.type === "symbol") { p["text-color"] = /water/.test(id) ? "#4c7a6e" : PAL.text; p["text-halo-color"] = PAL.halo; p["text-halo-width"] = 1.4 }
  }
  return st;
}
function pill(color, flat) {
  const r = 2, w = 80, h = 52, c = document.createElement("canvas"); c.width = w; c.height = h + 12; const g = c.getContext("2d");
  const box = (x, y, a, b) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, a, b, 16) : g.rect(x, y, a, b); g.fill() };
  g.fillStyle = "rgba(0,0,0,.2)"; box(4, 6, w - 8, h - 4); g.fillStyle = color; box(2, 2, w - 4, flat ? h : h - 6); if (flat) { g.strokeStyle = "#ffcf33"; g.lineWidth = 4; g.beginPath(); g.roundRect(4, 4, w - 8, h - 4, 14); g.stroke(); return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data } }
  g.beginPath(); g.moveTo(w / 2 - 10, h - 5); g.lineTo(w / 2, h + 6); g.lineTo(w / 2 + 10, h - 5); g.fill();
  return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}
async function initMap(cur) {
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "map.css"; document.head.append(css);
  await script("map.js"); maplibregl.setWorkerUrl("map-worker.js");
  const style = restyle(await (await fetch("https://tiles.openfreemap.org/styles/positron")).json());
  const font = ["Noto Sans Regular"];
  const c0 = CENTER[st.city];
  MAP = new maplibregl.Map({ container: "map", style, center: [c0[0], c0[1]], zoom: c0[2], attributionControl: false, dragRotate: false, pitchWithRotate: false, maxZoom: 18, cooperativeGestures: false });
  MAP.touchZoomRotate.disableRotation();
  MAP.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  MAP.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: "© OpenFreeMap · © OpenStreetMap" }), "bottom-left");
  await new Promise(ok => MAP.on("load", ok));
  MAP.addImage("pillw", pill("#ffffff", 1), { pixelRatio: 2, stretchX: [[20, 60]], stretchY: [[18, 40]], content: [16, 9, 64, 49] });
  for (const [n, c] of [["pill", PAL.ink], ["pilld", PAL.deal]]) MAP.addImage(n, pill(c), { pixelRatio: 2, stretchX: [[20, 60]], stretchY: [[18, 28]], content: [14, 6, 66, 42] });
  const at = Object.fromEntries(SITE.metro.map(s => [s[0], [s[2], s[1]]])), fc = features => ({ type: "FeatureCollection", features }), hid = { visibility: "none" };
  MAP.addSource("metro", { type: "geojson", data: fc(Object.entries(LINES).map(([k, l]) => ({ type: "Feature", properties: { c: LCOL[k] }, geometry: { type: "LineString", coordinates: l.split(",").map(n => at[n]).filter(Boolean) } }))) });
  MAP.addSource("stations", { type: "geojson", data: fc(SITE.metro.map(s => ({ type: "Feature", properties: { c: LCOL[s[3][0]], n: s[0] }, geometry: { type: "Point", coordinates: [s[2], s[1]] } }))) });
  MAP.addLayer({ id: "metro", type: "line", source: "metro", layout: { "line-cap": "round", "line-join": "round", ...hid }, paint: { "line-color": ["get", "c"], "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2.5, 15, 5], "line-opacity": .85 } });
  MAP.addLayer({ id: "stations", type: "circle", source: "stations", layout: hid, paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2.5, 15, 6], "circle-color": "#fff", "circle-stroke-color": ["get", "c"], "circle-stroke-width": 2 } });
  MAP.addLayer({ id: "snames", type: "symbol", source: "stations", minzoom: 13, layout: { "text-field": ["get", "n"], "text-font": font, "text-size": 11, "text-offset": [0, 1.2], "text-anchor": "top", ...hid }, paint: { "text-color": PAL.ink, "text-halo-color": PAL.halo, "text-halo-width": 1.6 } });
  const Zm = 12.3, src = () => ({ type: "geojson", data: fc([]) });
  MAP.addSource("a", src()); MAP.addSource("zn", src());
  // здалека: райони з кількістю й ціною, без кружків; ближче: самі квартири, ще ближче: ціни
  MAP.addLayer({ id: "zone", type: "symbol", source: "zn", maxzoom: Zm, layout: { "icon-image": "pillw", "icon-text-fit": "both", "text-field": ["format", ["get", "n"], {}, "\n", {}, ["get", "s"], { "font-scale": .82 }], "text-font": font, "text-size": ["interpolate", ["linear"], ["zoom"], 9, 11, 12, 13.5], "text-line-height": 1.25, "text-padding": 3, "symbol-sort-key": ["-", 0, ["get", "c"]] }, paint: { "text-color": PAL.ink } });
  MAP.addLayer({ id: "dot", type: "circle", source: "a", minzoom: Zm, paint: { "circle-color": ["case", [">", ["get", "d"], 0], PAL.deal, PAL.ink], "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 3.5, 15, 6], "circle-stroke-width": 1.6, "circle-stroke-color": "#fff" } });
  MAP.addLayer({ id: "pr", type: "symbol", source: "a", minzoom: 13.2, layout: { "icon-image": ["case", [">", ["get", "d"], 0], "pilld", "pill"], "icon-text-fit": "both", "icon-anchor": "bottom", "text-field": ["get", "k"], "text-font": font, "text-size": 12, "text-anchor": "bottom", "text-offset": [0, -.55], "symbol-sort-key": ["-", 0, ["get", "d"]] }, paint: { "text-color": ["case", [">", ["get", "d"], 0], "#13211a", "#fff"] } });
  const tap = e => { const x = e.features?.[0]; if (x) peek(byId.get(x.properties.id)) };
  MAP.on("click", "dot", tap); MAP.on("click", "pr", tap);
  MAP.on("click", "zone", e => { const x = e.features[0], b = JSON.parse(x.properties.b); MAP.fitBounds(b, { padding: 40, maxZoom: 14.2 }); setTimeout(() => { if (MAP.getZoom() < Zm + .2) MAP.easeTo({ center: x.geometry.coordinates, zoom: Zm + .5 }) }, 1200) });
  for (const l of ["dot", "pr", "zone"]) { MAP.on("mouseenter", l, () => MAP.getCanvas().style.cursor = "pointer"); MAP.on("mouseleave", l, () => MAP.getCanvas().style.cursor = "") }
  MAP.on("click", e => { if (!MAP.queryRenderedFeatures(e.point, { layers: ["dot", "pr", "zone"] }).length) peek() });
  MAP.on("moveend", () => side());
  $("#mload").hidden = true;
  $("#metro").onclick = e => { const on = e.target.getAttribute("aria-pressed") !== "true"; e.target.setAttribute("aria-pressed", on); ["metro", "stations", "snames"].forEach(l => MAP.setLayoutProperty(l, "visibility", on ? "visible" : "none")) };
  let last = "";
  const fit = (list, go) => {
    const p = list.filter(f => f[LAT]); if (!p.length) return MAP.jumpTo({ center: CENTER[st.city].slice(0, 2), zoom: CENTER[st.city][2] });
    const q = (i, k) => { const v = p.map(f => f[i]).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * k))] }, b = p.length > 40 ? [.07, .93] : [0, 1];
    MAP.fitBounds([[q(LON, b[0]), q(LAT, b[0])], [q(LON, b[1]), q(LAT, b[1])]], { padding: 50, maxZoom: 15, animate: go });
  };
  $("#fit").onclick = () => fit(cur(), true);
  return list => {
    const key = list.length + "|" + (list[0] || "") + "|" + (list[list.length - 1] || ""); if (key === last) return; last = key;
    const d = fc(list.filter(f => f[LAT]).map(f => ({ type: "Feature", properties: { id: f[ID], d: f[SUS] ? 0 : f[DEAL], k: kk(f[PRICE]) }, geometry: { type: "Point", coordinates: [f[LON], f[LAT]] } })));
    MAP.getSource("a").setData(d);
    const g = {}; for (const f of list) if (f[LAT] && f[ZONE]) (g[f[ZONE]] ||= []).push(f);
    const Q = (l, i, k) => { const v = l.map(f => f[i]).sort((a, b) => a - b); return v[Math.floor((v.length - 1) * k)] };
    MAP.getSource("zn").setData(fc(Object.entries(g).map(([z, l]) => ({ type: "Feature", properties: { n: Z[z][0], s: `${l.length} · від ${kk(Q(l, PRICE, .05))}`, c: l.length, b: JSON.stringify([[Q(l, LON, .08), Q(l, LAT, .08)], [Q(l, LON, .92), Q(l, LAT, .92)]]) }, geometry: { type: "Point", coordinates: [Q(l, LON, .5), Q(l, LAT, .5)] } }))));
    side = () => {
      if (!$("#res").classList.contains("mapon") || !wideMap.matches) return;
      const b = MAP.getBounds(), here = list.filter(f => f[LAT] && b.contains([f[LON], f[LAT]]));
      $("#sidet").textContent = "Тут квартир: " + num(here.length); $("#sidel").innerHTML = here.slice(0, 24).map(card).join(""); arrows();
    };
    side(); peek(); $("#metro").hidden = st.city !== "praha"; fit(list, false);
  };
}
function peek(f) { $("#peek").innerHTML = f ? card(f) : ""; if (f) { arrows(); hit("pin") } }
function focusFlat(f) {
  if (!MAP || !f[LAT]) return;
  PIN ||= new maplibregl.Marker({ color: "#e2673a" }); PIN.setLngLat([f[LON], f[LAT]]).addTo(MAP); MAP.jumpTo({ center: [f[LON], f[LAT]], zoom: 15.4 }); peek(f);
}

/* ---- пошук ---- */
let st = null, mapSet = null, showOnMap = () => { };
const favCount = () => { const b = $("#onlyfav"); if (b) b.textContent = "Збережені" + (favs.size ? " " + favs.size : "") };
if ($("#find")) {
  st = { city: "praha", zones: new Set(), lay: new Set(), min: 0, max: 0, own: false, pets: false, deal: false, fav: false, q: "", sort: "new" };
  let shown = 12, got = [];
  const layKey = l => /^(5|6)/.test(l) ? "5+" : /^(\d\+(kk|1)|Кімната)$/.test(l) ? l : "Інше";
  const LAYS = ["1+kk", "1+1", "2+kk", "2+1", "3+kk", "3+1", "4+kk", "4+1", "5+", "Кімната", "Інше"], LNAME = { "5+": "5 і більше", "Кімната": "Кімната в квартирі", "Інше": "Інше планування" };
  $("#lays").innerHTML = LAYS.map(l => `<button class="chip" type="button" data-l="${l}">${LNAME[l] || l}</button>`).join("");
  const zonesOf = c => Object.entries(Z).filter(([, z]) => z[1] === c);
  const drawZones = () => {
    $("#zones").innerHTML = `<button class="chip" type="button" data-z="">${{ praha: "Уся Прага", brno: "Усе Брно", ostrava: "Уся Острава" }[st.city]}</button>` + zonesOf(st.city).map(([k, z]) => `<button class="chip" type="button" data-z="${k}">${E(z[0])}<small>${z[2]}</small></button>`).join("");
  };
  const paint = () => {
    $$("#cities .chip,#mcity .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === st.city));
    $$("#zones .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.z ? st.zones.has(b.dataset.z) : !st.zones.size));
    $$("#lays .chip").forEach(b => b.setAttribute("aria-pressed", st.lay.has(b.dataset.l)));
    for (const [i, k] of [["#own", "own"], ["#pets", "pets"], ["#deal", "deal"], ["#onlyfav", "fav"]]) $(i).setAttribute("aria-pressed", st[k]);
    if (document.activeElement !== $("#min")) $("#min").value = st.min ? num(st.min) : "";
    if (document.activeElement !== $("#max")) $("#max").value = st.max ? num(st.max) : "";
  };
  const botLink = () => {
    const d = st.city === "praha" ? [...st.zones].map(z => z.split("-")[1]).join("x") : "";
    const code = { "1+kk": "1kk", "1+1": "11", "2+kk": "2kk", "2+1": "21", "3+kk": "3kk", "3+1": "31", "4+kk": "4p", "4+1": "4p", "5+": "4p", "Кімната": "oth", "Інше": "oth" };
    const l = [...new Set([...st.lay].map(x => code[x]))].join("y") || "x";
    const s = `sq_${st.city}${d}_${l}_${Math.min(st.max, 999999)}${st.own ? "_o" : ""}`;
    return BOT + (s.length <= 64 ? s : `sq_${st.city}_${l}_${Math.min(st.max, 999999)}${st.own ? "_o" : ""}`);
  };
  const SORT = { new: (a, b) => a[SEEN] < b[SEEN] ? 1 : -1, cheap: (a, b) => a[PRICE] - b[PRICE], deal: (a, b) => b[DEAL] - a[DEAL], big: (a, b) => b[AREA] - a[AREA] };
  const draw = () => { $("#ls").innerHTML = got.slice(0, shown).map(card).join("") || `<div class="none"><h3>Зараз таких квартир немає</h3><p>Спробуй підняти ціну або додати сусідній район. Або натисни «Надсилати мені такі»: бот напише, щойно з’явиться.</p></div>`; $("#mo").hidden = got.length <= shown; arrows(); if (mapSet) mapSet(got) };
  var run = () => {
    shown = 12;
    got = st.fav ? FLATS.filter(f => favs.has(f[ID])) : FLATS.filter(f => f[PLACE].split("-")[0] === st.city && (!st.zones.size || st.zones.has(f[ZONE])) && (!st.lay.size || st.lay.has(layKey(f[LAY])))
      && f[PRICE] >= st.min && (!st.max || f[PRICE] <= st.max) && (!st.own || f[OWN]) && (!st.pets || f[PETS]) && (!st.deal || (f[DEAL] && !f[SUS])) && (!st.q || flat(f[PART] + " " + f[STREET]).includes(st.q)));
    got.sort(SORT[st.sort]);
    const one = st.lay.size === 1 && [...st.lay][0], z = st.zones.size === 1 ? [...st.zones][0] : st.zones.size ? "" : st.city, m = one && (MED[z] || {})[one];
    $("#cnt").textContent = st.fav ? "Збережені квартири: " + num(got.length) : "Знайшли квартир: " + num(got.length);
    $("#typ").textContent = (m ? `Типова ціна ${one} тут ${K(m)}. ` : "") + (st.pets ? "Показуємо лише ті, де прямо написано, що з твариною можна. " : "") + (st.q ? `Пошук за словом «${st.q}». ` : "") + (Date.now() / 1e3 - SITE.when > 86400 ? "Дані старші за добу, частину могли вже здати." : "Оновлюємо кожні 30 хвилин.");
    $("#go").href = botLink(); paint(); favCount(); draw();
  };
  const tog = (s, v) => s.has(v) ? s.delete(v) : s.add(v);
  const setCity = c => { if (c !== st.city) { st.city = c; st.zones.clear(); drawZones() } };
  $("#cities").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { st.q = ""; st.fav = false; setCity(b.dataset.c); run() } };
  $("#zones").onclick = e => { const b = e.target.closest("[data-z]"); if (b) { st.q = ""; b.dataset.z ? tog(st.zones, b.dataset.z) : st.zones.clear(); run() } };
  $("#lays").onclick = e => { const b = e.target.closest("[data-l]"); if (b) { tog(st.lay, b.dataset.l); run() } };
  for (const [i, k] of [["#own", "own"], ["#pets", "pets"], ["#deal", "deal"], ["#onlyfav", "fav"]]) $(i).onclick = () => { st[k] = !st[k]; run() };
  for (const k of ["min", "max"]) {
    $("#" + k).addEventListener("input", e => { const n = +e.target.value.replace(/\D/g, "").slice(0, 7) || 0; e.target.value = n ? num(n) : ""; st[k] = n; clearTimeout(st.t); st.t = setTimeout(run, 350) });
  }
  $("#sort").onchange = e => { st.sort = e.target.value; run() };
  $("#mo").onclick = () => { shown += 12; draw() };
  $("#reset").onclick = () => { Object.assign(st, { min: 0, max: 0, own: false, pets: false, deal: false, fav: false, q: "" }); st.zones.clear(); st.lay.clear(); $("#say").value = ""; run() };

  /* «напиши словами» */
  const CYR = { "жижк": "zizkov", "виноград": "vinohrady", "виногр": "vinohrady", "сміхов": "smichov", "смихов": "smichov", "карлін": "karlin", "карлин": "karlin", "голешов": "holesovice", "дейвіц": "dejvice", "дейвиц": "dejvice", "летнян": "letnany", "нусле": "nusle", "вршовиц": "vrsovice", "вршовіц": "vrsovice", "лібен": "liben", "либен": "liben", "височан": "vysocany", "бубенеч": "bubenec", "стодулк": "stodulky", "порубa": "poruba", "поруб": "poruba", "модржан": "modrany", "простейов": "prosek", "просек": "prosek", "ходов": "chodov", "гае": "haje" };
  const understand = raw => {
    const t = " " + raw.toLowerCase().replace(/\u00a0/g, " ").replace(/к\s*к\b/g, "kk") + " ", p = flat(t);
    Object.assign(st, { min: 0, max: 0, own: false, pets: false, deal: false, fav: false, q: "" }); st.zones.clear(); st.lay.clear();
    if (/брно|brno/.test(t)) setCity("brno"); else if (/остра|ostrav/.test(t)) setCity("ostrava"); else if (/пра[гз]|praha|prague/.test(p + t)) setCity("praha");
    const known = new Set(LAYS), put = l => known.has(l) && st.lay.add(l);
    for (const m of p.matchAll(/(\d)\s*\+\s*(kk|1)/g)) +m[1] >= 5 ? put("5+") : put(m[1] + "+" + m[2]);
    const W = [[/одн[уоа]шк|однок|1[- ]?кімн|1[- ]?комн/, 1], [/дв[уі]шк|двок|двухк|двохк|2[- ]?кімн|2[- ]?комн/, 2], [/тр[ьеё]?[оё]?шк|трьохк|трикімн|трехк|трёхк|3[- ]?кімн|3[- ]?комн/, 3], [/чотир|четыр|4[- ]?кімн|4[- ]?комн/, 4]];
    if (!st.lay.size) for (const [rx, n] of W) if (rx.test(t)) { put(n + "+kk"); put(n + "+1") }
    if (/(^|\s)кімнат[ауи]\s|комнат[ау]\s/.test(t) && !st.lay.size) put("Кімната");
    const price = (a, k) => { let n = +a.replace(/[\s.]/g, "").replace(",", "."); if (k || n < 200) n *= 1000; return n >= 3000 && n <= 500000 ? n : 0 };
    const N = "(\\d[\\d\\s.,]*?)\\s*(тис|тыс|тис|k|к|т)?(?=[^\\dа-яіїєa-z+]|$|\\s)";
    let m = t.match(new RegExp("(?:до|max|макс\\S*|не більше|не больше|do)\\s*" + N)); if (m) st.max = price(m[1], m[2]);
    m = t.match(new RegExp("(?:від|вiд|от|od)\\s*" + N)); if (m) st.min = price(m[1], m[2]);
    if (!st.max && !st.min) { m = t.match(/(?:^|\s)(\d{2}[\s.]?\d{3})(?!\d)/) || t.match(/(?:^|\s)(\d{1,2})\s*(тис|тыс|k)/); if (m) st.max = price(m[1], m[2]) }
    for (const x of p.matchAll(/(?:praha|прага|праз[іе]|праге)\s*-?\s*(\d{1,2})(?!\d|\s*(?:\+|тис|тыс|000))/g)) if (Z["praha-" + x[1]]) { setCity("praha"); st.zones.add("praha-" + x[1]) }
    st.own = /без (агент|коміс|комис|ріел|риэл)|власник|хозяин|хозяев|собственник|majitel|provize/.test(t);
    st.pets = /кіт|кот(ом|а|\s)|кішк|кошк|соба|пес|твар|живот|улюблен/.test(t);
    st.deal = /дешевше|дешевле|вигідн|выгодн/.test(t);
    if (!st.zones.size) {
      let w = Object.entries(CYR).find(([k]) => t.includes(k))?.[1];
      const names = Object.entries(Z).find(([, z]) => !/^Praha/.test(z[0]) && flat(z[0]).length > 3 && p.includes(flat(z[0])));
      if (names) { setCity(names[1][1]); st.zones.add(names[0]) }
      else { w = w || (p.match(/[a-z]{5,}/g) || []).find(x => !/praha|prague|brno|ostrava|provize|majitel/.test(x) && FLATS.some(f => flat(f[PART] + " " + f[STREET]).includes(x))); if (w) st.q = w }
    }
    run(); hit("say"); $("#cnt").scrollIntoView({ block: "start" });
  };
  $("#sayf").addEventListener("submit", e => { e.preventDefault(); const v = $("#say").value.trim(); $("#say").blur(); if (v) understand(v) });
  const fromHash = () => { const h = location.hash.slice(1); if (CITY[h]) { setCity(h); st.zones.clear() } else if (Z[h]) { setCity(Z[h][1]); st.zones.clear(); st.zones.add(h) } else return; $("#find").scrollIntoView() };
  /* мапа: на комп’ютері поруч зі списком, у телефоні кнопкою */
  const res = $("#res"), wide = matchMedia("(min-width:1100px)");
  let ready = null;
  const boot = () => ready ||= initMap(() => got).then(set => { mapSet = set; set(got) }).catch(() => { ready = null; $("#mload").textContent = "Мапа не завантажилась. Онови сторінку." });
  if ("IntersectionObserver" in window) new IntersectionObserver((e, o) => { if (e[0].isIntersecting && wide.matches && res.dataset.v === "both") { o.disconnect(); boot() } }, { rootMargin: "300px" }).observe($("#mapbox"));
  const full = on => { res.classList.toggle("mapon", on); document.body.classList.toggle("lock", on); if (on) boot().then(() => { MAP && MAP.resize(); side() }); else if (MAP) setTimeout(() => MAP.resize(), 60) };
  const setView = v => { res.dataset.v = v; $$("#view button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); lsSet("zp_view", v); if (v === "both" && wide.matches) boot().then(() => MAP && MAP.resize()) };
  $("#view").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; if (b.dataset.v === "map") { full(true); hit("map") } else setView(b.dataset.v) };
  setView(lsGet("zp_view") === "list" ? "list" : "both");
  $("#mapbtn").onclick = $("#mbig").onclick = () => { full(true); hit("map") }; $("#mclose").onclick = () => full(false);
  addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.open && res.classList.contains("mapon")) full(false) });
  $("#mcity").innerHTML = Object.entries(CITY).map(([k, n]) => `<button class="chip" type="button" data-c="${k}">${n}</button>`).join("");
  $("#mcity").onclick = e => { const b = e.target.closest("[data-c]"); if (b) $(`#cities [data-c=${b.dataset.c}]`).click() };
  showOnMap = async f => { full(true); await boot(); focusFlat(f) };
  drawZones(); fromHash(); run(); addEventListener("hashchange", () => { fromHash(); run() });
}
script("photos.js?v=" + SITE.when).then(arrows).catch(() => { });
$$("[data-calc]").forEach(b => calcUI(b)); $$("[data-letter]").forEach(b => letterUI(b));

/* ---- ціни за районами ---- */
const pb = $("#pbars");
if (pb) {
  let c = "praha", l = "2+kk";
  const go = () => {
    const a = Object.entries(Z).filter(([k, z]) => z[1] === c && (MED[k] || {})[l]).map(([k, z]) => [k, z[0], MED[k][l]]).sort((x, y) => y[2] - x[2]), top = Math.max(...a.map(x => x[2]));
    pb.innerHTML = a.map(([k, n, p]) => `<a href="${SITE.pages.includes(k) ? k + ".html" : "#" + k}"><span>${E(n)}</span><i style="width:${Math.round(100 * p / top)}%"></i><b>${K(p)}</b></a>`).join("") || "<p>Замало оголошень, щоб назвати чесну ціну.</p>";
    $$("[data-pc]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pc === c)); $$("[data-pl]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pl === l));
    const all = (MED[c] || {})[l]; $("#ptxt").textContent = all ? `Типова ціна ${l} по місту: ${K(all)} на місяць без комунальних.` : "";
  };
  $$("[data-pc]").forEach(b => b.onclick = () => { c = b.dataset.pc; go() }); $$("[data-pl]").forEach(b => b.onclick = () => { l = b.dataset.pl; go() }); go();
}
}
