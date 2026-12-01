import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
export function setup(changeStage: (index: number) => void) {
  const lenis = new Lenis({
    smoothWheel: true,
    anchors: false,
    duration: 0.65,
    prevent: (node) => node.matches("dialog,textarea,input"),
  });
  const tick = (seconds: number) => lenis.raf(seconds * 1000);
  gsap.ticker.add(tick);
  lenis.on("scroll", ScrollTrigger.update);
  const mm = gsap.matchMedia();
  mm.add("(min-width:1024px) and (min-height:650px)", () => {
    const el = document.querySelector<HTMLElement>("#showcase .shell")!;
    if (el.offsetHeight > innerHeight - 72) return;
    ScrollTrigger.create({
      trigger: el,
      start: "top 100px",
      end: () => "+=" + Math.round(innerHeight * 0.65),
      pin: true,
      onUpdate: (self) =>
        changeStage(Math.min(3, Math.floor(self.progress * 4))),
      invalidateOnRefresh: true,
    });
  });
  const ctx = gsap.context(() => {
    gsap.to(".steps", {
      "--progress": 1,
      ease: "none",
      scrollTrigger: {
        trigger: ".steps",
        start: "top 75%",
        end: "bottom 65%",
        scrub: true,
      },
    });
    gsap.utils
      .toArray<HTMLElement>(".steps li")
      .forEach((el) =>
        gsap.fromTo(
          el,
          { y: 10 },
          {
            y: 0,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          },
        ),
      );
  });
  const onToggle = () => requestAnimationFrame(() => ScrollTrigger.refresh());
  document.addEventListener("toggle", onToggle, true);
  return {
    dispose() {
      document.removeEventListener("toggle", onToggle, true);
      gsap.ticker.remove(tick);
      lenis.destroy();
      ctx.revert();
      mm.revert();
    },
  };
}
