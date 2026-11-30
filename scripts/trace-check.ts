// The trace check in .agents/rules/workflow.md: follows every upward link from tests to module designs,
// components, SYS items and requirements, reports what is broken, and prints the coverage table.
// Run with npm run trace; it ends with exit code 1 when it finds a problem.
import { globSync, readFileSync } from "node:fs";

export interface ProjectTexts {
  /** Requirement files by path, without REQUIREMENTS/README.md and BACKLOG.md. */
  requirementFiles: Record<string, string>;
  system: string;
  architecture: string;
  /** Module design files by path, such as MODULES/cart.md. */
  moduleFiles: Record<string, string>;
  /** Test files by path: unit tests under src/, integration, system and acceptance tests under tests/. */
  testFiles: Record<string, string>;
}

interface SystemItem {
  id: string;
  serves: string[];
  isConstraint: boolean;
}

interface Connection {
  id: string;
  usedBy: string[];
}

interface Component {
  name: string;
  implementsIds: string[];
}

// Next.js reserves src/app/ for routes and would read a src/pages/ folder as routes too, so Pages
// lives in two folders that don't carry its name (TRACE CHECK in TESTING.md).
const PAGES_FOLDERS = new Set(["app", "pages-support"]);

const TEST_TITLE = /\btest(?:\.fail|\.skip|\.only)?\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const DESCRIBE_TITLE = /\bdescribe\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;

/** Every SYS ID in a text, with "SYS-3 to SYS-5" counting SYS-3, SYS-4 and SYS-5. */
function systemIdsIn(text: string): string[] {
  const ids = new Set<string>();
  for (const [, first, last] of text.matchAll(/SYS-(\d+) to SYS-(\d+)/g)) {
    for (let number = Number(first); number <= Number(last); number++) {
      ids.add(`SYS-${String(number)}`);
    }
  }
  for (const [id] of text.matchAll(/SYS-\d+/g)) {
    ids.add(id);
  }
  return [...ids];
}

/** The text of each "### <ID>" section, by ID. */
function sectionsById(text: string, idPattern: string): Map<string, string> {
  const sections = new Map<string, string>();
  const parts = text.split(new RegExp(`^### (${idPattern})\\b`, "m"));
  for (let index = 1; index < parts.length; index += 2) {
    sections.set(parts[index] ?? "", parts[index + 1] ?? "");
  }
  return sections;
}

function sectionNamed(text: string, heading: string): string {
  const start = text.indexOf(`\n## ${heading}\n`);
  if (start === -1) {
    return "";
  }
  const end = text.indexOf("\n## ", start + heading.length + 4);
  return text.slice(start, end === -1 ? undefined : end);
}

function titlesIn(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map((match) => match[2] ?? "");
}

function readSystemItems(system: string): SystemItem[] {
  return [...sectionsById(system, "SYS-\\d+")].map(([id, body]) => {
    const servesLine = /^Serves: (.*)$/m.exec(body)?.[1];
    return {
      id,
      serves: servesLine === undefined ? [] : [...servesLine.matchAll(/REQ-\d+(?:\.\d+)?/g)].map((match) => match[0]),
      isConstraint: servesLine === undefined && /^Reason/m.test(body),
    };
  });
}

function readConnections(architecture: string): Connection[] {
  return [...architecture.matchAll(/^\| (CON-\d+) \| [^|]+ \| ([^|]+) \|/gm)].map(([, id, usedBy]) => ({
    id: id ?? "",
    usedBy: systemIdsIn(usedBy ?? ""),
  }));
}

