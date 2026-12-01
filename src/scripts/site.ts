import { stages } from "../content";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string) =>
  Array.from(document.querySelectorAll<T>(s));
const root = document.documentElement;
root.classList.add("enhanced");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 799px)");
let paused = reduced.matches;
try {
  paused = paused || sessionStorage.getItem("beavance-motion") === "off";
} catch {}
let motionController: undefined | { dispose: () => void };
let motionVersion = 0;
function setMotion() {
  const off = paused || reduced.matches,
    version = ++motionVersion;
  root.classList.toggle("motion-off", off);
  const b = $<HTMLButtonElement>("[data-motion]");
  b.setAttribute("aria-pressed", String(!off));
  b.setAttribute(
    "aria-label",
    reduced.matches
      ? "Ambient motion disabled by device preference"
      : off
        ? "Resume ambient motion"
        : "Pause ambient motion",
  );
  b.setAttribute("aria-disabled", String(reduced.matches));
  $(".motion-label").textContent = off ? "Signal paused" : "Signal on";
  $(".play-indicator").innerHTML = off
    ? '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 2 7 4-7 4z" fill="currentColor"/></svg>'
    : '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2v8m4-8v8" stroke="currentColor" stroke-width="1.5"/></svg>';
  motionController?.dispose();
  motionController = undefined;
  if (!off)
    import("./motion")
      .then(({ setup }) => {
        if (motionVersion === version)
          motionController = setup(setStageFromScroll);
      })
      .catch(() => {});
  window.dispatchEvent(new Event("beavance-motion"));
}
const menu = $<HTMLDialogElement>("#mobile-menu"),
  menuBtn = $<HTMLButtonElement>(".menu-toggle");
menuBtn.addEventListener("click", () => {
  menu.showModal();
  menuBtn.setAttribute("aria-expanded", "true");
  menu.querySelector<HTMLButtonElement>(".close-menu")?.focus();
  if (!paused && !reduced.matches) {
    menu.querySelectorAll("nav a").forEach((a, i) =>
      a.animate(
        [
          { opacity: 0.2, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 270, delay: i * 65, fill: "backwards" },
      ),
    );
  }
});
$(".close-menu").addEventListener("click", () => menu.close());
menu.addEventListener("close", () =>
  menuBtn.setAttribute("aria-expanded", "false"),
);
menu.querySelectorAll<HTMLAnchorElement>("a").forEach((a) =>
  a.addEventListener("click", () => {
    menu.close();
    const target = document.getElementById(a.hash.slice(1));
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }),
);
mobile.addEventListener("change", () => {
  if (!mobile.matches && menu.open) menu.close();
});
const sections = $$<HTMLAnchorElement>(".desktop-nav a").map((a) => ({
  link: a,
  section: $(a.hash),
}));
let scrollPending = false;
function updateNav() {
  $(".site-header").classList.toggle("scrolled", scrollY > 28);
  const point = Math.min(innerHeight * 0.34, 240);
  for (const { section, link } of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= point && rect.bottom >= point)
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  scrollPending = false;
}
addEventListener(
  "scroll",
  () => {
    if (!scrollPending) {
      scrollPending = true;
      requestAnimationFrame(updateNav);
    }
  },
  { passive: true },
);
updateNav();
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  $$(".spotlight").forEach((card) =>
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--x", e.clientX - r.left + "px");
      card.style.setProperty("--y", e.clientY - r.top + "px");
    }),
  );
  const ring = $(".cursor-ring");
  document.addEventListener(
    "pointermove",
    (e) => {
      if (paused || reduced.matches) return;
      ring.classList.toggle(
        "show",
        !!(e.target as Element).closest("a,button,summary") &&
          e.pointerType === "mouse",
      );
      ring.style.transform =
        "translate3d(" + (e.clientX - 14) + "px," + (e.clientY - 14) + "px,0)";
    },
    { passive: true },
  );
  $$(".desktop-nav a").forEach((a) => {
    a.addEventListener("pointermove", (e) => {
      if (paused || reduced.matches) return;
      const r = a.getBoundingClientRect();
      a.style.transform =
        "translate(" +
        (e.clientX - r.left - r.width / 2) * 0.07 +
        "px," +
        (e.clientY - r.top - r.height / 2) * 0.09 +
        "px)";
    });
    a.addEventListener("pointerleave", () =>
      a.style.removeProperty("transform"),
    );
  });
}
let stage = 0,
  timer: ReturnType<typeof setTimeout> | undefined,
  interacted = false,
  finished = false;
const run = $<HTMLButtonElement>("#run-demo"),
  stageBtns = $$<HTMLButtonElement>("[data-stage]");
