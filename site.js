"use strict";
/* Житло Прага: пошук, вікно квартири, лист, калькулятор. Дані лежать у flats.js (бот оновлює кожні 30 хвилин). */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "\u00a0"), K = n => num(n) + "\u00a0Kč";
const flat = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const BOT = "https://t.me/kvartyry_praha_bot?start=", CITY = { praha: "Прага", brno: "Брно", ostrava: "Острава" };
const [ID, PLACE, LAY, AREA, PRICE, PART, STREET, OWN, DEAL, SUS, SEEN, URL_, PETS, IMG, ZONE, LAT, LON, COST, SAME, RES, XTR] = Array(21).keys();
const Z = SITE.zones, MED = SITE.med;                       // зона → [назва, місто, кількість]; типові ціни
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
const byId = new Map(FLATS.map(f => [f[ID], f]));
for (const f of FLATS) for (const x of f[SAME]) byId.set(x[0], f);
/* збережені: пам'ятаємо й ціну, щоб показати, що змінилось, і картку, якщо квартиру зняли */
let favs = new Set((lsGet("zp_fav") || []).map(i => byId.get(i)?.[ID] || i)); const snap = lsGet("zp_snap") || {};
const keepFavs = () => {
  for (const [i, x] of Object.entries(snap)) { const f = byId.get(i); if (f && f[ID] !== i) { snap[f[ID]] = [x[0], f]; delete snap[i] } }
  for (const i of favs) { const f = byId.get(i); if (f) snap[i] = [snap[i]?.[0] || f[PRICE], f] }
  for (const i of Object.keys(snap)) if (!favs.has(i)) delete snap[i];
  lsSet("zp_fav", [...favs]); lsSet("zp_snap", Object.fromEntries(Object.entries(snap).map(([i, [p, f]]) => [i, [p, f.map((v, k) => k === SAME ? [] : v)]])));
};
if (favs.size) keepFavs();
const gone = () => [...favs].filter(i => !byId.has(i) && snap[i]).map(i => snap[i][1]);
/* що з'явилось, відколи людина була тут минулого разу */
const vis = lsGet("zp_seen") || { mark: "", cur: "", t: 0 }, newest = FLATS.reduce((a, f) => f[SEEN] > a ? f[SEEN] : a, "");
if (Date.now() - vis.t > 36e5) vis.mark = vis.cur;
vis.cur = newest; vis.t = Date.now(); lsSet("zp_seen", vis);
const isNew = f => vis.mark !== "" && f[SEEN] > vis.mark;
const srv = SITE.srv || {}, RUS = document.documentElement.lang === "ru";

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
const moved = f => { const p = favs.has(f[ID]) && snap[f[ID]]?.[0], d = p ? f[PRICE] - p : 0; return d ? `<div class="dup ${d < 0 ? "good" : "warn"}">${d < 0 ? "Подешевшала" : "Подорожчала"} на ${K(Math.abs(d))}</div>` : "" };
const card = f => `<article class="f" data-id="${E(f[ID])}"><button class="ph" type="button" data-open aria-label="Відкрити квартиру ${E(f[LAY])}, ${K(f[PRICE])}">${f[IMG]
  ? `<img src="${E(pic(f[IMG], devicePixelRatio > 1))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}</button>${f[SUS]
  ? '<span class="tag bad">Підозріло дешево</span>' : f[DEAL] ? `<span class="tag">−${f[DEAL]}% від ринку</span>` : ""}
