import { allDocs } from "@/registry";
import { Tile } from "../components/drawing";
import { frame, heading } from "../components/styles";

const drawing = "h-36 w-auto max-w-full overflow-visible";

function Pick() {
  return (
    <svg viewBox="0 0 168 144" aria-hidden className={drawing}>
      {Array.from({ length: 9 }, (_, i) => i !== 4 && (
        <g key={i} transform={`translate(${(i % 3) * 48 + 1} ${Math.floor(i / 3) * 48 + 1})`} opacity=".4">
          <Tile size={44} />
        </g>
      ))}
      <g transform="translate(52 40) rotate(-7 22 22)">
        <Tile size={50} pattern={{ motif: "quarter", glaze: "mustard", turn: 2 }} />
      </g>
      <path d="M92 78L98 108L105 98L117 97Z" fill="currentColor" stroke="var(--background)" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}

function Copy() {
  const page = "M0 6A6 6 0 0 1 6 0H66L92 26V114A6 6 0 0 1 86 120H6A6 6 0 0 1 0 114Z";
  return (
    <svg viewBox="0 0 168 144" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" className={drawing}>
      <path d={page} transform="translate(26 22)" strokeOpacity=".5" strokeDasharray="5 6" />
      <g transform="translate(2 2)">
        <path d={page} fill="var(--background)" />
        <path d="M66 0V20A6 6 0 0 0 72 26H92" />
        <path d="M14 84H52M22 94H70M22 104H44" strokeWidth="4" strokeOpacity=".28" />
        <g transform="translate(14 30)" strokeWidth="1.5">
          <Tile size={38} pattern={{ motif: "petal", glaze: "tomato" }} />
        </g>
      </g>
    </svg>
  );
}

function Change() {
  return (
    <svg viewBox="0 0 190 144" aria-hidden className={drawing}>
      <g transform="translate(4 40)"><Tile size={72} pattern={{ motif: "bend", glaze: "tomato" }} /></g>
      <g transform="translate(58 30) rotate(8 36 36)"><Tile size={72} pattern={{ motif: "bend", glaze: "sky", turn: 1 }} /></g>
      <g transform="translate(112 44) rotate(20 36 36)"><Tile size={72} pattern={{ motif: "bend", glaze: "bottle" }} /></g>
    </svg>
  );
}

export function How() {
  const plain = allDocs.filter((doc) => !doc.dependencies.length).length;
  const steps = [
    { drawing: <Pick />, title: "Pick one", text: "Open it, play with it and change its settings right on the page." },
    { drawing: <Copy />, title: "Copy the file", text: `The code goes into your own project. ${plain} of ${allDocs.length} need nothing but React and Tailwind.` },
    { drawing: <Change />, title: "Make it yours", text: "New colours, new words, new speed. It’s an ordinary file, so edit it like one." },
  ];
  return (
    <section id="how" aria-labelledby="how-title" className={`${frame} scroll-mt-16 py-24 lg:py-36`}>
      <h2 id="how-title" className={heading}>Three steps, no setup.</h2>
      <ol className="mt-16 grid gap-16 md:grid-cols-3 md:gap-10 lg:mt-20">
        {steps.map(({ drawing, title, text }, i) => (
          <li key={title}>
            {drawing}
            <h3 className="mt-9 text-lg font-medium tracking-[-0.01em]">{i + 1}. {title}</h3>
            <p className="mt-2 max-w-[34ch] leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
