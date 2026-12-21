/**
 * Build Your Own Cookie Box: pick a tier of cookies, a box size, and fill each slot with the cookies you like.
 *
 * Everything it offers comes from the products it is given. A tier is the cookies' subcategory (simple, fancy,
 * complex). Every cookie carries its own price per cookie in product_data.json, and a box costs its cookies added
 * up: the total counts up as each one goes in, and a size with a discount in the data (the dozen) takes it off the
 * full box, rounded to the nearest dollar (priceOfCookies, data_normalizer.js). It needs data_normalizer.js loaded
 * before it, and styles/box_builder.css.
 *
 * openBoxBuilder(products, { onAdd, onCancel }) opens it as a dialog; onAdd gets the finished cart item.
 */

// The words for each tier; a tier the data adds later is shown by its own name.
const TIER_WORDS = {
  simple: { label: "Simple Cookies", note: "Classic favorites" },
  fancy: { label: "Fancy Cookies", note: "Special recipes" },
  complex: { label: "Complex Cookies", note: "Premium creations" },
};

const shortName = (cookie) => cookie.name.trim().replace(/ Cookies?$/, "");

/** The cookies of each tier, cheapest tier first, each with its cheapest cookie's price and its cheapest box. */
function boxTiers(products) {
  const tiers = new Map();
  for (const p of products) {
    if (p.category !== "Cookie" || !p.subcategory) continue;
    const key = p.subcategory.toLowerCase();
    if (!tiers.has(key)) tiers.set(key, []);
    tiers.get(key).push(p);
  }
  return [...tiers.entries()]
    .map(([key, cookies]) => ({ key, cookies, ...(TIER_WORDS[key] || { label: key, note: "" }) }))
    .filter((t) => boxSizesFor(t.cookies).length > 0)
    .map((t) => ({
      ...t,
      perCookie: Math.min(...t.cookies.map((c) => c.pricePerCookie)),
      from: Math.min(
        ...boxSizesFor(t.cookies).flatMap((b) => t.cookies.map((c) => getPrice(c, b.size)))
      ),
    }))
    .sort((a, b) => a.from - b.from);
}

/**
 * The box sizes of a tier, from the data: every size its cookies are all sold in, holding the same count (their own
 * "pieces" in product_data.json), smallest first. A box is filled from one tier only, so the baker bakes just that
 * tier's batches for it.
 */
function boxSizesFor(cookies) {
  return Object.keys(cookies[0]?.pieces || {})
    .map((size) => ({ size, count: piecesIn(cookies[0], size) }))
    .filter((b) => b.count > 0 && cookies.every((c) => piecesIn(c, b.size) === b.count))
    .sort((a, b) => a.count - b.count);
}

/** A product's photo, its path written the web's way. */
const photoOf = (product) => (product.image || "").replaceAll("\\", "/");

let boxDialog = null;

function boxBuilderDialog() {
  if (boxDialog) return boxDialog;
  boxDialog = document.createElement("dialog");
  boxDialog.className = "box-builder";
  boxDialog.setAttribute("aria-labelledby", "boxBuilderTitle");
  boxDialog.innerHTML = `
    <div class="bb-content">
      <header class="bb-head">
        <button type="button" class="bb-back" aria-label="Back">←</button>
        <span class="bb-step"></span>
        <button type="button" class="bb-close" aria-label="Close">×</button>
      </header>
      <h2 id="boxBuilderTitle">Build Your Own Box</h2>
      <p class="bb-subtitle"></p>
      <div class="bb-box" hidden>
        <div class="bb-box-head">
          <h3>Your box</h3>
          <span class="bb-tally"></span>
        </div>
        <div class="bb-slots"></div>
        <p class="bb-summary"></p>
      </div>
      <div class="bb-choices"></div>
      <div class="bb-actions" hidden>
        <button type="button" class="bb-done" disabled></button>
      </div>
    </div>`;
  document.body.appendChild(boxDialog);
  return boxDialog;
}

