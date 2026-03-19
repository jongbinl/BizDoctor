import Link from "next/link";

const practiceAreas = [
  {
    eyebrow: "Business Diagnosis",
    title: "Understand the real bottleneck before making another random move.",
  },
  {
    eyebrow: "Growth Priorities",
    title: "Move from scattered effort to an ordered weekly action plan.",
  },
  {
    eyebrow: "Operating Design",
    title: "Reduce founder dependence and build a cleaner operating rhythm.",
  },
  {
    eyebrow: "Decision Signals",
    title: "Track the few KPIs that actually determine whether growth is healthy.",
  },
];

const persuasionPoints = [
  {
    title: "Move from vague advice to a weekly operating system.",
    copy: (
      <>
        BizDoctor does not stop at a one-time report. It turns your diagnosis into{" "}
        <strong>tracking</strong>, <strong>execution</strong>, and{" "}
        <strong>weekly review</strong> so you can manage growth as a rhythm.
      </>
    ),
  },
  {
    title: "See the bottleneck before you waste another week on the wrong fix.",
    copy: (
      <>
        The system connects <strong>diagnosis</strong>, <strong>daily numbers</strong>,
        {" "}and <strong>weekly check-ins</strong> to show whether the real problem is
        demand, conversion, offer clarity, or execution discipline.
      </>
    ),
  },
  {
    title: "Make the next move obvious.",
    copy: (
      <>
        Instead of a long list of generic suggestions, BizDoctor narrows your next
        step into the few <strong>actions</strong> that matter most right now.
      </>
    ),
  },
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="panel overflow-hidden">
          <div className="enterprise-grid">
            <div className="grid-pattern flex min-h-[620px] flex-col justify-between px-8 py-10 md:px-12 md:py-14">
              <div>
                <p className="eyebrow">Consulting / AI Business Diagnostics</p>
                <h1 className="headline-display mt-5 max-w-3xl text-[4rem] md:text-[5.75rem]">
                  Diagnose your business with more discipline.
                </h1>
              </div>

              <div className="max-w-2xl">
                <p className="text-[1.55rem] leading-[1.45] text-[#1b212c] md:text-[1.8rem]">
                  BizDoctor AI helps solo founders and small operators identify the
                  current bottleneck, prioritize the next move, and turn vague
                  ambition into a structured growth plan through <strong>diagnosis</strong>,
                  {" "}<strong>tracking</strong>, and <strong>weekly review</strong>.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link className="primary-button px-6 py-3" href="/setup">
                    Start diagnosis
                  </Link>
                  <Link className="ghost-button px-6 py-3" href="#learn-more">
                    Learn more
                  </Link>
                  <Link className="ghost-button px-6 py-3" href="/dashboard">
                    View dashboard
                  </Link>
                </div>
              </div>
            </div>

            <div className="card-grid grid min-h-[620px] grid-cols-1 md:grid-cols-2">
              {practiceAreas.map((item) => (
                <article className="flex min-h-[310px] flex-col justify-between bg-white p-8 md:p-10" key={item.title}>
                  <div className="h-16 w-16 border border-[var(--accent)] text-[var(--accent)]" />
                  <div>
                    <p className="text-sm text-[var(--muted)]">{item.eyebrow}</p>
                    <h2 className="mt-4 max-w-sm text-[2rem] leading-tight tracking-[-0.03em]">
                      {item.title}
                    </h2>
                  </div>
                  <div className="pt-8 text-[var(--accent)]">→</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <article className="panel panel-roomy">
            <p className="eyebrow">What You Receive</p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="metric-tile p-5">
                <h3 className="text-xl">Business snapshot</h3>
                <p className="mt-2 muted-copy">Current stage, strengths, and the most limiting constraint.</p>
              </div>
              <div className="metric-tile p-5">
                <h3 className="text-xl">Critical issues</h3>
                <p className="mt-2 muted-copy">The top problems worth solving first, not a generic pile of advice.</p>
              </div>
              <div className="metric-tile p-5">
                <h3 className="text-xl">7-day plan</h3>
                <p className="mt-2 muted-copy">Immediate actions to improve traction and operating clarity.</p>
              </div>
              <div className="metric-tile p-5">
                <h3 className="text-xl">30-day plan</h3>
                <p className="mt-2 muted-copy">Mid-term growth moves anchored to conversion, systems, and KPI discipline.</p>
              </div>
            </div>
          </article>

          <article className="panel panel-roomy">
            <p className="eyebrow">Flow</p>
            <ol className="mt-5 space-y-5 text-[1.02rem]">
              <li>
                <strong>01</strong>
                <p className="mt-2 muted-copy">Set up the business context and current growth objective.</p>
              </li>
              <li>
                <strong>02</strong>
                <p className="mt-2 muted-copy">Answer adaptive questions that change by stage, industry, and your answers.</p>
              </li>
              <li>
                <strong>03</strong>
                <p className="mt-2 muted-copy">Review the generated report and turn the next 7 days into tracked action.</p>
              </li>
            </ol>
          </article>
        </section>

        <section className="mt-10 panel overflow-hidden" id="learn-more">
          <div className="grid gap-0 lg:grid-cols-[0.95fr_1.05fr]">
            <article className="learn-more-hero px-8 py-10 md:px-12 md:py-14">
              <p className="eyebrow">Learn More</p>
              <h2 className="mt-4 max-w-2xl text-[3rem] leading-[0.96] tracking-[-0.05em] md:text-[4.5rem]">
                BizDoctor helps founders grow with more clarity, more evidence, and less wasted motion.
              </h2>
              <p className="mt-6 max-w-2xl text-[1.18rem] leading-8 text-[#f4f5fb]">
                Most AI tools answer isolated questions. BizDoctor is designed to
                help you run the business week after week by connecting <strong>diagnosis</strong>,
                {" "}<strong>KPI tracking</strong>, <strong>action management</strong>, and{" "}
                <strong>progress review</strong> in one flow.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link className="ghost-button learn-more-button px-6 py-3" href="/auth">
                  See how it works
                </Link>
                <Link className="ghost-button learn-more-button px-6 py-3" href="/setup">
                  Try the diagnosis
                </Link>
              </div>
            </article>

            <article className="bg-white px-8 py-10 md:px-12 md:py-14">
              <div className="grid gap-5">
                {persuasionPoints.map((item, index) => (
                  <div className="metric-tile" key={item.title}>
                    <p className="text-sm muted-copy">0{index + 1}</p>
                    <h3 className="mt-3 text-[1.6rem] leading-tight tracking-[-0.03em]">
                      {item.title}
                    </h3>
                    <p className="mt-3 muted-copy leading-7">{item.copy}</p>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