<button class="fav" type="button" data-fav aria-pressed="${favs.has(f[ID])}" aria-label="Зберегти">${HEART}</button>
<div class="p"><b>${K(f[PRICE])}</b><span>${isNew(f) ? "<b class=nw>нова для тебе</b>" : ago(f[SEEN])}</span></div><div class="t">${E(f[LAY])}${f[AREA] ? ` · ${f[AREA]} м²` : ""}${f[OWN] ? " · від власника" : ""}</div>
<div class="a">${E(where(f))}${f[PART] || !f[STREET] ? "" : ", " + E(zoneName(f))}</div>${moved(f)}${dup(f)}<div class="g"><button type="button" data-open>Опис і фото</button><a href="${E(orig(f[URL_]))}" rel="nofollow noopener" target="_blank">Оголошення</a></div></article>`;
const goneCard = f => `<article class="f off"><span class="ph">${f[IMG] ? `<img src="${E(pic(f[IMG]))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}</span><div class="p"><b>${K(f[PRICE])}</b></div><div class="t">${E(f[LAY])}${f[AREA] ? ` · ${f[AREA]} м²` : ""}</div><div class="a">${E(where(f))}</div><div class="dup warn">Оголошення зняли, схоже, вже здали</div><div class="g"><button type="button" data-drop="${E(f[ID])}">Прибрати зі збережених</button></div></article>`;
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
  if (o.stay) add(m ? "Vystavíte nám prosím potvrzení o ubytování?" : "Vystavíte mi prosím potvrzení o ubytování?", "Чи дасте підтвердження про проживання (potvrzení o ubytování)?");
  if (o.when === "now") add(`Nastěhovat se ${m ? "můžeme" : "mohu"} ihned.`, `Заїхати ${m ? "можемо" : "можу"} одразу.`);
  if (o.when === "next" || (o.when === "date" && o.date)) { const t = new Date(), nx = new Date(t.getFullYear(), t.getMonth() + 1, 1), [y, mo, d] = o.when === "next" ? [nx.getFullYear(), nx.getMonth() + 1, 1] : o.date.split("-").map(Number); add(`Nastěhovat se ${m ? "můžeme" : "mohu"} od ${d}. ${mo}. ${y}.`, `Заїхати ${m ? "можемо" : "можу"} з ${String(d).padStart(2, "0")}.${String(mo).padStart(2, "0")}.${y}.`) }
  add(`Bylo by možné domluvit prohlídku? ${m ? "Můžeme" : "Mohu"} přijít, kdy se Vám to bude hodit.`, `Чи можна домовитися про перегляд? ${m ? "Можемо" : "Можу"} прийти, коли вам буде зручно.`);
  const nm = o.name.trim() ? "\n" + o.name.trim() : "";
  return ["Dobrý den,\n\n" + cz.join(" ") + "\n\nDěkuji a přeji hezký den" + nm, "Добрий день,\n\n" + uk.join(" ") + "\n\nДякую і гарного дня" + nm];
}
let seq = 0;
function letterUI(box, f) {
  const id = "l" + (++seq), s = Object.assign({ who: "one", job: "", pets: "", docs: false, stay: false, when: "", date: "", name: "" }, lsGet("zp_ltr") || {});
  const opt = l => l.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  box.innerHTML = `<div class="ltr"><div class="g2"><label>Як тебе звати<input class="in" id="${id}n" autocomplete="given-name" maxlength="40" placeholder="Ім’я для підпису"></label>
<label>Хто житиме у квартирі<select id="${id}p">${opt([["one", "Тільки я"], ["pair", "Ми пара"], ["par1", "Я з дитиною"], ["fam1", "Сім’я, 1 дитина"], ["fam2", "Сім’я, 2 дітей"], ["fam3", "Сім’я, 3 дітей"], ["two", "2 дорослих (друзі, колеги)"], ["three", "3 дорослих"], ["four", "4 дорослих"]])}</select></label>
<label>Робота чи навчання<select id="${id}j">${opt([["", "Не писати про це"], ["work", "Працюю, є дохід"], ["study", "Навчаюсь"]])}</select></label>
<label>Домашні тварини<select id="${id}a">${opt([["", "Не писати про це"], ["0", "Тварин немає"], ["1", "Є тварина"]])}</select></label>
<label>Коли готові переїхати<select id="${id}w">${opt([["", "Не писати про це"], ["now", "Хоч зараз"], ["next", "З 1-го числа наступного місяця"], ["date", "Обрати дату"]])}</select><input class="in" type="date" id="${id}d" aria-label="Дата переїзду" hidden></label>
<label>Документи в Чехії<select id="${id}k">${opt([["", "Не писати про це"], ["1", "Є дозвіл на перебування"]])}</select></label>
<label>Прописка<select id="${id}s">${opt([["", "Не писати про це"], ["1", "Запитати, чи дадуть підтвердження"]])}</select></label></div>
<label class="lab" style="margin-top:20px" for="${id}t">Лист чеською. Текст можна правити прямо тут</label><textarea id="${id}t" lang="cs" spellcheck="false"></textarea>
<div class="act"><button class="btn" type="button" data-copy>Скопіювати</button><button class="btn o" type="button" data-re hidden>Зібрати заново</button>${f ? `<a class="btn o" href="${E(orig(f[URL_]))}" target="_blank" rel="nofollow noopener">Відкрити оголошення</a>` : ""}</div>
<p class="aft good" hidden>Коли власник відповість, встав його текст у «Відповідь власника»: перекладемо й складемо відповідь чеською.</p><p class="lab" style="margin-top:20px">Що тут написано</p><div class="uk"></div></div>`;
  const q = x => $("#" + id + x), ta = q("t"); let own = false;
  q("n").value = s.name; q("p").value = s.who; q("w").value = s.when; q("d").hidden = s.when !== "date"; q("j").value = s.job; q("a").value = s.pets; q("d").value = s.date; q("k").value = s.docs ? "1" : ""; q("s").value = s.stay ? "1" : "";
  const read = () => ({ name: q("n").value, who: q("p").value, when: q("w").value, job: q("j").value, pets: q("a").value, date: q("d").value, docs: !!q("k").value, stay: !!q("s").value });
  const make = () => { const [a, b] = letter(read(), f); ta.value = a; $(".uk", box).textContent = b; own = false; $("[data-re]", box).hidden = true };
  box.addEventListener("input", e => {
    if (e.target === ta) { own = true; $("[data-re]", box).hidden = false; $(".uk", box).textContent = "Текст змінено вручну. Щоб знову побачити переклад, натисни «Зібрати заново»."; return }
    q("d").hidden = q("w").value !== "date"; lsSet("zp_ltr", read()); if (!own) make();
  });
  $("[data-re]", box).addEventListener("click", make);
  $("[data-copy]", box).addEventListener("click", async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(ta.value) } catch { ta.select(); document.execCommand("copy") }
    b.textContent = "Скопійовано"; hit("letter"); $(".aft", box).hidden = false; setTimeout(() => b.textContent = "Скопіювати", 1800);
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
  const uk = String(d.desc || "").trim(), cs = String(d.cs || "").trim(); let lang = uk ? "uk" : "cs", all = false;
  if (!uk && !cs) { box.innerHTML = `<p>Власник не додав опису. ${link}</p>`; return }
  const show = () => {
    const txt = lang === "uk" ? uk : cs, cut = !all && txt.length > 700;
    box.innerHTML = `${uk && cs ? `<div class="lng" role="group" aria-label="Мова опису"><button type="button" data-l="uk" aria-pressed="${lang === "uk"}">Українською</button><button type="button" data-l="cs" aria-pressed="${lang === "cs"}">Чеською</button></div>` : ""}<p class="txt${cut ? " cut" : ""}" lang="${lang}"></p>${cut ? '<button class="chip" type="button" id="all">Показати все</button>' : ""}<p class="m src">${lang === "uk" ? "Автоматичний переклад. " : ""}${link}</p>`;
    $(".txt", box).textContent = txt;
    if (cut) $("#all", box).onclick = () => { all = true; show() };
    $$(".lng button", box).forEach(b => b.onclick = () => { lang = b.dataset.l; show(); $(`.lng [data-l=${lang}]`, box).focus() });
  };
  show();
}
function open(f, tab) {
  const m = (MED[f[ZONE]] || MED[f[PLACE]] || {})[f[LAY]], c = f[PLACE].split("-")[0];
  dlg.innerHTML = `<button class="x" type="button" aria-label="Закрити">×</button><div class="dg"><div class="gal"></div><div class="bd"><div class="pp">${K(f[PRICE])}</div><p class="m" style="margin-top:4px" id="fees">оренда на місяць</p>
<dl class="facts"><dt>Планування</dt><dd>${E(f[LAY])}</dd>${f[AREA] ? `<dt>Площа</dt><dd>${f[AREA]} м², ${K(f[PRICE] / f[AREA])} за м²</dd>` : ""}<dt>Адреса</dt><dd>${E(where(f))}, ${E(zoneName(f))}</dd><dt>Здає</dt><dd>${f[OWN] ? "власник" : "агентство"}</dd>${m ? `<dt>Типова ціна</dt><dd>${K(m)} за ${E(f[LAY])} тут</dd>` : ""}${metroOf(f)}<dt>З’явилась</dt><dd>${ago(f[SEEN])}</dd></dl>
${f[SUS] ? '<p style="color:var(--red)">Ціна набагато нижча за схожі. Не надсилай гроші, поки не побачиш квартиру.</p>' : ""}
${f[RES] === 4 ? '<p class="warn">За описом це ательє або нежитлове приміщення. З такою адресою можуть бути проблеми з документами на проживання. Запитай до застави: «Vystavíte mi potvrzení o zajištění ubytování?»</p>' : f[RES] === 2 ? '<p class="warn">В описі сказано, що підтвердження житла тут не дають.</p>' : f[RES] === 1 ? '<p class="good">В описі сказано, що підтвердження житла дають.</p>' : ""}${f[URL_][0] !== "s" ? '<p class="m">Щоб написати власнику, Bezrealitky просить свій Premium: 799 Kč на 3 місяці.</p>' : ""}
<div class="act"><a class="btn" href="${E(orig(f[URL_]))}" target="_blank" rel="nofollow noopener">Контакти в оголошенні</a>${f[LAT] && $("#map") ? '<button class="btn o" type="button" data-map>На мапі</button>' : ""}<button class="btn o" type="button" data-keep>${favs.has(f[ID]) ? "Збережено" : "Зберегти"}</button><button class="btn o" type="button" data-like>Сповіщати про схожі</button><button class="btn o" type="button" data-share>Поділитися</button></div></div></div>
<div class="dsc"><h3>Опис</h3><div id="dsc" class="wait">Читаємо й перекладаємо опис…</div></div>
${f[SAME].length ? `<div class="dsc same"><h3>Ще оголошення про таку квартиру</h3><p class="m">Та сама вулиця, площа, планування й майже та сама ціна. Порівняй, де вигідніше.</p><div class="links">${f[SAME].map(x => `<a href="${E(orig(x[1]))}" target="_blank" rel="nofollow noopener">${K(x[3])}, ${x[2] ? "власник" : "агентство"}, ${x[1][0] === "s" ? "Sreality" : "Bezrealitky"}</a>`).join("")}</div></div>` : ""}
<div class="tabs" role="tablist"><button class="chip" type="button" data-t="calc">Скільки на заселення</button><button class="chip" type="button" data-t="ltr">Лист власнику</button><button class="chip" type="button" data-t="rep">Відповідь власника</button></div><div class="pane"></div>`;
  const show = t => { $$("[data-t]", dlg).forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t)); const old = $(".pane", dlg), p = old.cloneNode(false); old.replaceWith(p); t === "calc" ? calcUI(p, f) : t === "ltr" ? letterUI(p, f) : replyUI(p) };
  $(".tabs", dlg).onclick = e => { const b = e.target.closest("[data-t]"); if (b) show(b.dataset.t) };
  gallery($(".gal", dlg), pics(f)); show("calc"); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; more(f);
  $("[data-map]", dlg)?.addEventListener("click", () => { dlg.close(); showOnMap(f) });
  $("[data-keep]", dlg).onclick = e => { setFav(f); e.target.textContent = favs.has(f[ID]) ? "Збережено" : "Зберегти" };
  $("[data-like]", dlg).onclick = () => notify(clean({ city: f[PLACE].split("-")[0], zones: f[ZONE] ? [f[ZONE]] : [], lay: [layKey(f[LAY])], max: Math.ceil(f[PRICE] * 1.1 / 500) * 500 }));
  $("[data-share]", dlg).onclick = async e => { const b = e.target, u = new URL((RUS ? "ru" : "index") + ".html#k-" + f[ID], location.href).href, t = `${f[LAY]}, ${where(f)}, ${K(f[PRICE])}`; try { if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: t, url: u }); else { await navigator.clipboard.writeText(u); b.textContent = "Посилання скопійовано"; setTimeout(() => b.textContent = "Поділитися", 1800) } } catch { } };
  if (tab) $(".tabs", dlg).scrollIntoView();
  hit("open");
}
dlg.addEventListener("close", () => { if (location.hash.startsWith("#k-")) history.replaceState(null, "", location.pathname) });
dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest(".x")) dlg.close() });
function setFav(f, on = !favs.has(f[ID])) {
  on ? favs.add(f[ID]) : favs.delete(f[ID]); keepFavs(); if (on) hit("fav");
  $$(`.f[data-id="${CSS.escape(f[ID])}"] [data-fav]`).forEach(b => b.setAttribute("aria-pressed", on)); if (st && st.fav) run(); else favCount(); clearTimeout(setFav.t); setFav.t = setTimeout(syncFavs, 1500);
}
document.addEventListener("click", e => {
  const dr = e.target.closest("[data-drop]"); if (dr) { favs.delete(dr.dataset.drop); keepFavs(); return run() }
  const c = e.target.closest(".f[data-id]"); if (!c) return;
  const f = byId.get(c.dataset.id); if (!f) return;
  const ab = e.target.closest("[data-ph]"); if (ab) return flip(c, +ab.dataset.ph);
  const fb = e.target.closest("[data-fav]"), ob = e.target.closest("[data-open]");
  if (fb) setFav(f);
  else if (ob) open(f, ob.dataset.open);
});

/* ---- мапа: MapLibre + OpenFreeMap у наших кольорах ---- */
let MAP = null, PIN = null, side = () => { };
const wideMap = matchMedia("(min-width:1100px)");
const CENTER = { praha: [14.4341, 50.0835, 11], brno: [16.6068, 49.1951, 11.6], ostrava: [18.2625, 49.8209, 11] };
const CV = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const PAL = { bg: "#eef0f2", water: "#a9c9e6", park: "#d5e6d3", res: "#f3f4f5", bld: "#e3e5e9", road: "#ffffff", casing: "#d5d8de", rail: "#c3c7ce", text: "#5c616c", halo: "#ffffff", ink: CV("--ac"), deal: CV("--good") };
const LINES = {
  A: "Nemocnice Motol,Petřiny,Nádraží Veleslavín,Bořislavka,Dejvická,Hradčanská,Malostranská,Staroměstská,Můstek,Muzeum,Náměstí Míru,Jiřího z Poděbrad,Flora,Želivského,Strašnická,Skalka,Depo Hostivař",
  B: "Zličín,Stodůlky,Luka,Lužiny,Hůrka,Nové Butovice,Jinonice,Radlická,Smíchovské nádraží,Anděl,Karlovo náměstí,Národní třída,Můstek,Náměstí Republiky,Florenc,Křižíkova,Invalidovna,Palmovka,Českomoravská,Vysočanská,Kolbenova,Hloubětín,Rajská zahrada,Černý Most",
  C: "Letňany,Prosek,Střížkov,Ládví,Kobylisy,Nádraží Holešovice,Vltavská,Florenc,Hlavní nádraží,Muzeum,I. P. Pavlova,Vyšehrad,Pražského povstání,Pankrác,Budějovická,Kačerov,Roztyly,Chodov,Opatov,Háje",
};
const LCOL = { A: "#1BA350", B: "#F2B705", C: "#E3001B" };
const kk = n => n >= 1000 ? String(Math.round(n / 100) / 10).replace(".", ",") + " тис." : String(n);
function restyle(st) {
  st.layers = st.layers.filter(l => !/^boundary|aeroway|highway-shield|road_shield/.test(l.id));
  for (const l of st.layers) {
    const p = l.paint = l.paint || {}, id = l.id;
    if (l.type === "background") p["background-color"] = PAL.bg;
    else if (l.type === "fill") { p["fill-color"] = /water/.test(id) ? PAL.water : /park|wood|grass|landcover/.test(id) ? PAL.park : /building/.test(id) ? PAL.bld : PAL.res; if (/building/.test(id)) p["fill-outline-color"] = PAL.casing }
    else if (l.type === "line") p["line-color"] = /water/.test(id) ? PAL.water : /rail/.test(id) ? PAL.rail : /casing/.test(id) ? PAL.casing : PAL.road;
    else if (l.type === "symbol") { p["text-color"] = /water/.test(id) ? "#40698f" : PAL.text; p["text-halo-color"] = PAL.halo; p["text-halo-width"] = 1.4 }
  }
  return st;
}
function pill(color, flat) {
  const r = 2, w = 80, h = 52, c = document.createElement("canvas"); c.width = w; c.height = h + 12; const g = c.getContext("2d");
  const box = (x, y, a, b) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, a, b, 16) : g.rect(x, y, a, b); g.fill() };
  g.fillStyle = "rgba(0,0,0,.2)"; box(4, 6, w - 8, h - 4); g.fillStyle = color; box(2, 2, w - 4, flat ? h : h - 6); if (flat) { g.strokeStyle = PAL.ink; g.lineWidth = 3; g.beginPath(); g.roundRect(4, 4, w - 8, h - 4, 14); g.stroke(); return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data } }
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
  MAP.addLayer({ id: "pr", type: "symbol", source: "a", minzoom: 13.2, layout: { "icon-image": ["case", [">", ["get", "d"], 0], "pilld", "pill"], "icon-text-fit": "both", "icon-anchor": "bottom", "text-field": ["get", "k"], "text-font": font, "text-size": 12, "text-anchor": "bottom", "text-offset": [0, -.55], "symbol-sort-key": ["-", 0, ["get", "d"]] }, paint: { "text-color": "#fff" } });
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
      $("#fltok").textContent = `Показати на мапі: ${num(list.length)}`; if (!$("#res").classList.contains("mapon") || !wideMap.matches) return;
      const b = MAP.getBounds(), here = list.filter(f => f[LAT] && b.contains([f[LON], f[LAT]]));
      $("#sidet").textContent = "Тут квартир: " + num(here.length); $("#sidel").innerHTML = here.slice(0, 24).map(card).join(""); arrows();
    };
    side(); peek(); $("#metro").hidden = st.city !== "praha"; fit(list, false);
  };
}
let POP = null;                       // картка відкривається біля мітки; у телефоні знизу, бо там екран вузький
function peek(f) {
  const old = POP; POP = null; old?.remove(); $("#peek").innerHTML = "";
  if (!f) return;
  if (innerWidth < 700 || !f[LAT]) $("#peek").innerHTML = card(f);
  else {
    const m = MAP.getContainer().getBoundingClientRect(), y = MAP.project([f[LON], f[LAT]]).y, up = y > 440;
    POP = new maplibregl.Popup({ className: "pk", closeButton: false, closeOnClick: false, focusAfterOpen: false, maxWidth: "none", offset: up ? 34 : 14 }).setLngLat([f[LON], f[LAT]]).setHTML(card(f)).addTo(MAP);
    const b = POP.getElement().getBoundingClientRect(), dx = Math.min(0, b.left - m.left - 12) + Math.max(0, b.right - m.right + 12), dy = Math.min(0, b.top - m.top - 70) + Math.max(0, b.bottom - m.bottom + 12);
    if (dx || dy) MAP.panBy([dx, dy], { duration: 250 });
  }
  arrows(); hit("pin");
}
function focusFlat(f) {
  if (!MAP || !f[LAT]) return;
  PIN ||= new maplibregl.Marker({ color: PAL.ink }); PIN.setLngLat([f[LON], f[LAT]]).addTo(MAP); MAP.jumpTo({ center: [f[LON], f[LAT]], zoom: 15.4 }); peek(f);
}