function readComponents(architecture: string): Component[] {
  const componentsText = sectionNamed(architecture, "COMPONENTS");
  return [...componentsText.matchAll(/^### (.+)$/gm)].map((match) => {
    const body = componentsText.slice((match.index) + match[0].length).split(/^### /m)[0] ?? "";
    return { name: match[1] ?? "", implementsIds: systemIdsIn(/^- Implements: (.*)$/m.exec(body)?.[1] ?? "") };
  });
}

function moduleNamesIn(moduleDesign: string): string[] {
  const tableRows = moduleDesign.split("\n").filter((line) => line.startsWith("| "));
  const headerIndex = tableRows.findIndex((line) => line.startsWith("| Module |"));
  if (headerIndex === -1) {
    return [];
  }
  const names: string[] = [];
  for (const row of tableRows.slice(headerIndex + 1)) {
    const name = row.split("|")[1]?.trim() ?? "";
    if (name.startsWith("---")) {
      continue;
    }
    if (name === "Module") {
      break;
    }
    names.push(name);
  }
  return names;
}

function tableRow(cells: (string | number)[]): string {
  return `| ${cells.map(String).join(" | ")} |`;
}

export function traceReport(project: ProjectTexts): { problems: string[]; coverage: string } {
  const problems: string[] = [];

  const requirementIds = new Set<string>();
  const criterionIds: string[] = [];
  for (const [path, text] of Object.entries(project.requirementFiles)) {
    if (!/PURPOSE/.test(text)) {
      problems.push(`${path} doesn't trace to PURPOSE in README.md`);
    }
    for (const [section, body] of text.split(/^## (REQ-\d+)\b/m).flatMap((part, index, parts) => (index % 2 === 1 ? [[part, parts[index + 1] ?? ""]] : []))) {
      requirementIds.add(section ?? "");
      const criteria = [...(body ?? "").matchAll(/^- (REQ-\d+\.\d+):/gm)].map((match) => match[1] ?? "");
      if (criteria.length === 0) {
        problems.push(`${section ?? ""} has no acceptance criteria`);
      }
      criterionIds.push(...criteria);
    }
  }
  const knownRequirementIds = new Set([...requirementIds, ...criterionIds]);

  const systemItems = readSystemItems(project.system);
  const systemIds = new Set(systemItems.map((item) => item.id));
  for (const item of systemItems) {
    if (item.serves.length === 0 && !item.isConstraint) {
      problems.push(`${item.id} names no REQ and gives no reason`);
    }
    for (const servedId of item.serves.filter((id) => !knownRequirementIds.has(id))) {
      problems.push(`${item.id} serves ${servedId}, which doesn't exist`);
    }
  }
  const systemItemsServing = (criterionId: string): string[] =>
    systemItems
      .filter((item) => item.serves.includes(criterionId) || item.serves.includes(criterionId.replace(/\.\d+$/, "")))
      .map((item) => item.id);
  for (const criterionId of criterionIds.filter((id) => systemItemsServing(id).length === 0)) {
    problems.push(`${criterionId} is served by no SYS item`);
  }

  const connections = readConnections(project.architecture);
  const connectionIds = new Set(connections.map((connection) => connection.id));
  for (const connection of connections) {
    if (connection.usedBy.length === 0) {
      problems.push(`${connection.id} is used by no SYS item`);
    }
    for (const usedId of connection.usedBy.filter((id) => !systemIds.has(id))) {
      problems.push(`${connection.id} is used by ${usedId}, which doesn't exist`);
    }
  }

  const components = readComponents(project.architecture);
  for (const component of components) {
    for (const implementedId of component.implementsIds.filter((id) => !systemIds.has(id))) {
      problems.push(`Component ${component.name} implements ${implementedId}, which doesn't exist`);
    }
  }
  const componentsImplementing = (systemId: string): string[] =>
    components.filter((component) => component.implementsIds.includes(systemId)).map((component) => component.name);
  for (const item of systemItems.filter((systemItem) => componentsImplementing(systemItem.id).length === 0)) {
    problems.push(`${item.id} is implemented by no component`);
  }

  const moduleDesignPath = (componentName: string): string => `MODULES/${componentName.toLowerCase()}.md`;
  for (const component of components) {
    const design = project.moduleFiles[moduleDesignPath(component.name)];
    if (design === undefined) {
      problems.push(`Component ${component.name} has no module design in ${moduleDesignPath(component.name)}`);
    } else if (!design.includes(`ARCHITECTURE.md#${component.name.toLowerCase()}`)) {
      problems.push(`${moduleDesignPath(component.name)} doesn't link to its component in ARCHITECTURE.md`);
    }
  }
  const componentDesignPaths = new Set(components.map((component) => moduleDesignPath(component.name)));
  for (const path of Object.keys(project.moduleFiles).filter((designPath) => !componentDesignPaths.has(designPath))) {
    problems.push(`${path} is the module design of no component in ARCHITECTURE.md`);
  }

  const systemTestCounts = new Map<string, number>();
  const acceptanceTestCounts = new Map<string, number>();
  const integrationCaseCounts = new Map<string, { withCode: number; todo: number }>();
  const unitTestFileCounts = new Map<string, number>();
  const countUp = (counts: Map<string, number>, id: string): void => {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };
  for (const [path, text] of Object.entries(project.testFiles).sort(([first], [second]) => first.localeCompare(second))) {
    if (path.startsWith("tests/system/") || path.startsWith("tests/acceptance/")) {
      const isSystem = path.startsWith("tests/system/");
      const idPattern = isSystem ? /SYS-\d+/ : /REQ-\d+\.\d+/;
      const known = isSystem ? systemIds : new Set(criterionIds);
      for (const title of titlesIn(text, TEST_TITLE)) {
        const id = idPattern.exec(title)?.[0];
        if (id === undefined) {
          problems.push(`${path}: "${title}" names no ${isSystem ? "SYS item" : "acceptance criterion"}`);
        } else if (!known.has(id)) {
          problems.push(`${path}: "${title}" names ${id}, which doesn't exist`);
        } else {
          countUp(isSystem ? systemTestCounts : acceptanceTestCounts, id);
        }
      }
    } else if (path.startsWith("tests/integration/")) {
      const namedIds = titlesIn(text, DESCRIBE_TITLE).flatMap((title) => /CON-\d+/.exec(title)?.[0] ?? []);
      const id = namedIds[0];
      if (id === undefined) {
        problems.push(`${path} names no CON item in a describe title`);
      } else if (!connectionIds.has(id)) {
        problems.push(`${path} names ${id}, which doesn't exist`);
      } else {
        const counts = integrationCaseCounts.get(id) ?? { withCode: 0, todo: 0 };
        counts.withCode += [...text.matchAll(/\bit(?:\.fails)?\(/g)].length;
        counts.todo += [...text.matchAll(/\bit\.todo\(/g)].length;
        integrationCaseCounts.set(id, counts);
      }
    } else if (path.startsWith("src/")) {
      const componentFolder = path.split("/")[1] ?? "";
      const designPath = PAGES_FOLDERS.has(componentFolder) ? "MODULES/pages.md" : `MODULES/${componentFolder}.md`;
      const moduleNames = moduleNamesIn(project.moduleFiles[designPath] ?? "");
      const titles = titlesIn(text, DESCRIBE_TITLE);
      if (titles.length === 0) {
        problems.push(`${path} names no module in a describe title`);
      }
      for (const title of titles.filter((describeTitle) => !moduleNames.includes(describeTitle))) {
        problems.push(`${path}: "${title}" is not a module in ${designPath}`);
      }
      countUp(unitTestFileCounts, designPath);
    }
  }

  const coverage = [
    "## Acceptance criteria",
    "",
    tableRow(["Criterion", "SYS items", "Acceptance tests"]),
    tableRow(["---", "---", "---"]),
    ...criterionIds.map((id) => tableRow([id, systemItemsServing(id).join(", "), acceptanceTestCounts.get(id) ?? 0])),
    "",
    "## SYS items",
    "",
    tableRow(["SYS", "Serves", "Components", "System tests"]),
    tableRow(["---", "---", "---", "---"]),
    ...systemItems.map((item) =>
      tableRow([item.id, item.isConstraint ? "constraint" : item.serves.join(", "), componentsImplementing(item.id).join(", "), systemTestCounts.get(item.id) ?? 0]),
    ),
    "",
    "## Connections",
    "",
    tableRow(["CON", "Used by", "Integration cases with code", "Todo cases"]),
    tableRow(["---", "---", "---", "---"]),
    ...connections.map((connection) => {
      const counts = integrationCaseCounts.get(connection.id) ?? { withCode: 0, todo: 0 };
      return tableRow([connection.id, connection.usedBy.join(", "), counts.withCode, counts.todo]);
    }),
    "",
    "## Components",
    "",
    tableRow(["Component", "Module design", "Unit test files"]),
    tableRow(["---", "---", "---"]),
    ...components.map((component) =>
      tableRow([component.name, moduleDesignPath(component.name), unitTestFileCounts.get(moduleDesignPath(component.name)) ?? 0]),
    ),
  ].join("\n");

  return { problems, coverage };
}

function readFiles(patterns: string[], skip: string[] = []): Record<string, string> {
  const paths = patterns.flatMap((pattern) => globSync(pattern)).filter((path) => !skip.includes(path));
  return Object.fromEntries(paths.map((path) => [path, readFileSync(path, "utf8")]));
}

function runTraceCheck(): void {
  const { problems, coverage } = traceReport({
    requirementFiles: readFiles(["REQUIREMENTS/*.md"], ["REQUIREMENTS/README.md", "REQUIREMENTS/BACKLOG.md"]),
    system: readFileSync("SYSTEM.md", "utf8"),
    architecture: readFileSync("ARCHITECTURE.md", "utf8"),
    moduleFiles: readFiles(["MODULES/*.md"]),
    testFiles: readFiles([
      "src/**/*.test.ts",
      "tests/integration/**/*.test.ts",
      "tests/system/**/*.spec.ts",
      "tests/acceptance/**/*.spec.ts",
    ]),
  });
  console.log(coverage);
  if (problems.length > 0) {
    console.error(`\nThe trace check found ${String(problems.length)} problems:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log("\nThe trace check found no problems.");
  }
}

// Only when run as a command, not when the tests import it.
if (process.argv[1]?.endsWith("trace-check.ts") === true) {
  runTraceCheck();
}