function openBoxBuilder(products, { onAdd, onCancel } = {}) {
  const dialog = boxBuilderDialog();
  const $ = (sel) => dialog.querySelector(sel);
  const subtitle = $(".bb-subtitle");
  const step = $(".bb-step");
  const back = $(".bb-back");
  const choices = $(".bb-choices");
  const boxEl = $(".bb-box");
  const actions = $(".bb-actions");
  const done = $(".bb-done");
  let added = false;

  const close = () => dialog.close();
  dialog.onclose = () => {
    if (!added) onCancel?.();
  };
  $(".bb-close").onclick = close;
  dialog.onclick = (e) => {
    if (e.target === dialog) close();
  };

  // Where the dialog stands: its step, the way back, and the parts each step shows.
  const show = (stepNumber, words, goBack) => {
    step.textContent = `Step ${stepNumber} of 3`;
    subtitle.textContent = words;
    back.hidden = !goBack;
    back.onclick = goBack || null;
    boxEl.hidden = stepNumber < 3;
    actions.hidden = stepNumber < 3;
    dialog.querySelector(".bb-content").scrollTop = 0;
    queueMicrotask(() => choices.querySelector("button")?.focus({ preventScroll: true }));
  };

  function pickTier() {
    show(1, "Choose your kind of cookies");
    const tiers = boxTiers(products);
    choices.className = "bb-choices bb-list";
    choices.innerHTML = tiers
      .map(
        (t, i) => `
      <button type="button" class="bb-choice" data-i="${i}">
        <span class="bb-thumbs">${t.cookies
          .slice(0, 3)
          .map((c) => `<img src="${photoOf(c)}" alt="" loading="lazy" />`)
          .join("")}</span>
        <span class="bb-choice-text">
          <span class="bb-choice-name">${t.label}</span>
          <span class="bb-choice-note">${formatMoney(t.perCookie)} a cookie · ${t.cookies.length} varieties${t.note ? ` · ${t.note}` : ""}</span>
        </span>
        <span class="bb-choice-price">from ${formatMoney(t.from)}</span>
      </button>`
      )
      .join("");
    for (const btn of choices.querySelectorAll(".bb-choice")) {
      btn.onclick = () => pickSize(tiers[Number(btn.dataset.i)]);
    }
  }

  function pickSize(tier) {
    show(2, `${tier.label}: how many?`, pickTier);
    const sizes = boxSizesFor(tier.cookies);
    choices.className = "bb-choices bb-list";
    choices.innerHTML = sizes
      .map((b, i) => {
        const full = Array(b.count).fill(
          tier.cookies.find((c) => c.pricePerCookie === tier.perCookie)
        );
        const added = priceOfCookies(full, null);
        const price = priceOfCookies(full, b.size);
        const saved = added - price;
        return `
      <button type="button" class="bb-choice" data-i="${i}">
        <span class="bb-count">${b.count}</span>
        <span class="bb-choice-text">
          <span class="bb-choice-name">${b.size}</span>
          <span class="bb-choice-note">${b.count} × ${formatMoney(tier.perCookie)}${saved > 0 ? ` · you save ${formatMoney(saved)}` : ""}</span>
        </span>
        <span class="bb-choice-price">${formatMoney(price)}</span>
      </button>`;
      })
      .join("");
    for (const btn of choices.querySelectorAll(".bb-choice")) {
      btn.onclick = () => fillBox(tier, sizes[Number(btn.dataset.i)]);
    }
  }

  function fillBox(tier, box) {
    const slots = Array.from({ length: box.count }, () => null);
    show(3, `Tap a cookie to add it; tap one in your box to take it out`, () => pickSize(tier));
    choices.className = "bb-choices bb-cookies";
    choices.innerHTML = tier.cookies
      .map(
        (c, i) => `
      <button type="button" class="bb-cookie" draggable="true" data-i="${i}">
        <img src="${photoOf(c)}" alt="" loading="lazy" />
        <span class="bb-cookie-name">${shortName(c)}</span>
        <span class="bb-badge" hidden></span>
      </button>`
      )
      .join("");
    const slotsEl = $(".bb-slots");
    slotsEl.style.setProperty("--slots", box.count);

    const draw = () => {
      slotsEl.innerHTML = slots
        .map((c, i) =>
          c
            ? `<button type="button" class="bb-slot filled" data-slot="${i}" aria-label="Take out ${shortName(c)}">
                 <img src="${photoOf(c)}" alt="" /><span>${shortName(c)}</span>
               </button>`
            : `<div class="bb-slot" data-slot="${i}"></div>`
        )
        .join("");
      const inBox = slots.filter(Boolean);
      const filled = inBox.length;
      const left = box.count - filled;
      // The cookies added up as they go in; once the box is full, its size's discount comes off.
      const added = priceOfCookies(inBox, null);
      const price = left === 0 ? priceOfCookies(inBox, box.size) : added;
      const saved = added - price;
      $(".bb-summary").textContent = filled
        ? summarizeBox(slots).replaceAll(", ", " · ")
        : "Tap the cookies below to fill your box";
      $(".bb-tally").textContent =
        `${filled} of ${box.count} · ${formatMoney(price)}` +
        (saved > 0 ? ` (saved ${formatMoney(saved)})` : "");
      done.disabled = left > 0;
      done.textContent = left > 0 ? `Add ${left} more` : `Add box to cart · ${formatMoney(price)}`;
      for (const btn of choices.querySelectorAll(".bb-cookie")) {
        const n = slots.filter((c) => c === tier.cookies[Number(btn.dataset.i)]).length;
        const badge = btn.querySelector(".bb-badge");
        badge.hidden = n === 0;
        badge.textContent = n;
        btn.disabled = left === 0;
      }
      for (const s of slotsEl.querySelectorAll(".bb-slot")) {
        s.onclick = () => {
          slots[Number(s.dataset.slot)] = null;
          draw();
        };
        s.ondragover = (e) => {
          e.preventDefault();
          s.classList.add("over");
        };
        s.ondragleave = () => s.classList.remove("over");
        s.ondrop = (e) => {
          e.preventDefault();
          const cookie = tier.cookies[Number(e.dataTransfer.getData("text/plain"))];
          if (cookie) slots[Number(s.dataset.slot)] = cookie;
          draw();
        };
      }
    };

    for (const btn of choices.querySelectorAll(".bb-cookie")) {
      const cookie = tier.cookies[Number(btn.dataset.i)];
      btn.onclick = () => {
        const empty = slots.indexOf(null);
        if (empty >= 0) slots[empty] = cookie;
        draw();
      };
      btn.ondragstart = (e) => e.dataTransfer.setData("text/plain", btn.dataset.i);
    }

    done.onclick = () => {
      const price = priceOfCookies(slots, box.size);
      added = true;
      close();
      onAdd?.({
        name: `Custom ${tier.label.replace(/ Cookies$/, "")} Cookie Box`,
        size: box.size,
        flavor: summarizeBox(slots),
        quantity: 1,
        price,
        unitPrice: price,
        glutenFree: false,
        sugarFree: false,
        giftWrap: false,
        canShip: slots.every((c) => c.canShip),
        weight: slots.reduce((sum, c) => sum + (c.weight || 0) / box.count, 0),
        hasDeposit: false,
        depositAmount: 0,
        uuid: `custom-box-${Date.now()}`,
        image: photoOf(slots[0]),
        boxContents: slots.map((c) => c.name.trim()),
      });
    };
    draw();
  }

  pickTier();
  dialog.showModal();
  choices.querySelector("button")?.focus();
}

/** "2x Oatmeal, Snickerdoodle": what a box holds, each cookie once with its count. */
function summarizeBox(slots) {
  const counts = new Map();
  for (const c of slots) if (c) counts.set(shortName(c), (counts.get(shortName(c)) || 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${n}x ${name}` : name)).join(", ");
}

/** The least any box can cost, from these products: the cheapest tier's `from` price. */
function boxFromPrice(products) {
  return Math.min(...boxTiers(products).map((t) => t.from));
}

globalThis.openBoxBuilder = openBoxBuilder;
globalThis.boxFromPrice = boxFromPrice;