/* ---- метро: квартира належить лише найближчій станції, і то якщо до неї недалеко ---- */
const WALK = .8, nearC = new Map;
const kmTo = (f, s) => Math.hypot((f[LAT] - s[1]) * 111.2, (f[LON] - s[2]) * 71.4);
const nearM = f => { let n = nearC.get(f[ID]); if (n === undefined) { let b = WALK; n = ""; if (f[LAT] && f[PLACE].startsWith("praha")) for (const s of SITE.metro) { const d = kmTo(f, s); if (d <= b) { b = d; n = s[0] } } nearC.set(f[ID], n) } return n };
/* ---- місто з цяток: світяться ті квартири, що підходять під фільтри ---- */
const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const RIVER = {"praha":["144086,500414,77,165,-7,46,-30,74","143379,499477,-32,51,-41,24,-40,10,-11,9,-6,14,41,63,61,27,63,-18,19,6,25,23,0,29,5,7,25,6,58,-10,32,16,18,16,22,53,14,11,40,11,39,24,103,-2,20,13,41,46,18,10,79,20,44,20","144016,499956,9,35,-2,28,-42,78,-16,54,-4,64,17,56,108,143,77,165,-7,46,-30,74","143932,499491,-6,23,6,43,46,94,5,38,-6,85,4,45,21,42,3,62,11,33","144511,500980,62,25,26,24,6,25,-3,19,-30,35,-43,21,-72,5,-117,-16","144162,500584,-6,41,-31,77,-11,46,-6,102,34,63,35,20","144340,501118,-98,6","144285,500943,107,31,119,6","144108,500850,23,49,25,25,31,11,98,8","144242,501124,-67,20,-89,-9","144175,501144,-119,-8,-34,11,-52,45,-2,34,42,47,3,16,-7,14,-60,34,-21,24,13,22,28,21,16,31,20,104,35,117,-20,44,-32,23,-88,3,-92,-11,-52,3,-42,-5,-107,-29,-46,3,-27,18,-9,42,11,21,28,19"],"brno":["166252,491570,40,-87,-10,-21,-17,-265,-24,-57,27,-53,5,-27,-16,-46,-12,-12","165317,492296,24,-34,5,-33,26,-31,46,-17,99,2,10,-8,3,-25,26,-46,36,-12,7,-15,17,-11,3,-22,54,-25,1,-21,-8,-15,1,-39,14,-22,-14,-33,69,-57,43,-11,33,4,90,33,59,6,80,-31,52,-6,38,-33,41,-25,23,-45,30,-36,8,-42,18,-28,1,-48,39,-80","166695,492702,4,-7,-7,-11,-48,-1,-2,-11,6,-11,-11,-12,-3,-17,10,-9,27,-8,20,-24,15,-39,-2,-38,16,-28,26,-21,3,-19,-14,-38,-13,-3,-31,6,-33,-23,0,-25,23,-19,41,-4,11,-7,-17,-18,-37,-15,-17,-32,-27,-26,-26,20,-35,16,-39,7,-47,-8,-25,2,-48,-13,-17,-15,8,-39,-15,-16,-2,-12,32,-20,-1,-11,-54,-61,-41,-10,-42,-55,14,-36,-12,-81,59,-278,-13,-115,-23,-46","164553,492717,-19,-35,7,-14,20,-16,4,-13,-6,-24,-14,-14,3,-12,34,-7,41,1,16,24,17,12,116,-27,41,-25,12,-37,25,-12,24,-3,7,-16,8,-4,45,2,152,-104,75,-59,17,-9,62,0,27,-15"],"ostrava":["183136,497187,-19,61,-19,16,-62,29,-16,49,3,37,-5,14,-47,37,-13,17,0,22,10,24,95,107,0,29,-87,71,-41,49,-41,34,-15,40,-42,41,-16,58,-29,37,-6,19,9,19,33,33,39,70,28,85,-9,48,5,16,47,53,28,19,7,14,-5,32,-28,36","181310,497225,-18,18,49,18,11,21,16,-1,27,16,24,-3,-15,15,3,6,23,-7,13,11,-8,7,4,4,15,-6,21,5,1,16,38,-9,69,29,9,9,4,28,11,14,39,17,29,24,37,10,31,30,30,6,29,35,21,0,4,-6,-6,-8,8,-4,17,9,-5,12,13,9,19,1,0,-10,13,0,2,11,-23,19,11,4,31,-6,-12,37,12,2,16,-14,11,4,-17,20,7,6,19,0,-18,13,24,2,3,10,-25,6,8,16,-21,-9,-12,5,2,25,15,2,11,-11,4,22,-33,10,5,6,-5,9,12,11,30,5,24,62,46,8,43,21,21,27,38,28,16,28,24,19,53,104,0,25,-7,19,-28,49,-2,76,48,83,-12,84,9,30","182766,498675,98,47,138,43,21,23,5,51,14,23,33,23,105,44,29,59,40,33,6,16,-7,28,-49,46,1,31,63,50","182973,498344,-5,23,-28,36,-15,32,-1,17,13,28,-10,27,-60,40,-21,48,-52,35,-4,27,18,38","182218,498322,-11,57,17,41,23,21,88,51,18,31,13,46,21,18,38,13,86,3,71,33,126,8,136,70","181016,499054,21,4,-4,14,31,8,29,-10,17,13,8,-9,35,-12,2,-7,-17,-11,3,-4,14,0,16,8,-5,14,20,-1,0,-11,15,-16,-14,-14,17,-6,16,1,-2,8,10,15,16,-3,12,4,16,-12,31,-2,25,-15,52,-6,55,-25,47,-37,111,-59,123,-35,31,-22,17,-26,55,-52,16,0,30,-19,36,3,16,-11,20,-3,13,-39,24,-26,30,-72,4,-42,-37,-75,-4,-17,3,-31,4,-12,36,-35,27,-9"]};                       // русла річок, дані © OpenStreetMap
const BG = getComputedStyle(document.documentElement).getPropertyValue("--sky").trim() || "#2b2368";
function makeSky(st, run, count) {
  const cv = $("#sky"), g = cv.getContext("2d"), tip = $("#skt"), bud = $("#bud"), still = matchMedia("(prefers-reduced-motion:reduce)").matches, C = [[94, 240, 192], [255, 230, 107], [255, 138, 100], [255, 96, 160]];
  let V = { x: 0, y: 0, z: 1 }, G = V, man = null, key0 = "", city = "", D = [], T = [], P = [], S = [], RV = [], ZL = [], tags = [], labs = [], stops = [], raf = 0, num0 = 0, goal = 0, W = 0, H = 0, R = 2.4, KM = 30, hov = -1, seenOnce = 0, small = false, X = null, Y = null;
  const lit = new Map, col = p => { let k = p < stops[1] ? 0 : p < stops[2] ? 1 : 2; const f = Math.min(1, Math.max(0, (p - stops[k]) / (stops[k + 1] - stops[k] || 1))); return C[k].map((v, j) => Math.round(v + (C[k + 1][j] - v) * f)).join() };
  const Q = (v, k) => { v = [...v].sort((a, b) => a - b); return v[Math.floor((v.length - 1) * k)] };
  const load = () => {
    city = st.city; D = FLATS.filter(f => f[LAT] && f[PLACE].split("-")[0] === city);
    const p = D.map(f => f[PRICE]), q = k => Q(p, k) || 1; stops = [q(.06), q(.35), q(.65), q(.93)]; T = D.map(f => col(f[PRICE]));
    const at = v => Math.min(100, Math.max(0, (v - 8000) / 520)).toFixed(0) + "%"; bud.style.setProperty("--grad", `linear-gradient(90deg,${stops.map((v, i) => `rgb(${C[i]}) ${at(v)}`).join()})`); seenOnce = 0; fit();
  };
  const fit = () => {
    const r = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W || !D.length) return; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); small = innerWidth <= 940;
    const lo = D.map(f => f[LON]), la = D.map(f => f[LAT]), x0 = Q(lo, .02), x1 = Q(lo, .98), y0 = Q(la, .02), y1 = Q(la, .98), kx = .642;
    const L = small ? 14 : Math.max(620, W * .41), bw = W - L - (small ? 14 : 50), bh = H - (small ? 20 : 130), s = Math.min(bw / ((x1 - x0) * kx), bh / (y1 - y0)), cx = L + bw / 2, cy = (small ? 10 : 76) + bh / 2;
    X = o => cx + (o - (x0 + x1) / 2) * kx * s; Y = a => cy - (a - (y0 + y1) / 2) * s; KM = s / 111.2;
    P = D.map(f => [X(f[LON]), Y(f[LAT])]); R = small ? 1.6 : D.length > 2000 ? 2.4 : 3.4; S = city === "praha" ? SITE.metro.map(m => ({ m, x: X(m[2]), y: Y(m[1]) })) : [];
    RV = RIVER[city].map(l => { let a = 0, b = 0; const o = [], n = l.split(",").map(Number); for (let i = 0; i < n.length; i += 2) { a += n[i]; b += n[i + 1]; o.push([X(a / 1e4), Y(b / 1e4)]) } return o });
    const z = {}; D.forEach((f, i) => { if (f[ZONE] && Z[f[ZONE]]) (z[f[ZONE]] ||= []).push(i) });
    ZL = Object.entries(z).filter(([, l]) => l.length > 4).map(([k, l]) => { const a = l.map(i => P[i][0]), b = l.map(i => P[i][1]); return { k, l, n: Z[k][0], x: Q(a, .5), y: Q(b, .5), b: [Q(a, .05), Q(b, .05), Q(a, .95), Q(b, .95)] } }).sort((a, b) => b.l.length - a.l.length);
    aim(); V = { ...G }; kick();
  };
  const mid = () => small ? W / 2 : W * .7;
  const aim = () => {
    const m = S.find(s => s.m[0] === st.metro), zs = ZL.filter(z => st.zones.has(z.k));
    if (man) G = man; else if (m) G = { x: m.x, y: m.y, z: small ? 5 : 4.2 };
    else if (zs.length) { const b = zs.reduce((a, z) => [Math.min(a[0], z.b[0]), Math.min(a[1], z.b[1]), Math.max(a[2], z.b[2]), Math.max(a[3], z.b[3])], [1e9, 1e9, -1e9, -1e9]), w = (small ? W : W * .56) - 90; G = { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 - (small ? 0 : 14), z: Math.max(1, Math.min(6, w / (b[2] - b[0] + 1), (H - (small ? 70 : 170)) / (b[3] - b[1] + 1))) } }
    else G = { x: mid(), y: H / 2, z: 1 };
  };
  const vx = x => mid() + (x - V.x) * V.z, vy = y => H / 2 + (y - V.y) * V.z;
  const pill = (x, y, w, h, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, h / 2) : g.rect(x, y, w, h); g.fill() }, clash = (a, l, p = 3) => l.some(b => a.x < b.x + b.w + p && b.x < a.x + a.w + p && a.y < b.y + b.h + p && b.y < a.y + a.h + p);
  const line = (l, w) => { g.lineWidth = w; g.beginPath(); l.forEach((q, i) => i ? g.lineTo(vx(q[0]), vy(q[1])) : g.moveTo(vx(q[0]), vy(q[1]))); g.stroke() };
  const step = now => {
    raf = 0; let mv = 0; g.clearRect(0, 0, W, H);
    const k = still ? 1 : .13; V = { x: V.x + (G.x - V.x) * k, y: V.y + (G.y - V.y) * k, z: V.z + (G.z - V.z) * k }; if (Math.abs(G.z - V.z) > .004 || Math.abs(G.x - V.x) + Math.abs(G.y - V.y) > .3) mv = 1;
    const zr = 1 + (V.z - 1) * .3, near = V.z > 2.1, left = small ? 0 : document.querySelector(".ska").getBoundingClientRect().right - cv.getBoundingClientRect().left + 24, top = small ? 4 : 66; if (!seenOnce) seenOnce = now; const age = still ? 9 : (now - seenOnce) / 1000;
    g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#4356b8"; g.lineWidth = Math.min(24, Math.max(small ? 3 : 4, (city === "praha" ? .2 : .06) * KM * V.z)); g.beginPath(); for (const l of RV) l.forEach((q, i) => i ? g.lineTo(vx(q[0]), vy(q[1])) : g.moveTo(vx(q[0]), vy(q[1]))); g.stroke();
    if (S.length) { const by = new Map(S.map(s => [s.m[0], s])); for (const [k, l] of Object.entries(LINES)) { g.strokeStyle = LCOL[k]; g.globalAlpha = near ? .8 : .45; line(l.split(",").map(n => by.get(n)).filter(Boolean).map(s => [s.x, s.y]), small ? 1.6 : 2.4) } g.globalAlpha = 1 }
    const seen = [];
    for (let i = 0; i < D.length; i++) {
      const id = D[i][ID], on = goalSet.has(id) ? 1 : 0, d = Math.hypot(P[i][0] - mid(), P[i][1] - H * .5) / 520, a = Math.min(1, Math.max(0, (age - d * .7) / .4)); let v = lit.get(id) || 0; const n = v + ((a ? on : 0) - v) * (still ? 1 : .17); lit.set(id, n); if (Math.abs(on - n) > .015 || a < 1) mv = 1;
      const x = vx(P[i][0]), y = vy(P[i][1]); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; if (on && a >= 1) seen.push(i);
      g.fillStyle = n > .06 ? `rgba(${T[i]},${.12 + n * .8})` : "rgba(170,160,225,.16)"; g.beginPath(); g.arc(x, y, (R * zr * (.62 + n * .55) + (i === hov ? 5 : 0)) * (a || .001), 0, 7); g.fill();
      if (i === hov) { g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.stroke() }
    }
    tags = []; labs = []; const names = [], ctl = small ? [] : [{ x: W - 330, y: 60, w: 330, h: 66 }];
    for (const s of S) {
      const on = s.m[0] === st.metro, r = on ? 11 : (small ? 2 : 3) * zr, x = vx(s.x), y = vy(s.y); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
      if (!near && !on) { g.globalAlpha = .7; g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, r * .75, 0, 7); g.fill(); g.globalAlpha = 1; continue }
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? "#fff" : BG; g.fill(); g.lineWidth = on ? 5 : 2; g.strokeStyle = on ? LCOL[s.m[3][0]] : "#fff"; g.stroke();
      g.font = `700 ${on ? 19 : 13}px Onest,sans-serif`; const w = g.measureText(s.m[0]).width; names.push({ x: x - w / 2, y: y - r - 25, w, h: 18, t: s.m[0], on, cx: x, cy: y - r - 9 });
    }
    if (near || goal && goal <= 45) {                                     // зблизька: ціна кожної квартири
      g.font = `700 ${small ? 12 : 13}px Onest,sans-serif`; const keep = names.filter(n => n.on);
      for (const i of seen) {
        if (tags.length > (small ? 34 : 90)) break; const t = kk(D[i][PRICE]), w = g.measureText(t).width + 16, h = small ? 21 : 23, x = vx(P[i][0]) - w / 2, y = vy(P[i][1]) - h / 2, b = { x, y, w, h, i, t };
        if (x < left || x + w > W - 4 || y < top || y + h > H - 4 || clash(b, tags) || clash(b, keep) || clash(b, ctl)) continue; tags.push(b);
      }
      for (const b of tags) { pill(b.x - (b.i === hov ? 2 : 0), b.y - (b.i === hov ? 2 : 0), b.w + (b.i === hov ? 4 : 0), b.h + (b.i === hov ? 4 : 0), b.i === hov ? "#fff" : `rgb(${T[b.i]})`); g.fillStyle = "#1c1637"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 1); g.textBaseline = "alphabetic" }
    }
    g.textAlign = "center"; const drawn = []; for (const n of names) if (n.on || !clash(n, tags, 1) && !clash(n, drawn, 4)) { drawn.push(n); g.font = `700 ${n.on ? 19 : 13}px Onest,sans-serif`; g.lineWidth = 5; g.strokeStyle = BG; g.fillStyle = "#fff"; g.strokeText(n.t, n.cx, n.cy); g.fillText(n.t, n.cx, n.cy) }
    if (!near && !st.metro) {                                                     // здалека: райони й скільки там підходить
      const f1 = `700 ${small ? 11 : 14}px Onest,sans-serif`, f2 = `500 ${small ? 11 : 14}px Onest,sans-serif`, h = small ? 21 : 27;
      for (const z of ZL) {
        const c = z.c || 0, nm = z.n; g.font = f1; const a = g.measureText(nm).width; g.font = f2; const t = small ? "" : num(c), w = a + g.measureText(t).width + (small ? 15 : 29), x0 = vx(z.x) - w / 2, y0 = vy(z.y) - h / 2; let b = null;
        for (const [dx, dy] of [[0, 0], [0, -h], [0, h], [w * .5, 0], [-w * .5, 0], [w * .5, -h], [-w * .5, h], [w * .5, h], [-w * .5, -h]]) { const q = { x: x0 + dx, y: y0 + dy, w, h, z }; if (q.x > left && q.x + w < W - 6 && q.y > top && q.y + h < H - (small ? 46 : 8) && !clash(q, labs) && !clash(q, tags) && !clash(q, ctl)) { b = q; break } }
        if (!b) continue; labs.push(b); g.globalAlpha = c ? 1 : .45; const on = hovZ === z.k; pill(b.x, b.y, w, h, on ? "#fff" : "rgba(20,14,56,.86)"); g.textAlign = "left"; g.textBaseline = "middle"; g.font = f1; g.fillStyle = on ? "#1c1637" : "#fff"; g.fillText(nm, b.x + (small ? 8 : 11), b.y + h / 2 + 1); g.font = f2; g.fillStyle = on ? "#5b5480" : "#b9aef0"; g.fillText(t, b.x + a + (small ? 13 : 18), b.y + h / 2 + 1); g.textBaseline = "alphabetic"; g.globalAlpha = 1;
      }
    }
    if (!small) { const e = left - 24, l = g.createLinearGradient(e - 60, 0, e + 60, 0); l.addColorStop(0, BG); l.addColorStop(1, BG + "00"); g.fillStyle = l; g.fillRect(0, 0, e + 60, H); const t = g.createLinearGradient(0, 56, 0, 92); t.addColorStop(0, BG); t.addColorStop(1, BG + "00"); g.fillStyle = t; g.fillRect(0, 0, W, 92) }
    num0 += (goal - num0) * (still ? 1 : .22); if (Math.abs(goal - num0) > .5) mv = 1; else num0 = goal; $("#skn").textContent = num(num0); if (mv) raf = requestAnimationFrame(step);
  };
  let goalSet = new Set, hovZ = ""; const kick = () => { raf ||= requestAnimationFrame(step) };
  const inside = (l, x, y, p) => l.find(b => x >= b.x - p && x <= b.x + b.w + p && y >= b.y - p && y <= b.y + b.h + p);
  const find = (x, y, touch) => {
    const t = inside(tags, x, y, touch ? 5 : 1); if (t) return { i: t.i }; const l = inside(labs, x, y, touch ? 6 : 1); if (l) return { z: l.z };
    let b = null, m = touch ? 20 : 11; if (V.z > 2.1) for (const s of S) { const d = Math.hypot(vx(s.x) - x, vy(s.y) - y); if (d < m) { m = d; b = { s } } } if (b) return b;
    m = touch ? 22 : 11; let k = -1; for (let i = 0; i < P.length; i++) if (goalSet.has(D[i][ID])) { const d = Math.hypot(vx(P[i][0]) - x, vy(P[i][1]) - y); if (d < m) { m = d; k = i } } return k < 0 ? null : { i: k };
  };
  let shownId = "";
  const show = (h, tap) => {
    if (hovZ !== (h?.z?.k || "")) { hovZ = h?.z?.k || ""; kick() }
    if (!h) { tip.hidden = true; shownId = ""; if (hov >= 0) { hov = -1; kick() } return }
    const key = h.s ? "m" + h.s.m[0] : h.z ? "z" + h.z.k : D[h.i][ID], one = "i" in h; hov = one ? h.i : -1; kick();
    if (key !== shownId) {
      shownId = key; tip.onclick = null;
      if (h.s) { tip.className = "st"; const c = count(h.s.m[0]); tip.innerHTML = `<div><b>${E(h.s.m[0])}</b>${num(c)} ${pl(c, "квартира", "квартири", "квартир")} найближче саме сюди</div>` }
      else if (h.z) { tip.className = "st"; const m = (MED[h.z.k] || {})["2+kk"]; tip.innerHTML = `<div><b>${E(h.z.n)}</b>${num(h.z.c || 0)} ${pl(h.z.c || 0, "квартира", "квартири", "квартир")}${m ? `<br>2+kk зазвичай ${K(m)}` : ""}</div>` }
      else { const f = D[h.i]; tip.className = tap === true ? "tap" : tap || ""; tip.innerHTML = `${f[IMG] ? `<img src="${E(pic(f[IMG]))}" alt="" referrerpolicy="no-referrer">` : ""}<div><b>${K(f[PRICE])}</b>${E(f[LAY])}${f[AREA] ? `, ${f[AREA]} м²` : ""}<br>${E(where(f))}</div>`; tip.onclick = () => open(f) }
    }
    tip.hidden = false; const x = vx(h.s ? h.s.x : h.z ? h.z.x : P[h.i][0]), y = vy(h.s ? h.s.y : h.z ? h.z.y : P[h.i][1]), oy = cv.offsetTop, w = tip.offsetWidth, hh = tip.offsetHeight, bw = tip.parentElement.clientWidth; tip.style.left = Math.max(10, Math.min(bw - w - 10, x - w / 2)) + "px"; tip.style.top = (y + oy - hh - 20 > (small ? oy : 60) ? y + oy - hh - 20 : y + oy + 20) + "px";
  };
  /* поки людина нічого не чіпала, показуємо приклад: цятка це квартира з фото й ціною */
  let demoT = 0, demoN = 0; const demoOff = () => { if (demoT < 0) return; clearTimeout(demoT); demoT = -1; if (tip.classList.contains("demo")) show(null) };
  const demo = () => {
    if (demoT < 0) return; const ok = [...P.keys()].filter(i => goalSet.has(D[i][ID]) && D[i][IMG] && !D[i][SUS] && D[i][PRICE] < 32000 && vx(P[i][0]) > (small ? W * .2 : W * .56) && vx(P[i][0]) < W * .86 && vy(P[i][1]) > H * .66 && vy(P[i][1]) < H * .88);
    if (ok.length && !document.hidden && !dlg.open) show({ i: ok[(demoN * 37 + 11) % ok.length] }, "demo"); if (++demoN < 6) demoT = setTimeout(demo, 4200);
  };
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }, box = cv.parentElement, free = e => e.target === cv || e.target.classList.contains("skw") || e.target.closest(".ska,.skb") && !e.target.closest("button,input,label,a");
  let last = "mouse", drag = null, moved = false;
  const clamp = v => ({ z: Math.max(1, Math.min(9, v.z)), x: Math.max(0, Math.min(W * 1.2, v.x)), y: Math.max(-H * .2, Math.min(H * 1.2, v.y)) }), zoom = k => { const z = Math.max(1, Math.min(9, G.z * k)); man = z <= 1 ? { x: mid(), y: H / 2, z: 1 } : clamp({ ...G, z }); show(null); aim(); kick() };
  box.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    if (drag) { const [x, y] = pos(e), dx = x - drag.x, dy = y - drag.y; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; show(null); box.style.cursor = "grabbing"; man = clamp({ x: drag.v.x - dx / V.z, y: drag.v.y - dy / V.z, z: drag.v.z }); aim(); V = { ...G }; kick(); return }
    const h = free(e) ? find(...pos(e)) : null; if (h) demoOff(); else if (demoT >= 0) return; box.style.cursor = h ? "pointer" : V.z > 1.05 && e.target === cv ? "grab" : ""; show(h);
  });
  box.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && demoT < 0) show(null) }); box.addEventListener("pointerdown", e => { last = e.pointerType; demoOff(); moved = false; if (last === "mouse" && free(e) && V.z > 1.05) { const [x, y] = pos(e); drag = { x, y, v: { ...V } }; e.preventDefault() } }); addEventListener("pointerup", () => { drag = null });
  box.addEventListener("click", e => {
    if (moved) { moved = false; return } if (!free(e)) return; const touch = last !== "mouse", h = find(...pos(e), touch);
    if (h?.s) { st.metro = st.metro === h.s.m[0] ? "" : h.s.m[0]; st.zones.clear(); show(null); run(); hit("map") } else if (h?.z) { st.metro = ""; st.q = ""; st.zones.clear(); st.zones.add(h.z.k); show(null); run(); hit("map") } else if (h) { if (touch) show(h, true); else { show(null); open(D[h.i]) } } else show(null);
  });
  $("#skc").onclick = e => { const k = e.target.closest("button")?.dataset.k; if (!k) return; demoOff(); if (k === "big") $("#mbig").click(); else if (k === "all") { man = null; if (st.metro || st.zones.size) { st.metro = ""; st.zones.clear(); run() } else { aim(); kick() } } else zoom(k === "+" ? 1.7 : 1 / 1.7) };
  let tm = 0; bud.addEventListener("input", () => { demoOff(); const v = +bud.value; st.max = v >= 60000 ? 0 : v; budText(); clearTimeout(tm); tm = setTimeout(run, 60) });
  const budText = () => { $("#budl").textContent = st.max ? `Бюджет: до ${K(st.max)} на місяць` : "Бюджет: будь-який" };
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) fit() }, 150) }); new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) fit() }).observe(cv);
  if (!still) demoT = setTimeout(demo, 2200);
  return got => {
    goalSet = new Set(got.map(f => f[ID])); goal = got.length; const key = st.city + st.metro + [...st.zones]; if (key !== key0) { if (key0) demoOff(); key0 = key; man = null; show(null) } if (st.city !== city) load(); if (document.activeElement !== bud || !st.max) bud.value = st.max ? Math.min(60000, st.max) : 60000; budText();
    const per = new Map; for (const f of got) per.set(f[ZONE], (per.get(f[ZONE]) || 0) + 1); for (const z of ZL) z.c = per.get(z.k) || 0;
    const place = st.metro || [...st.zones].map(z => Z[z][0]).join(", "); let b = $("#mst"); if (place) { if (!b) { b = document.createElement("button"); b.id = "mst"; b.type = "button"; b.className = "mst"; $(".skn").after(b); b.onclick = () => { st.metro = ""; st.zones.clear(); run() } } const m = SITE.metro.find(x => x[0] === st.metro); b.innerHTML = `${m ? `<i style="background:${LCOL[m[3][0]]}"></i>` : ""}<span>${E(place)}</span> <em aria-label="прибрати">×</em>` } else b?.remove();
    $("#sks").textContent = pl(goal, "квартира", "квартири", "квартир") + (st.metro ? " біля метро, до 10 хв пішки" : " на мапі"); aim(); kick();
  };
}
/* ---- фільтр: ті самі правила рахує бот, коли надсилає сповіщення (web_push.py) ---- */
const layKey = l => /^(5|6)/.test(l) ? "5+" : /^(\d\+(kk|1)|Кімната)$/.test(l) ? l : "Інше";
const FLAGS = { own: "без агентства", pets: "можна з твариною", stay: "з пропискою", noat: "без ательє", deal: "дешевше за ринок", furn: "з меблями", out: "з балконом чи терасою", park: "з паркуванням", lift: "з ліфтом", near: "біля метро" };
const KEYS = [...Object.keys(FLAGS), "fee"];
const clean = o => ({ city: o.city || "praha", zones: [...o.zones || []], lay: [...o.lay || []].map(l => /^\d/.test(l) ? l : /^\u041a/.test(l) ? "Кімната" : "Інше"), min: o.min || 0, max: o.max || 0, area: o.area || 0, metro: o.metro || "", q: o.q || "", ...Object.fromEntries(KEYS.map(k => [k, !!o[k]])) });
const feeOf = f => { const a = (f[COST] || [0])[0]; return a < 0 ? 0 : a || (SITE.fee || {})[layKey(f[LAY])] || 0 };
const fits = (o, f, noPlace) => {
  const x = f[XTR] || 0, p = f[PRICE] + (o.fee ? feeOf(f) : 0), z = o.zones, l = o.lay, has = (s, v) => s.has ? s.has(v) : s.includes(v), nz = s => s.size ?? s.length;
  return f[PLACE].split("-")[0] === o.city && (!nz(l) || has(l, layKey(f[LAY]))) && p >= o.min && (!o.max || p <= o.max) && (!o.own || f[OWN]) && (!o.pets || f[PETS]) && (!o.stay || f[RES] === 1) && (!o.noat || (f[RES] !== 2 && f[RES] !== 4))
    && (!o.deal || (f[DEAL] && !f[SUS])) && (!o.furn || (x & 3) === 1 || (x & 3) === 2) && (!o.out || x & 4) && (!o.park || x & 8) && (!o.lift || x & 16) && (!o.area || f[AREA] >= o.area) && (!o.near || nearM(f))
    && (noPlace || (!nz(z) || has(z, f[ZONE])) && (!o.metro || nearM(f) === o.metro) && (!o.q || flat(f[PART] + " " + f[STREET]).includes(o.q)));
};
const words = o => {
  const z = o.zones.map(k => (Z[k] || [])[0]).filter(Boolean), a = [o.lay.map(l => l === "Кімната" ? "кімната" : l === "Інше" ? "інше планування" : l).join(" або ") || "будь-яке планування", o.metro ? `${CITY[o.city]}, метро ${o.metro}` : z.length ? (o.city === "praha" ? "" : CITY[o.city] + ", ") + z.slice(0, 4).join(", ") + (z.length > 4 ? ` і ще ${z.length - 4}` : "") : CITY[o.city]];
  if (o.min) a.push(`від ${K(o.min)}`); if (o.max) a.push(`до ${K(o.max)}${o.fee ? " з комунальними" : ""}`); if (o.area) a.push(`від ${o.area} м²`); if (o.q) a.push(`«${o.q}»`);
  for (const k in FLAGS) if (o[k]) a.push(FLAGS[k]); return a.join(", ");
};
const botLink = o => {
  const d = o.city === "praha" ? o.zones.map(z => z.split("-")[1]).join("x") : "";
  const code = { "1+kk": "1kk", "1+1": "11", "2+kk": "2kk", "2+1": "21", "3+kk": "3kk", "3+1": "31", "4+kk": "4p", "4+1": "4p", "5+": "4p", "Кімната": "oth", "Інше": "oth" };
  const l = [...new Set(o.lay.map(x => code[x]))].join("y") || "x", own = o.own ? "_o" : "", m = Math.min(o.max, 999999), s = `sq_${o.city}${d}_${l}_${m}${own}`;
  return BOT + (s.length <= 64 ? s : `sq_${o.city}_${l}_${m}${own}`);
};
const metroOf = f => { let b = 3, n = ""; if (f[LAT] && f[PLACE].startsWith("praha")) for (const s of SITE.metro) { const d = kmTo(f, s); if (d < b) { b = d; n = s[0] } } return n ? `<dt>Найближче метро</dt><dd>${E(n)}, ${b < 1 ? Math.round(b * 20) * 50 + " м" : String(Math.round(b * 10) / 10).replace(".", ",") + " км"} по прямій</dd>` : "" };

