import { describe, expect, it } from "vitest";
import { traceReport, type ProjectTexts } from "./trace-check";

// The smallest project that traces cleanly, for each test to break in one place.
function cleanProject(): ProjectTexts {
  return {
    requirementFiles: {
      "REQUIREMENTS/CART.md": "# Cart\n\nThese requirements serve PURPOSE in [README.md](../README.md).\n\n## REQ-1 Add\n\n- REQ-1.1: Given, when, then.\n- REQ-1.2: Given, when, then.\n",
    },
    system: "# System\n\n### SYS-1 Add\n\nServes: REQ-1.1, REQ-1.2.\n\n### SYS-2 Rule\n\nReason: an outside rule.\n",
    architecture:
      "# Architecture\n\n| ID | From → to | Used by | Sent |\n| --- | --- | --- | --- |\n| CON-1 | Pages → Cart | SYS-1 | a line |\n\n## COMPONENTS\n\n### Cart\n\n- Implements: SYS-1 to SYS-2.\n\n## EXTENDING\n",
    moduleFiles: { "MODULES/cart.md": "# Cart\n\nFor [ARCHITECTURE.md](../ARCHITECTURE.md#cart).\n\n| Module | File | Job |\n| --- | --- | --- |\n| lines | src/cart/lines.ts | Lines |\n" },
    testFiles: {
      "tests/system/sys-1.spec.ts": 'test("SYS-1: adding shows the line", async () => {});',
      "tests/integration/con-1.test.ts": 'describe("CON-1 Pages → Cart", () => { it("adds", () => {}); it.todo("refuses"); });',
      "src/cart/lines.test.ts": 'describe("lines", () => { it("adds", () => {}); });',
    },
  };
}

describe("trace check", () => {
  it("finds no problems in a project whose links all hold", () => {
    expect(traceReport(cleanProject()).problems).toEqual([]);
  });

  it("reports a criterion no SYS item serves", () => {
    const project = cleanProject();
    project.system = project.system.replace("Serves: REQ-1.1, REQ-1.2.", "Serves: REQ-1.1.");
    expect(traceReport(project).problems).toEqual(["REQ-1.2 is served by no SYS item"]);
  });

  it("counts every SYS item inside a range as implemented", () => {
    const project = cleanProject();
    project.architecture = project.architecture.replace("SYS-1 to SYS-2", "SYS-1");
    expect(traceReport(project).problems).toEqual(["SYS-2 is implemented by no component"]);
  });

  it("reports a SYS item that names neither a REQ nor a reason", () => {
    const project = cleanProject();
    project.system = project.system.replace("Reason: an outside rule.", "Just text.");
    expect(traceReport(project).problems).toEqual(["SYS-2 names no REQ and gives no reason"]);
  });

  it("reports links to IDs that don't exist", () => {
    const project = cleanProject();
    project.system = project.system.replace("Serves: REQ-1.1, REQ-1.2.", "Serves: REQ-1.1, REQ-1.2, REQ-9.1.");
    project.architecture = project.architecture.replace("| CON-1 | Pages → Cart | SYS-1 |", "| CON-1 | Pages → Cart | SYS-1, SYS-7 |");
    expect(traceReport(project).problems).toEqual(["SYS-1 serves REQ-9.1, which doesn't exist", "CON-1 is used by SYS-7, which doesn't exist"]);
  });

  it("reports a component with no module design, and a module design for no component", () => {
    const project = cleanProject();
    project.moduleFiles = { "MODULES/basket.md": "# Basket\n" };
    // Without Cart's module design its unit test names no module either, which another test covers.
    delete project.testFiles["src/cart/lines.test.ts"];
    expect(traceReport(project).problems).toEqual([
      "Component Cart has no module design in MODULES/cart.md",
      "MODULES/basket.md is the module design of no component in ARCHITECTURE.md",
    ]);
  });

  it("reports tests that name no item, or one that doesn't exist", () => {
    const project = cleanProject();
    project.testFiles["tests/system/sys-9.spec.ts"] = 'test("SYS-9: nothing", async () => {});\ntest("a page opens", async () => {});';
    project.testFiles["tests/integration/con-1.test.ts"] = 'describe("Pages to Cart", () => { it("adds", () => {}); });';
    project.testFiles["src/cart/lines.test.ts"] = 'describe("totals", () => { it("adds", () => {}); });';
    // Test files are checked in path order, so the report is the same on every machine.
    expect(traceReport(project).problems).toEqual([
      'src/cart/lines.test.ts: "totals" is not a module in MODULES/cart.md',
      "tests/integration/con-1.test.ts names no CON item in a describe title",
      'tests/system/sys-9.spec.ts: "SYS-9: nothing" names SYS-9, which doesn\'t exist',
      'tests/system/sys-9.spec.ts: "a page opens" names no SYS item',
    ]);
  });

  it("counts unit tests under src/app/ and src/pages-support/ against Pages' module design", () => {
    const project = cleanProject();
    project.architecture = project.architecture.replace("## EXTENDING", "### Pages\n\n- Implements: SYS-1.\n\n## EXTENDING");
    project.moduleFiles["MODULES/pages.md"] =
      "# Pages\n\nFor [ARCHITECTURE.md](../ARCHITECTURE.md#pages).\n\n| Module | File | Job |\n| --- | --- | --- |\n| showing | src/pages-support/showing.ts | Prices |\n| product list | src/app/page.tsx | Products |\n";
    project.testFiles["src/pages-support/showing.test.ts"] = 'describe("showing", () => { it("shows yen", () => {}); });';
    project.testFiles["src/app/product-list.test.ts"] = 'describe("product list", () => { it("lists", () => {}); });';
    const { problems, coverage } = traceReport(project);
    expect(problems).toEqual([]);
    expect(coverage).toContain("| Pages | MODULES/pages.md | 2 |");
  });

  it("rejects rows from later tables such as DATA as module names", () => {
    const project = cleanProject();
    project.moduleFiles["MODULES/cart.md"] = `${project.moduleFiles["MODULES/cart.md"] ?? ""}\n## DATA\n\n| Table | Columns |\n| --- | --- |\n| cart_line | customer_id |\n`;
    project.testFiles["src/cart/lines.test.ts"] = 'describe("cart_line", () => { it("adds", () => {}); });';
    expect(traceReport(project).problems).toEqual([
      'src/cart/lines.test.ts: "cart_line" is not a module in MODULES/cart.md',
    ]);
  });

  it("lists each item with the items below that serve it in the coverage table", () => {
    const { coverage } = traceReport(cleanProject());
    expect(coverage).toContain("| SYS-1 | REQ-1.1, REQ-1.2 | Cart | 1 |");
    expect(coverage).toContain("| CON-1 | SYS-1 | 1 | 1 |");
  });
});