function stopDemo() {
  clearTimeout(timer);
  timer = undefined;
  run.querySelector("span")!.textContent = finished
    ? "Replay workflow"
    : "Run the workflow";
  run.removeAttribute("aria-pressed");
}
function displayStage(i: number, announce = false) {
  stage = i;
  stageBtns.forEach((b, k) => {
    b.classList.toggle("selected", k === i);
    b.setAttribute("aria-pressed", String(k === i));
  });
  $("#event-name").textContent = stages[i].event;
  $("#event-preview").textContent = stages[i].preview;
  $("#stage-desc").textContent = stages[i].copy;
  if (announce)
    $("#demo-status").textContent =
      i + 1 + " of 4. " + stages[i].title + ". " + stages[i].copy;
}
function setStageFromScroll(i: number) {
  if (!interacted) displayStage(i);
}
stageBtns.forEach((b, i) =>
  b.addEventListener("click", () => {
    interacted = true;
    stopDemo();
    displayStage(i, true);
  }),
);
run.addEventListener("click", () => {
  interacted = true;
  if (timer) {
    stopDemo();
    return;
  }
  finished = false;
  displayStage(0, true);
  run.querySelector("span")!.textContent = "Pause workflow";
  run.setAttribute("aria-pressed", "true");
  function next() {
    displayStage(stage + 1, true);
    if (stage < 3) timer = setTimeout(next, 1800);
    else {
      finished = true;
      stopDemo();
    }
  }
  timer = setTimeout(next, 1800);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && timer) stopDemo();
});
$("[data-motion]").addEventListener("click", () => {
  if (reduced.matches) return;
  paused = !paused;
  try {
    sessionStorage.setItem("beavance-motion", paused ? "off" : "on");
  } catch {}
  setMotion();
});
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  setMotion();
});
setMotion();
if (!paused && !reduced.matches) root.classList.add("reveal-head");
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    import("./beam")
      .then((m) => m.mountBeam($<HTMLCanvasElement>("#beam")))
      .catch(() => {});
  }),
);
const questions = $$<HTMLDetailsElement>(".question");
questions.forEach((d) => {
  d.addEventListener("toggle", () => {
    if (!d.open) return;
    questions.forEach((other) => {
      if (other !== d) other.open = false;
    });
    if (!paused && !reduced.matches) {
      const el = d.querySelector<HTMLElement>(".answer")!;
      el.animate(
        [
          { height: 0, opacity: 0.3 },
          { height: el.scrollHeight + "px", opacity: 1 },
        ],
        { duration: 240, easing: "ease-out" },
      );
    }
  });
});
const form = $<HTMLFormElement>("#inquiry");
form.noValidate = true;
type Field = HTMLInputElement | HTMLTextAreaElement;
const fields = Array.from(
  form.querySelectorAll<Field>(
    "input[aria-describedby], textarea[aria-describedby]",
  ),
);
function fieldError(field: Field, error: string) {
  field.setAttribute("aria-invalid", String(Boolean(error)));
  $("#err-" + field.name).textContent = error;
}
function validate(f: Field) {
  const val = f.value.trim();
  if (f.required && !val)
    return (
      {
        name: "Enter your name.",
        email: "Enter your email address.",
        company: "Enter your company name.",
        need: "Tell us a little about your project.",
      } as Record<string, string>
    )[f.name];
  if (
    f.name === "email" &&
    (f.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))
  )
    return "Enter a valid email address.";
  if (f.name === "need" && val.length < 10)
    return "Use at least 10 characters to describe your project.";
  return "";
}
fields.forEach((f) => {
  f.addEventListener("blur", () => {
    if (f.value) fieldError(f, validate(f));
  });
  f.addEventListener("input", () => {
    if (f.getAttribute("aria-invalid") === "true") fieldError(f, validate(f));
  });
});
let pending = false,
  requestId = crypto.randomUUID();
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (pending) return;
  const status = $("#form-status");
  status.textContent = "";
  let first: Field | undefined;
  fields.forEach((f) => {
    const msg = validate(f);
    fieldError(f, msg);
    if (msg && !first) first = f;
  });
  if (first) {
    status.textContent = "Please check the highlighted fields.";
    first.focus();
    return;
  }
  const btn = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  pending = true;
  btn.disabled = true;
  btn.querySelector("span")!.textContent = "Sending…";
  form.setAttribute("aria-busy", "true");
  const data = new URLSearchParams();
  new FormData(form).forEach((v, k) => data.set(k, String(v)));
  data.set("requestId", requestId);
  try {
    const res = await fetch(form.action, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: data,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw Error("Unable to save");
    if (
      new URL(form.action).pathname === "/api/inquiry" &&
      (await res.json()).ok !== true
    )
      throw Error("Unconfirmed");
    form.reset();
    form.hidden = true;
    const success = $("#form-success");
    success.hidden = false;
    success.focus();
    requestId = crypto.randomUUID();
  } catch {
    status.textContent =
      "Your submission could not be confirmed. Try again, or contact Beavance by email or WhatsApp.";
  } finally {
    pending = false;
    btn.disabled = false;
    btn.querySelector("span")!.textContent = "Send project inquiry";
    form.removeAttribute("aria-busy");
  }
});
$("#again").addEventListener("click", () => {
  $("#form-success").hidden = true;
  form.hidden = false;
  fields.forEach((f) => fieldError(f, ""));
  fields[0].focus();
});