/* ---- сповіщення в браузер, без Telegram ---- */
const nd = document.createElement("dialog"); nd.className = "sm"; nd.setAttribute("aria-label", "Повідомлення"); document.body.append(nd);
nd.addEventListener("click", e => { if (e.target === nd || e.target.closest(".x")) nd.close() });
const box = h => { nd.innerHTML = `<button class="x" type="button" aria-label="Закрити">×</button>${h}`; if (!nd.open) nd.showModal() };
const post = async (p, b, ms = 30000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(SITE.api + p, { method: "POST", credentials: "omit", signal: c.signal, body: JSON.stringify(b) }); if (!r.ok) throw r.status; return await r.json() } finally { clearTimeout(t) } };
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), INAPP = /FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(navigator.userAgent);
const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const subNow = async () => canPush() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null : null;
const sendSub = (s, f) => post("/s/push", { s: s.toJSON(), f, l: RUS ? "ru" : "uk", v: Object.fromEntries([...favs].map(i => byId.get(i)).filter(Boolean).slice(0, 50).map(x => [x[ID], x[PRICE]])) });
async function syncFavs() { const p = lsGet("zp_push"); if (!p || !SITE.api) return; try { const s = await subNow(); if (!s) return lsSet("zp_push", null); await sendSub(s, p.f); lsSet("zp_push", { f: p.f, t: Date.now() }) } catch { } }
if (Date.now() - (lsGet("zp_push")?.t || Date.now()) > 864e5) syncFavs();
const u8 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function turnOn(f) {
  if (await Notification.requestPermission() !== "granted") throw "no";
  await navigator.serviceWorker.register("sw.js"); const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
  if (s && lsGet("zp_key") !== srv.push) { await s.unsubscribe(); s = null }
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(srv.push) });
  await sendSub(s, f); lsSet("zp_key", srv.push); lsSet("zp_push", { f, t: Date.now() }); hit("push");
}
async function notify(f = clean(st || {}), msg = "") {
  let on = lsGet("zp_push"); if (on && !await subNow().catch(() => null)) { lsSet("zp_push", null); on = null }
  const same = on && words(clean(on.f)) === words(f), ready = srv.push && SITE.api, blocked = canPush() && Notification.permission === "denied";
  const why = !ready ? "Сповіщення в браузері зараз недоступні. Спробуй трохи пізніше або обери Telegram." : !canPush() ? (INAPP ? "Цей вбудований браузер не вміє сповіщень. Відкрий сайт у Chrome або Safari, або обери Telegram." : APPLE ? "На iPhone спершу додай сайт на екран: кнопка «Поділитися» внизу, потім «На початковий екран». Відкрий сайт звідти й натисни цю кнопку ще раз." : "Цей браузер не вміє сповіщень. Відкрий сайт у Chrome, Edge чи Firefox, або обери Telegram.") : blocked ? "Сповіщення для сайту заблоковані. Дозволь їх у налаштуваннях сайту: значок ліворуч від адреси." : "";
  box(`<h3>${same ? "Сповіщення увімкнено" : "Сповіщати про нові квартири"}</h3><p class="wh">${E(words(f))}</p>${on && !same ? `<p class="m">Зараз сповіщаємо про інше: ${E(words(clean(on.f)))}.</p>` : ""}${msg ? `<p class="${msg[0]}">${msg[1]}</p>` : ""}${why && !same ? `<p>${why}</p>` : ""}
<div class="act">${same ? '<button class="btn" type="button" data-off>Вимкнути</button>' : why ? "" : `<button class="btn" type="button" data-on>${on ? "Змінити на цей пошук" : "Увімкнути в цьому браузері"}</button>`}${on && !same ? '<button class="btn o" type="button" data-off>Вимкнути</button>' : ""}<a class="btn o" href="${botLink(f)}">Отримувати в Telegram</a></div>
<p class="m">${same ? "Напишемо також, якщо подешевшає збережена квартира. " : "Безкоштовно, без реєстрації, пошти й телефону. "}Вночі, з 22 до 8, мовчимо. Щоб змінити умови, обери інші фільтри на головній і натисни «Сповіщати про нові».</p>`);
  const go = (sel, fn) => { const b = $(sel, nd); if (b) b.onclick = async () => { b.disabled = true; b.textContent = "Хвилинку…"; await fn() } };
  go("[data-on]", () => turnOn(f).then(() => notify(f, ["good", "Готово. Зараз прийде перше сповіщення, щоб було видно, як це виглядає."]), x => notify(f, ["warn", x === "no" ? "Браузер не дістав дозволу. Натисни ще раз і обери «Дозволити»." : "Не вийшло з’єднатися. Спробуй за кілька хвилин або обери Telegram."])));
  go("[data-off]", async () => { try { const s = await subNow(); if (s) { post("/s/push", { off: s.endpoint }).catch(() => { }); await s.unsubscribe() } } catch { } lsSet("zp_push", null); notify(f, ["good", "Вимкнули й видалили адресу браузера в себе."]) });
}
document.addEventListener("click", e => { const a = e.target.closest('a[href="#spovishchennya"]'); if (a) { e.preventDefault(); notify() } });

