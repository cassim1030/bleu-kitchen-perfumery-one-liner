// Kitchen Perfumery: Inspired-by Bleu de Chanel Perfume Recipe (program/v1).
// Writes the single entry text to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output). Gate, read from the kit RULES.txt in this session:
// /output/entry.txt is UTF-8 text of 1 to 800 characters, not only
// white space. Deterministic: every run is byte-identical.

import {
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const ENTRY =
  "Kitchen 'Blue Hour' perfume, 50g, Bleu de Chanel-inspired, public notes. 0.01g scale, ethanol-soluble oils, base: sandalwood 1.5g/3%, cedarwood 2.0g/4%, frankincense incense 1.2g/2.4%; heart: ginger 0.5g/1%, FCF grapefruit 1.0g/2%; top: FCF lemon 1.0g/2%, mint 0.3g/0.6% (concentrate 7.5g/15%). Record exact product/grade, all 7; no cold-pressed citrus. Get actual-material IFRA Category 4 leave-on docs; proceed only if blend, each % and restricted parts comply. FCF is not compliance. Add 96% perfumery ethanol 42.5g/85%, never rubbing alcohol. Cap, shake, macerate 14 days-4 weeks, dark, away from flames. Perfume-grade paper for haze only; cannot fix incompatibility. Patch-test inner elbow 24h; not a safety assessment. Avoid eyes/broken skin, stop if irritated, keep from children/flames.";

interface GateConfig {
  readonly minCharacters: number;
  readonly maxCharacters: number;
  readonly fileName: string;
  readonly requiredNotes: readonly string[];
}

const GATE: GateConfig = {
  minCharacters: 1,
  maxCharacters: 800,
  fileName: "entry.txt",
  requiredNotes: [
    "lemon",
    "grapefruit",
    "mint",
    "ginger",
    "cedarwood",
    "sandalwood",
    "incense",
  ],
};

interface Check {
  readonly name: string;
  readonly passes: (text: string) => boolean;
}

const CHECKS: readonly Check[] = [
  {
    name: "character count inside the gate",
    passes: (text) => {
      const characters = [...text].length;
      return (
        characters >= GATE.minCharacters &&
        characters <= GATE.maxCharacters
      );
    },
  },
  {
    name: "not only white space",
    passes: (text) => text.trim().length > 0,
  },
  {
    name: "all seven public notes named",
    passes: (text) =>
      GATE.requiredNotes.every((note) => text.includes(note)),
  },
  {
    name: "maceration and patch test stated",
    passes: (text) =>
      text.includes("macerate 14 days") && text.includes("Patch-test"),
  },
  {
    name: "blend and percentages checked against IFRA Category 4",
    passes: (text) =>
      text.includes("blend, each % and restricted parts comply") &&
      text.includes("IFRA Category 4 leave-on docs"),
  },
  {
    name: "FCF, perfumery ethanol, filter and warnings stated",
    passes: (text) =>
      text.includes("FCF is not compliance") &&
      text.includes("96% perfumery ethanol") &&
      text.includes("Perfume-grade paper") &&
      text.includes("not a safety assessment"),
  },
  {
    name: "every finished percentage stated",
    passes: (text) =>
      ["3%", "4%", "2.4%", "1%", "2%", "0.6%", "15%"].every((share) =>
        text.includes(share),
      ),
  },
  {
    name: "concentrate and ethanol shares stated",
    passes: (text) =>
      text.includes("concentrate 7.5g/15%") &&
      text.includes("ethanol 42.5g/85%"),
  },
  {
    name: "exact materials and ethanol compatibility stated",
    passes: (text) =>
      text.includes("Record exact product/grade, all 7") &&
      text.includes("ethanol-soluble oils") &&
      text.includes("frankincense incense") &&
      text.includes("cannot fix incompatibility"),
  },
];

interface GateReport {
  readonly characters: number;
  readonly notesPresent: number;
  readonly failures: readonly string[];
}

function measure(text: string): GateReport {
  return {
    characters: [...text].length,
    notesPresent: GATE.requiredNotes.filter((note) =>
      text.includes(note),
    ).length,
    failures: CHECKS.filter((check) => !check.passes(text)).map(
      (check) => check.name,
    ),
  };
}

function assertGate(text: string): GateReport {
  const report = measure(text);
  if (report.failures.length > 0) {
    throw new Error(`entry failed checks: ${report.failures.join("; ")}`);
  }
  return report;
}

function writeEntry(outputDir: string, text: string): void {
  mkdirSync(outputDir, { recursive: true });
  const target = join(outputDir, GATE.fileName);
  const temporary = `${target}.tmp`;
  writeFileSync(temporary, text, "utf8");
  renameSync(temporary, target);
  if (readFileSync(target, "utf8") !== text) {
    throw new Error("entry.txt read back differently than written");
  }
}

function main(env: NodeJS.ProcessEnv = process.env): void {
  assertGate(ENTRY);
  writeEntry(env.MAKEFUN_OUTPUT_DIR ?? "/output", ENTRY);
}

main();
