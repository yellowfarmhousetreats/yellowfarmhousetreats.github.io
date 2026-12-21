/**
 * Build Your Own Cookie Box: pick a tier of cookies, a box size, and fill each slot with the cookies you like.
 *
 * Everything it offers comes from the products it is given: a tier is the cookies' subcategory (simple, fancy,
 * complex), and a box is priced from the cookies in it, each at its own price for that size through getPrice
 * (data_normalizer.js), so a box always costs what its cookies cost and a price change in product_data.json reaches
 * it. It needs data_normalizer.js loaded before it, and styles/box_builder.css.
 *
 * openBoxBuilder(products, { onAdd, onCancel }) opens it as a dialog; onAdd gets the finished cart item.
 */

// How many cookies each box size holds. A size is offered only where every cookie of the tier is sold in it.
const BOX_SIZES = [
  { size: "Half Dozen", count: 6 },
  { size: "Dozen", count: 12 },
];

// The words for each tier; a tier the data adds later is shown by its own name.
const TIER_WORDS = {
  simple: { icon: "🍪", label: "Simple Cookies", note: "Classic favorites" },
  fancy: { icon: "✨", label: "Fancy Cookies", note: "Special recipes" },
  complex: { icon: "🎂", label: "Complex Cookies", note: "Premium creations" },
};

const shortName = (cookie) => cookie.name.trim().replace(/ Cookies?$/, "");

/** The cookies of each tier, cheapest tier first. */
function boxTiers(products) {
  const tiers = new Map();
  for (const p of products) {
    if (p.category !== "Cookie" || !p.subcategory) continue;
    const key = p.subcategory.toLowerCase();
    if (!tiers.has(key)) tiers.set(key, []);
    tiers.get(key).push(p);
  }
  // The least a box of the tier can cost: its cheapest cookie, in its smallest box.
  const fromPrice = (cookies) =>
    Math.min(...boxSizesFor(cookies).flatMap((b) => cookies.map((c) => cheapestBox(b, c))));
  return [...tiers.entries()]
    .map(([key, cookies]) => ({
      key,
      cookies,
      ...(TIER_WORDS[key] || { icon: "🍪", label: key, note: "" }),
    }))
    .filter((t) => boxSizesFor(t.cookies).length > 0)
    .map((t) => ({ ...t, from: fromPrice(t.cookies) }))
    .sort((a, b) => a.from - b.from);
}

/** The box sizes every one of these cookies is sold in. */
function boxSizesFor(cookies) {
  return BOX_SIZES.filter((b) =>
    cookies.every((c) => (c.sizes || []).some((s) => normalizeKey(s) === normalizeKey(b.size)))
  );
}

/** A box filled with one cookie, at that cookie's own price for the size. */
function cheapestBox(box, cookie) {
  return boxPrice(box, Array(box.count).fill(cookie));
}

/** A box's price: each cookie in it at its own price for the box's size, shared by the box's count. */
function boxPrice(box, slots) {
  const total = slots.reduce(
    (sum, cookie) => sum + (cookie ? getPrice(cookie, box.size) / box.count : 0),
    0
  );
  return Math.round(total * 100) / 100;
}

let boxDialog = null;

function boxBuilderDialog() {
  if (boxDialog) return boxDialog;
  boxDialog = document.createElement("dialog");
  boxDialog.className = "box-builder";
  boxDialog.setAttribute("aria-labelledby", "boxBuilderTitle");
  boxDialog.innerHTML = `
    <div class="bb-content">
      <h2 id="boxBuilderTitle">Build Your Own Box</h2>
      <p class="bb-subtitle"></p>
      <div class="bb-choices"></div>
      <div class="bb-box" hidden>
        <h4>Your box (<span class="bb-filled">0</span>/<span class="bb-count">0</span>) · <span class="bb-price"></span></h4>
        <div class="bb-slots"></div>
      </div>
      <div class="bb-actions">
        <button type="button" class="bb-cancel">Cancel</button>
        <button type="button" class="bb-done" hidden disabled>Add to Cart →</button>
      </div>
    </div>`;
  document.body.appendChild(boxDialog);
  return boxDialog;
}