/* ---- відповідь власника: переклад і готова відповідь чеською ---- */
function replyUI(box) {
  if (!srv.reply || !SITE.api) { box.innerHTML = `<p>Скинь повідомлення власника боту: він перекладе й складе відповідь чеською.</p><div class="act"><a class="btn" href="${BOT}site_reply">Відкрити бота</a></div>`; return }
  const id = "r" + (++seq), L = lsGet("zp_ltr") || {}, ans = {};
  const P = { pair: "2", par1: "2", two: "2", fam1: "3", three: "3", fam2: "4", fam3: "4", four: "4" }[L.who]; if (P) ans.people = P; if (L.job) ans.job = L.job; if (L.pets) ans.pets = L.pets; if (L.when === "now" || L.when === "next") ans.movein = L.when; if (L.when === "date" && L.date > new Date().toISOString().slice(0, 10)) ans.movein = L.date;
  box.innerHTML = `<div class="ltr rp"><label class="lab" for="${id}">Встав сюди повідомлення власника</label><textarea id="${id}" lang="cs" maxlength="3500" placeholder="Dobrý den, byt je ještě volný. Kolik vás bude?"></textarea><div class="act"><button class="btn" type="button" data-go>Перекласти й скласти відповідь</button></div><div class="out" aria-live="polite"></div></div>`;
  const ta = $("textarea", box), out = $(".out", box), b = $("[data-go]", box); let ints = null, tr = "";
  const WARN = { money: "Обережно: схоже, просять гроші. Не плати, поки не побачиш квартиру, власника й договір.", nopets: "Схоже, з тваринами тут не можна.", foreign: "Схоже, тут не здають іноземцям. Не гай часу, подивись інші квартири.", taken: "Схоже, квартиру вже здали.", docs: "Скан паспорта до перегляду краще не надсилати." };
  const show = d => {
    out.innerHTML = `${tr ? '<p class="lab">Що тобі написали</p><div class="uk tr"></div>' : '<p class="warn">Переклад зараз не вийшов, спробуй за кілька хвилин.</p>'}${ints.map(k => WARN[k] ? `<p class="warn">${WARN[k]}</p>` : "").join("")}${d.ask.map(a => `<fieldset class="fld"><legend>${E(a.q)}</legend><div class="chips">${a.o.map(([v, t]) => `<button class="chip" type="button" data-k="${E(a.k)}" data-v="${E(v)}" aria-pressed="${ans[a.k] === v}">${E(t)}</button>`).join("")}</div></fieldset>`).join("")}${d.cz ? `<label class="lab" for="${id}c">Готова відповідь чеською</label><textarea id="${id}c" lang="cs" spellcheck="false"></textarea><div class="act"><button class="btn" type="button" data-cp>Скопіювати</button></div><p class="lab">Що тут написано</p><div class="uk me"></div>` : ""}`;
    if (tr) $(".tr", out).textContent = tr; if (d.cz) { $("#" + id + "c").value = d.cz; $(".me", out).textContent = d.me }
  };
  const ask = async first => {
    const t = ta.value.trim(); if (first && t.length < 5) { ta.focus(); return }
    if (first) { b.disabled = true; b.textContent = "Перекладаємо…" }
    try { const d = await post("/s/reply", { ...(first ? { t } : { i: ints }), a: ans, n: String((lsGet("zp_ltr") || {}).name || "").trim(), l: RUS ? "ru" : "uk" }, 45000); if (first) { ints = d.i; tr = d.tr; hit("reply") } show(d) }
    catch (x) { out.innerHTML = `<p class="warn">${x === 429 ? "Забагато запитів поспіль. Спробуй за кілька хвилин." : "Не вийшло з’єднатися. Спробуй за кілька хвилин."}</p>` }
    b.disabled = false; b.textContent = "Перекласти й скласти відповідь";
  };
  b.onclick = () => ask(true);
  out.onclick = async e => { const c = e.target.closest("[data-k]"), p = e.target.closest("[data-cp]"); if (c) { ans[c.dataset.k] = c.dataset.v; ask(false) } else if (p) { const x = $("#" + id + "c"); try { await navigator.clipboard.writeText(x.value) } catch { x.select(); document.execCommand("copy") } p.textContent = "Скопійовано"; setTimeout(() => p.textContent = "Скопіювати", 1800) } };
}

/* ---- пошук ---- */
let st = null, mapSet = null, showOnMap = () => { };
const favCount = () => { const b = $("#onlyfav"); if (b) b.textContent = "Збережені" + (favs.size ? " " + favs.size : "") };
if ($("#find")) {
  const EMPTY = { min: 0, max: 0, area: 0, ...Object.fromEntries(KEYS.map(k => [k, false])), fav: false, fresh: false, q: "", metro: "" };
  st = { city: "praha", zones: new Set(), lay: new Set(), ...EMPTY, sort: "new" };
  const old = lsGet("zp_st"); let back = false;
  if (old) { const o = clean(old); if (CITY[o.city]) { Object.assign(st, o, { zones: new Set(o.zones.filter(z => Z[z])), lay: new Set(o.lay) }); if (o.metro && !SITE.metro.some(m => m[0] === o.metro)) st.metro = ""; back = !location.hash && words(o) !== words(clean({})) } }
  let shown = 12, got = [], sky = null;
  const LAYS = ["1+kk", "1+1", "2+kk", "2+1", "3+kk", "3+1", "4+kk", "4+1", "5+", "Кімната", "Інше"], LNAME = { "5+": "5 і більше", "Кімната": "Кімната в квартирі", "Інше": "Інше планування" };
  $("#lays").innerHTML = LAYS.map(l => `<button class="chip" type="button" data-l="${l}">${LNAME[l] || l}</button>`).join("");
  const zonesOf = c => Object.entries(Z).filter(([, z]) => z[1] === c);
  const drawZones = () => {
    $("#zones").innerHTML = `<button class="chip" type="button" data-z="">${{ praha: "Уся Прага", brno: "Усе Брно", ostrava: "Уся Острава" }[st.city]}</button>` + zonesOf(st.city).map(([k, z]) => `<button class="chip" type="button" data-z="${k}">${E(z[0])}<small>${z[2]}</small></button>`).join("");
  };
  const CHIPS = [["#onlyfav", "fav"], ["#fresh", "fresh"], ...KEYS.map(k => ["#" + k, k])].filter(([i]) => $(i));
  if (!srv.x) for (const k of ["furn", "out", "park", "lift"]) $("#" + k).hidden = true;
  const paint = () => {
    $$("#cities .chip,#mcity .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === st.city));
    $$("#zones .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.z ? st.zones.has(b.dataset.z) : !st.zones.size));
    $$("#lays .chip").forEach(b => b.setAttribute("aria-pressed", st.lay.has(b.dataset.l)));
    for (const [i, k] of CHIPS) $(i).setAttribute("aria-pressed", st[k]);
    $("#dzt").textContent = st.zones.size ? [...st.zones].map(z => Z[z][0]).join(", ") : { praha: "уся Прага", brno: "усе Брно", ostrava: "уся Острава" }[st.city];
    const ex = ["fee", "noat", "furn", "out", "park", "lift", "near"].filter(k => st[k]).length + !!st.area; $("#xn").textContent = ex || "";
    if (document.activeElement !== $("#area")) $("#area").value = st.area || "";
    if (document.activeElement !== $("#min")) $("#min").value = st.min ? num(st.min) : "";
    if (document.activeElement !== $("#max")) $("#max").value = st.max ? num(st.max) : "";
  };
  const SORT = { new: (a, b) => a[SEEN] < b[SEEN] ? 1 : -1, cheap: (a, b) => a[PRICE] - b[PRICE], deal: (a, b) => b[DEAL] - a[DEAL], big: (a, b) => b[AREA] - a[AREA] };
  const draw = () => { $("#ls").innerHTML = got.slice(0, shown).map(card).join("") || (st.fav ? (gone().length ? "" : `<div class="none"><h3>Тут будуть збережені квартири</h3><p>Натисни сердечко на картці. Покажемо, якщо ціна зміниться або оголошення знімуть.</p></div>`) : "") || `<div class="none"><h3>Зараз таких квартир немає</h3><p>Спробуй підняти ціну або додати сусідній район. Або натисни «Сповіщати про нові»: напишемо, щойно з’явиться.</p></div>`; if (st.fav) $("#ls").insertAdjacentHTML("beforeend", gone().map(goneCard).join("")); $("#mo").hidden = got.length <= shown; arrows(); if (mapSet) mapSet(got) };
  var run = () => {
    shown = 12;
    const all = FLATS.filter(f => fits(st, f)), nw = all.filter(isNew); if (!nw.length) st.fresh = false;
    got = st.fav ? FLATS.filter(f => favs.has(f[ID])) : st.fresh ? nw : all; const fb = $("#fresh"); fb.hidden = !nw.length; fb.textContent = "Нові для тебе " + num(nw.length);
    if (!st.fav) lsSet("zp_st", clean(st));
    got.sort(SORT[st.sort]); if (sky) sky(got);
    const one = st.lay.size === 1 && [...st.lay][0], z = st.zones.size === 1 ? [...st.zones][0] : st.zones.size ? "" : st.city, m = one && (MED[z] || {})[one];
    $("#cnt").textContent = st.fav ? "Збережені квартири: " + num(got.length + gone().length) : "Знайшли квартир: " + num(got.length);
    $("#typ").textContent = (back ? "Відкрили твій минулий пошук. " : "") + (st.fee ? "Ціна разом із комунальними: де їх не вказано, додаємо типові. " : "") + (["furn", "out", "park", "lift"].some(k => st[k]) ? "Показуємо лише ті, де зручності прямо вказані в оголошенні. " : "") + (st.metro ? `Найближче метро ${st.metro}, до ${Math.round(WALK * 1000)} м по прямій. ` : "") + (m ? `Типова ціна ${one} тут ${K(m)}. ` : "") + (st.stay ? "Показуємо лише ті, де прямо написано, що підтвердження житла дають. В інших запитай власника. " : "") + (st.pets ? "Показуємо лише ті, де прямо написано, що з твариною можна. " : "") + (st.q ? `Пошук за словом «${st.q}». ` : "") + (Date.now() / 1e3 - SITE.when > 86400 ? "Дані старші за добу, частину могли вже здати." : "Оновлюємо кожні 30 хвилин.");
    back = false; paint(); favCount(); draw();
  };
  const tog = (s, v) => s.has(v) ? s.delete(v) : s.add(v);
  const setCity = c => { if (c !== st.city) { st.city = c; st.metro = ""; st.zones.clear(); drawZones() } };
  $("#cities").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { st.q = ""; st.fav = false; setCity(b.dataset.c); run() } };
  $("#zones").onclick = e => { const b = e.target.closest("[data-z]"); if (b) { st.q = ""; b.dataset.z ? tog(st.zones, b.dataset.z) : st.zones.clear(); run() } };
  $("#lays").onclick = e => { const b = e.target.closest("[data-l]"); if (b) { tog(st.lay, b.dataset.l); run() } };
  for (const [i, k] of CHIPS) $(i).onclick = () => { st[k] = !st[k]; run() };
  $("#go").onclick = () => notify();
  $("#area").addEventListener("input", e => { const n = Math.min(500, +e.target.value.replace(/\D/g, "").slice(0, 3) || 0); e.target.value = n || ""; st.area = n; clearTimeout(st.t); st.t = setTimeout(run, 350) });
  for (const k of ["min", "max"]) {
    $("#" + k).addEventListener("input", e => { const n = +e.target.value.replace(/\D/g, "").slice(0, 7) || 0; e.target.value = n ? num(n) : ""; st[k] = n; clearTimeout(st.t); st.t = setTimeout(run, 350) });
  }
  $("#sort").onchange = e => { st.sort = e.target.value; run() };
  $("#mo").onclick = () => { shown += 12; draw() };
  $("#reset").onclick = () => { Object.assign(st, EMPTY); st.zones.clear(); st.lay.clear(); $("#say").value = ""; run() };

  /*uk-ru-off*/ /* «напиши словами» */
  const CYR = { "жижк": "zizkov", "виноград": "vinohrady", "виногр": "vinohrady", "сміхов": "smichov", "смихов": "smichov", "карлін": "karlin", "карлин": "karlin", "голешов": "holesovice", "дейвіц": "dejvice", "дейвиц": "dejvice", "летнян": "letnany", "нусле": "nusle", "вршовиц": "vrsovice", "вршовіц": "vrsovice", "лібен": "liben", "либен": "liben", "височан": "vysocany", "бубенеч": "bubenec", "стодулк": "stodulky", "порубa": "poruba", "поруб": "poruba", "модржан": "modrany", "простейов": "prosek", "просек": "prosek", "ходов": "chodov", "гае": "haje" };
  const understand = raw => {
    let t = " " + raw.toLowerCase().replace(/\u00a0/g, " ").replace(/к\s*к\b/g, "kk") + " ", p = flat(t);
    Object.assign(st, EMPTY); st.zones.clear(); st.lay.clear();
    if (/брно|brno/.test(t)) setCity("brno"); else if (/остра|ostrav/.test(t)) setCity("ostrava"); else if (/пра[гз]|praha|prague/.test(p + t)) setCity("praha");
    const known = new Set(LAYS), put = l => known.has(l) && st.lay.add(l);
    for (const m of p.matchAll(/(\d)\s*\+\s*(kk|1)/g)) +m[1] >= 5 ? put("5+") : put(m[1] + "+" + m[2]);
    const W = [[/одн[уоа]шк|однок|1[- ]?кімн|1[- ]?комн/, 1], [/дв[уі]шк|двок|двухк|двохк|2[- ]?кімн|2[- ]?комн/, 2], [/тр[ьеё]?[оё]?шк|трьохк|трикімн|трехк|трёхк|3[- ]?кімн|3[- ]?комн/, 3], [/чотир|четыр|4[- ]?кімн|4[- ]?комн/, 4]];
    if (!st.lay.size) for (const [rx, n] of W) if (rx.test(t)) { put(n + "+kk"); put(n + "+1") }
    if (/(^|\s)кімнат[ауи]\s|комнат[ау]\s/.test(t) && !st.lay.size) put("Кімната");
    const price = (a, k) => { let n = +a.replace(/[\s.]/g, "").replace(",", "."); if (k || n < 200) n *= 1000; return n >= 3000 && n <= 500000 ? n : 0 };
    const sq = t.match(/(\d{2,3})\s*(?:м2|м²|m2|m²|кв|метр)/); if (sq) st.area = +sq[1]; t = t.replace(/(?:від|от)?\s*\d{2,3}\s*(?:м2|м²|m2|m²|кв\S*|метр\S*)/g, " "); const N = "(\\d[\\d\\s.,]*?)\\s*(тис|тыс|тис|k|к|т)?(?=[^\\dа-яіїєa-z+]|$|\\s)";
    let m = t.match(new RegExp("(?:до|max|макс\\S*|не більше|не больше|do)\\s*" + N)); if (m) st.max = price(m[1], m[2]);
    m = t.match(new RegExp("(?:від|вiд|от|od)\\s*" + N)); if (m) st.min = price(m[1], m[2]);
    if (!st.max && !st.min) { m = t.match(/(?:^|\s)(\d{2}[\s.]?\d{3})(?!\d)/) || t.match(/(?:^|\s)(\d{1,2})\s*(тис|тыс|k)/); if (m) st.max = price(m[1], m[2]) }
    for (const x of p.matchAll(/(?:praha|прага|праз[іе]|праге)\s*-?\s*(\d{1,2})(?!\d|\s*(?:\+|тис|тыс|000))/g)) if (Z["praha-" + x[1]]) { setCity("praha"); st.zones.add("praha-" + x[1]) }
    st.own = /без (агент|коміс|комис|ріел|риэл)|власник|хозяин|хозяев|собственник|majitel|provize/.test(t);
    st.pets = /кіт|кот(ом|а|\s)|кішк|кошк|соба|пес|твар|живот|улюблен/.test(t);
    st.stay = /прописк|підтвердженн|подтвержден|реєстрац|регистрац|potvrzen|trval/.test(t);
    st.deal = /дешевше|дешевле|вигідн|выгодн/.test(t);
    st.furn = !!srv.x && /мебл|мебел|zarizen/.test(t) && !/без мебл|без мебел/.test(t); st.out = !!srv.x && /балкон|терас|террас|лодж|balkon|teras/.test(t); st.park = !!srv.x && /парк(ов|ув|інг|инг)|гараж/.test(t); st.lift = !!srv.x && /ліфт|лифт/.test(t);
    st.fee = /з комунал|с комунал|с коммунал|разом з|всього|вместе с|poplatk/.test(t);
    if (st.city === "praha" && /метро|metro|станц|біля|возле|коло /.test(t)) { const m = SITE.metro.find(m => p.includes(flat(m[0]))); if (m) { st.metro = m[0]; st.zones.clear() } else if (/метро|metro/.test(t)) st.near = true }
    if (!st.zones.size && !st.metro) {
      let w = Object.entries(CYR).find(([k]) => t.includes(k))?.[1];
      const names = Object.entries(Z).find(([, z]) => !/^Praha/.test(z[0]) && flat(z[0]).length > 3 && p.includes(flat(z[0])));
      if (names) { setCity(names[1][1]); st.zones.add(names[0]) }
      else { w = w || (p.match(/[a-z]{5,}/g) || []).find(x => !/praha|prague|brno|ostrava|provize|majitel/.test(x) && FLATS.some(f => flat(f[PART] + " " + f[STREET]).includes(x))); if (w) st.q = w }
    }
    run(); hit("say"); $("#cnt").scrollIntoView({ block: "start" });
  };
  /*uk-ru-on*/
  /* вставили посилання на оголошення: відкриваємо цю квартиру з перекладом і перевіркою ціни */
  const byLink = v => {
    const m = v.match(/(sreality|bezrealitky)\.cz\/\S*/i); if (!m) return false; hit("say");
    const id = m[1].toLowerCase() === "sreality" ? (m[0].split(/[?#]/)[0].match(/(\d{6,})\/?$/) || [])[1] : (m[0].match(/\/(\d{4,})/) || [])[1];
    const f = id && FLATS.find(f => f[URL_].match(/\d{4,}/g)?.includes(id) || f[SAME].some(x => x[1].match(/\d{4,}/g)?.includes(id)));
    if (f) open(f); else box(`<h3>Цього оголошення в нас немає</h3><p>Ми бачимо оренду квартир у Празі, Брно й Остраві. Можливо, оголошення щойно з’явилось (нові додаємо приблизно за годину), його вже зняли, або це продаж.</p>`);
    return true;
  };
  $("#sayf").addEventListener("submit", e => { e.preventDefault(); const v = $("#say").value.trim(); $("#say").blur(); if (v && !byLink(v)) understand(v) });
  $("#ex").onclick = e => { if (e.target.dataset.ex) { $("#say").value = e.target.dataset.ex; understand(e.target.dataset.ex) } };
  const base = f => fits(st, f, true);
  sky = makeSky(st, run, m => FLATS.reduce((n, f) => n + (nearM(f) === m && base(f) ? 1 : 0), 0));
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("k-")) { const f = byId.get(h.slice(2)); setTimeout(() => f ? open(f) : box("<h3>Цю квартиру вже зняли</h3><p>Схоже, її здали. Нижче на сторінці є схожі.</p>")); return }
    if (h === "spovishchennya") { setTimeout(notify); return } if (h === "novi") { st.fresh = true; $("#find").scrollIntoView(); return } const pre = { "bez-ahentstva": { own: true }, "z-tvarynamy": { pets: true }, "pidtverdzhennya-zhytla": { stay: true }, "do-20000": { max: 20000 }, "1kk": { lay: "1+kk" }, "2kk": { lay: "2+kk" }, "3kk": { lay: "3+kk" }, "kimnaty": { lay: "Кімната" } }[h.replace(/^(praha|brno)-/, "")]; if (pre && CITY[h.split("-")[0]]) { setCity(h.split("-")[0]); st.zones.clear(); st.lay.clear(); const { lay, ...o } = pre; Object.assign(st, EMPTY, o); if (lay) st.lay.add(lay) } else if (CITY[h]) { setCity(h); st.zones.clear() } else if (Z[h]) { setCity(Z[h][1]); st.zones.clear(); st.zones.add(h) } else return; $("#find").scrollIntoView() };
  /* мапа: на комп’ютері поруч зі списком, у телефоні кнопкою */
  const res = $("#res"), wide = matchMedia("(min-width:1100px)");
  let ready = null;
  const boot = () => ready ||= initMap(() => got).then(set => { mapSet = set; set(got) }).catch(() => { ready = null; $("#mload").textContent = "Мапа не завантажилась. Онови сторінку." });
  if ("IntersectionObserver" in window) new IntersectionObserver((e, o) => { if (e[0].isIntersecting && wide.matches && res.dataset.v === "both") { o.disconnect(); boot() } }, { rootMargin: "300px" }).observe($("#mapbox"));
  const full = on => { $(on ? "#fltmap" : "#fltin").append($("#flt")); $("#mapbox").classList.remove("fon");  res.classList.toggle("mapon", on); document.body.classList.toggle("lock", on); if (on) boot().then(() => { MAP && MAP.resize(); side() }); else if (MAP) setTimeout(() => MAP.resize(), 60) };
  const setView = v => { res.dataset.v = v; $$("#view button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); lsSet("zp_view", v); if (v === "both" && wide.matches) boot().then(() => MAP && MAP.resize()) };
  $("#view").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; if (b.dataset.v === "map") { full(true); hit("map") } else setView(b.dataset.v) };
  setView(lsGet("zp_view") === "list" ? "list" : "both");
  $("#mapbtn").onclick = $("#mbig").onclick = () => { full(true); hit("map") }; $("#mclose").onclick = () => full(false); $("#mflt").onclick = () => $("#mapbox").classList.toggle("fon"); $("#fltok").onclick = () => $("#mapbox").classList.remove("fon");
  addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.open && res.classList.contains("mapon")) full(false) });
  $("#mcity").innerHTML = Object.entries(CITY).map(([k, n]) => `<button class="chip" type="button" data-c="${k}">${n}</button>`).join("");
  $("#mcity").onclick = e => { const b = e.target.closest("[data-c]"); if (b) $(`#cities [data-c=${b.dataset.c}]`).click() };
  showOnMap = async f => { full(true); await boot(); focusFlat(f) };
  drawZones(); fromHash(); run(); addEventListener("hashchange", () => { fromHash(); run() });
}
script("photos.js?v=" + SITE.when).then(arrows).catch(() => { });
$$("[data-calc]").forEach(b => calcUI(b)); $$("[data-letter]").forEach(b => letterUI(b)); $$("[data-reply]").forEach(b => replyUI(b));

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