function openBoxBuilder(products, { onAdd, onCancel } = {}) {
  const dialog = boxBuilderDialog();
  const $ = (sel) => dialog.querySelector(sel);
  const subtitle = $(".bb-subtitle");
  const choices = $(".bb-choices");
  const boxEl = $(".bb-box");
  const done = $(".bb-done");
  let added = false;

  const close = () => dialog.close();
  dialog.onclose = () => {
    if (!added) onCancel?.();
  };
  $(".bb-cancel").onclick = close;
  dialog.onclick = (e) => {
    if (e.target === dialog) close();
  };

  function pickTier() {
    boxEl.hidden = true;
    done.hidden = true;
    subtitle.textContent = "Choose your cookie tier";
    const tiers = boxTiers(products);
    choices.className = "bb-choices bb-list";
    choices.innerHTML = tiers
      .map(
        (t, i) => `
      <button type="button" class="bb-choice" data-i="${i}">
        <span class="bb-choice-name">${t.icon} ${t.label}</span>
        <span class="bb-choice-note">${t.cookies.length} varieties${t.note ? ` • ${t.note}` : ""}</span>
        <span class="bb-choice-price">from ${formatMoney(t.from)}</span>
      </button>`
      )
      .join("");
    for (const btn of choices.querySelectorAll(".bb-choice")) {
      btn.onclick = () => pickSize(tiers[Number(btn.dataset.i)]);
    }
  }

  function pickSize(tier) {
    subtitle.textContent = `${tier.label}: choose a box size`;
    const sizes = boxSizesFor(tier.cookies);
    choices.innerHTML = sizes
      .map((b, i) => {
        const cheapest = Math.min(...tier.cookies.map((c) => cheapestBox(b, c)));
        return `
      <button type="button" class="bb-choice" data-i="${i}">
        <span class="bb-choice-name">${b.size} (${b.count} cookies)</span>
        <span class="bb-choice-price">${formatMoney(cheapest)}</span>
      </button>`;
      })
      .join("");
    for (const btn of choices.querySelectorAll(".bb-choice")) {
      btn.onclick = () => fillBox(tier, sizes[Number(btn.dataset.i)]);
    }
  }

  function fillBox(tier, box) {
    const slots = Array.from({ length: box.count }, () => null);
    subtitle.textContent = `Tap or drag ${tier.label.toLowerCase()} into your box`;
    choices.className = "bb-choices bb-cookies";
    choices.innerHTML = tier.cookies
      .map(
        (c, i) => `
      <button type="button" class="bb-cookie" draggable="true" data-i="${i}">🍪 ${shortName(c)}</button>`
      )
      .join("");
    boxEl.hidden = false;
    $(".bb-count").textContent = box.count;
    const slotsEl = $(".bb-slots");

    const draw = () => {
      slotsEl.innerHTML = slots
        .map((c, i) =>
          c
            ? `<button type="button" class="bb-slot filled" data-slot="${i}" title="Take out">🍪<span>${shortName(c)}</span></button>`
            : `<div class="bb-slot" data-slot="${i}">${i + 1}</div>`
        )
        .join("");
      const filled = slots.filter(Boolean).length;
      $(".bb-filled").textContent = filled;
      $(".bb-price").textContent = formatMoney(boxPrice(box, slots));
      done.disabled = filled < box.count;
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

    done.hidden = false;
    done.onclick = () => {
      const price = boxPrice(box, slots);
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
        image: "images/cookie-box.jpg",
        boxContents: slots.map((c) => c.name.trim()),
      });
    };
    draw();
  }

  pickTier();
  dialog.showModal();
}

/** "2x Oatmeal, Snickerdoodle": what a box holds, each cookie once with its count. */
function summarizeBox(slots) {
  const counts = new Map();
  for (const c of slots) if (c) counts.set(shortName(c), (counts.get(shortName(c)) || 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${n}x ${name}` : name)).join(", ");
}

globalThis.openBoxBuilder = openBoxBuilder;
