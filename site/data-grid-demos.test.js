const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "data-grid-demos.js"), "utf8");
const styles = fs.readFileSync(path.join(__dirname, "data-grid-demos.css"), "utf8");
const context = vm.createContext({ window: {} });
vm.runInContext(source, context, { filename: "data-grid-demos.js" });
const demos = context.window.DATA_GRID_DEMOS;

test("renders one Copy for AI action for every DataGrid example", () => {
  const html = demos.html();
  const buttons = [...html.matchAll(/data-dgd-ai="([^"]+)"/g)].map((match) => match[1]);
  const ids = ["full-example", ...demos.examples.map((example) => example.id)];

  assert.equal(buttons.length, 22);
  assert.deepEqual([...buttons], ids);
  assert.equal(new Set(buttons).size, ids.length);
  assert.equal((html.match(/class="dgd-example-panel dgd-preview-panel"/g) || []).length, 0);
  assert.equal((html.match(/class="dgd-example-panel dgd-code-panel"/g) || []).length, 0);
  assert.equal((html.match(/class="dgd-example-shell"/g) || []).length, 22);
  assert.equal((html.match(/class="pv-toolbar dgd-example-toolbar"/g) || []).length, 22);
  assert.equal((html.match(/data-dgd-mode="preview"/g) || []).length, 22);
  assert.equal((html.match(/data-dgd-mode="code"/g) || []).length, 22);
  assert.equal((html.match(/type="button" class="pv-ai-btn dgd-ai-copy"/g) || []).length, 22);
  assert.equal((html.match(/role="status" aria-live="polite"/g) || []).length, 22);
  assert.equal((html.match(/<h3>Preview<\/h3>/g) || []).length, 0);
  assert.equal((html.match(/<h3>Code<\/h3>/g) || []).length, 0);
  assert.equal((html.match(/class="dgd-reference"/g) || []).length, 21);
  assert.equal((html.match(/Related config, state, actions &amp; helpers/g) || []).length, 21);
  assert.doesNotMatch(html, />undefined</);
  assert.equal((html.match(/class="preview-bar"/g) || []).length, 0);
  assert.equal((html.match(/Live preview/g) || []).length, 0);
  assert.equal((html.match(/class="dgd-local-index"/g) || []).length, 0);
  assert.doesNotMatch(html, /id="d"/);
});

test("builds unique standalone prompts for every example", () => {
  const ids = ["full-example", ...demos.examples.map((example) => example.id)];
  const prompts = ids.map((id) => demos.aiPrompt(id));

  assert.equal(new Set(prompts).size, ids.length);
  for (let index = 0; index < ids.length; index += 1) {
    const prompt = prompts[index];
    const example = ids[index] === "full-example"
      ? { title: "Full example", summary: "A realistic workspace" }
      : demos.examples[index - 1];
    assert.match(prompt, new RegExp("SerumUI DataGrid example: " + example.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(prompt, /Purpose:/);
    assert.match(prompt, /Complete usage and state\/event wiring/);
    assert.match(prompt, /data_grid_apply/);
    assert.match(prompt, /Exact relevant signature/);
    assert.match(prompt, /Parameters, types and defaults/);
    assert.match(prompt, /Accessibility and edge cases/);
    assert.doesNotMatch(prompt, /<button|Live preview|Isolated state|Copy<\/span>/);
  }
});

test("escapes Copy for AI control labels and identifiers", () => {
  const html = demos.copyAiButton('typed" data-extra="bad', '<script>alert("x")</script>');

  assert.match(html, /typed&quot; data-extra=&quot;bad/);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("returns no payload for an unknown example", () => {
  assert.equal(demos.aiPrompt("not-a-grid-example"), "");
});

test("provides complete collapsed-sidebar navigation targets", () => {
  assert.equal(demos.navigationSections.length, 23);
  assert.equal(demos.navigationSections[0].id, "dgd-full-example");
  assert.equal(demos.navigationSections.at(-1).id, "dgd-global-reference");
  assert.equal(new Set(demos.navigationSections.map((section) => section.id)).size, 23);
});

test("renders valid comma-separated Blood collection samples", () => {
  const prompt = demos.aiPrompt("full-example");
  const typed = demos.aiPrompt("typed");

  assert.match(prompt, /editable: true },\n\s+DataGridColumn/);
  assert.match(prompt, /pin: \.Right },\n\]\n/);
  assert.match(typed, /\.Text \{ value: "Aster" \},/);
  assert.match(typed, /\.Empty,\n\]/);
});

test("normalizes two-column DataGrid action and helper reference rows", () => {
  assert.deepEqual([...demos.referenceCells(["Sort", "Cycle a primary sort."], "DataGridAction")], [
    "Sort", "Action", "Cycle a primary sort."
  ]);
  assert.deepEqual([...demos.referenceCells(["data_grid_csv(...)", "Serialize visible values."], "Public helpers")], [
    "data_grid_csv(...)", "Helper", "Serialize visible values."
  ]);
  assert.deepEqual([...demos.referenceCells(["id", "str", "Stable identity."], "DataGridRow")], [
    "id", "str", "Stable identity."
  ]);
});

test("documents the native signature and defaults used by the Blood source", () => {
  const native = fs.readFileSync(path.join(__dirname, "..", "src", "components", "data_grid.blood"), "utf8");
  const catalog = fs.readFileSync(path.join(__dirname, "catalog.js"), "utf8");
  const docs = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
  const nativeParams = native.match(/pub fn data_grid<Msg>\(([\s\S]*?)\)\s*\{/)[1]
    .replace(/\s+/g, " ")
    .replace(/,\s*$/, "")
    .trim();
  const nativeSignature = "pub fn data_grid<Msg>(" + nativeParams + ")";
  const catalogSignature = catalog.match(/signature: "(pub fn data_grid<Msg>[^"]+)"/)[1];

  assert.ok(catalogSignature.replace(/\s+/g, " ").includes(nativeSignature));
  [
    "pub width: f32 = 148.0",
    "pub min_width: f32 = 72.0",
    "pub sortable: bool = true",
    "pub editable: bool = false",
    "pub pin: DataGridPin = .None",
    "pub format: DataGridFormat = .Auto",
    "pub page: u64 = 0u64",
    "pub page_size: u64 = 25u64",
    "pub selection: DataGridSelection = .Multiple",
    "pub viewport_height: f32 = 320.0",
    "pub row_height: f32 = 36.0"
  ].forEach((declaration) => assert.ok(native.includes(declaration), declaration));
  [
    "148.0", "72.0", ".None", ".Auto", "0 / 25",
    ".Multiple", "320 / 36", "menu_highlight",
    "data_grid_display_value(rows, row, columns, column)",
    "data_grid_filtered_display_value(rows, row, columns, state, column)"
  ].forEach((documented) => assert.ok(docs.includes(documented), documented));
  [
    "DataGridValue.text", "data_grid_formatted_value", "data_grid_display_value",
    "data_grid_filtered_display_value", "data_grid_value_from_text", "data_grid_edit_value",
    "data_grid_visible_rows", "data_grid_page_rows", "data_grid_state",
    "data_grid_apply", "data_grid_csv"
  ].forEach((helper) => assert.ok(docs.includes(helper), helper));
});

test("keeps focused example prose and labels unique", () => {
  const titles = demos.examples.map((example) => example.title);
  const summaries = demos.examples.map((example) => example.summary);

  assert.equal(new Set(titles).size, titles.length);
  assert.equal(new Set(summaries).size, summaries.length);
  for (const example of demos.examples) {
    const html = demos.exampleHtml(example.id);
    assert.doesNotMatch(html, /Live preview/);
    assert.equal((html.match(/Interactive preview/g) || []).length, 1);
    assert.equal((html.match(/Blood source pattern/g) || []).length, 1);
  }
});

test("standalone example documents retain their own Copy for AI action", () => {
  for (const example of demos.examples) {
    const html = demos.exampleHtml(example.id);
    assert.match(html, new RegExp('data-dgd-ai="' + example.id + '"'));
    assert.equal((html.match(/data-dgd-ai=/g) || []).length, 1);
  }
});

test("applies typed numeric, date and boolean filters with compound logic", () => {
  const behavior = demos.behavior;
  const numeric = behavior.filterRows(behavior.rows, [
    { column: "count", operator: "gte", value: "12" }
  ], "and");
  const compoundAnd = behavior.filterRows(behavior.rows, [
    { column: "status", operator: "equals", value: "Ready" },
    { column: "active", operator: "is-true", value: "" },
    { column: "updated", operator: "after", value: "2026-12-20" }
  ], "and");
  const compoundOr = behavior.filterRows(behavior.rows, [
    { column: "count", operator: "lt", value: "5" },
    { column: "active", operator: "is-false", value: "" }
  ], "or");

  assert.deepEqual(Array.from(numeric, (row) => row.id), ["r1", "r3", "r5"]);
  assert.deepEqual(Array.from(compoundAnd, (row) => row.id), ["r1", "r3"]);
  assert.deepEqual(Array.from(compoundOr, (row) => row.id), ["r2", "r4", "r5"]);
});

test("preserves stable source order through arbitrary multi-sort chains", () => {
  const behavior = demos.behavior;
  const sorted = behavior.sortRows(behavior.rows, [
    { column: "status", direction: "asc" },
    { column: "score", direction: "desc" },
    { column: "count", direction: "asc" }
  ]);

  assert.deepEqual(Array.from(sorted, (row) => row.id), ["r4", "r1", "r3", "r5", "r2"]);
  assert.deepEqual(Array.from(behavior.rows, (row) => row.id), ["r1", "r2", "r3", "r4", "r5"]);
});

test("neutralizes formulas and quotes CSV values", () => {
  assert.equal(demos.behavior.csvValue('=HYPERLINK("x")'), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(demos.behavior.csvValue("plain"), '"plain"');
});

test("hardens existing interaction surfaces with observable states", () => {
  assert.match(source, /"Home"/);
  assert.match(source, /"End"/);
  assert.match(source, /"PageUp"/);
  assert.match(source, /"PageDown"/);
  assert.match(source, /header\.indeterminate = someChecked && !allChecked/);
  assert.match(source, /event\.shiftKey && anchor >= 0/);
  assert.match(source, /popup\.getAttribute\("role"\) === "menu"/);
  assert.match(source, /Stale response discarded/);
  assert.match(source, /Rendered " \+ rendered \+ " cells/);
  assert.match(source, /Toggle Count/);
  assert.match(source, /All columns restored/);
  assert.match(source, /equivalent text/);
});

test("applies immutable controlled add, update and remove transactions", () => {
  const behavior = demos.behavior;
  const original = Array.from(behavior.rows);
  const added = behavior.applyRowTransaction(original, {
    type: "add",
    row: { id: "tx-1", name: "Nova" }
  });
  const updated = behavior.applyRowTransaction(added, {
    type: "update",
    id: "r1",
    changes: { count: 30, status: "Review" }
  });
  const removed = behavior.applyRowTransaction(updated, { type: "remove", id: "r2" });

  assert.equal(original.length, 5);
  assert.equal(added.length, 6);
  assert.equal(updated.find((row) => row.id === "r1").count, 30);
  assert.equal(original.find((row) => row.id === "r1").count, 18);
  assert.equal(removed.some((row) => row.id === "r2"), false);
});

test("undo and redo preserve filter sort selection layout and transactions", () => {
  const behavior = demos.behavior;
  const initial = {
    rows: Array.from(behavior.rows),
    state: {
      filters: [{ column: "status", operator: "equals", value: "Ready" }],
      sort: [{ column: "count", direction: "asc" }],
      selected: new Set(["r1"]),
      order: ["Name", "Status", "Count"]
    }
  };
  const history = behavior.createGridHistory(initial);
  const changed = {
    rows: behavior.applyRowTransaction(initial.rows, {
      type: "add",
      row: { id: "tx-2", name: "Nova" }
    }),
    state: {
      filters: [],
      sort: [{ column: "score", direction: "desc" }],
      selected: new Set(["r2", "tx-2"]),
      order: ["Count", "Name", "Status"]
    }
  };

  assert.equal(history.commit(changed), true);
  const undone = history.undo();
  assert.equal(undone.rows.length, 5);
  assert.equal(Array.isArray(Array.from(undone.state.selected)), true);
  assert.deepEqual(Array.from(undone.state.selected), ["r1"]);
  assert.deepEqual(Array.from(undone.state.order), ["Name", "Status", "Count"]);
  const redone = history.redo();
  assert.equal(redone.rows.length, 6);
  assert.deepEqual(Array.from(redone.state.selected), ["r2", "tx-2"]);
  assert.deepEqual(Array.from(redone.state.order), ["Count", "Name", "Status"]);
});

test("clears redo on a new committed branch and bounds history", () => {
  const history = demos.behavior.createGridHistory({ value: 0 }, 2);
  history.commit({ value: 1 });
  history.commit({ value: 2 });
  history.commit({ value: 3 });
  assert.deepEqual(JSON.parse(JSON.stringify(history.size())), { undo: 2, redo: 0 });
  history.undo();
  assert.equal(history.canRedo(), true);
  history.commit({ value: 9 });
  assert.equal(history.canRedo(), false);
  assert.equal(history.undo().value, 2);
});

test("serializes and restores complete snapshots with set identity", () => {
  const snapshot = {
    rows: [{ id: "r1", count: 9 }],
    state: { selected: new Set(["r1"]), filters: [], layout: { hidden: new Set(["team"]) } }
  };
  const encoded = demos.behavior.gridSnapshot(snapshot);
  const restored = demos.behavior.restoreGridSnapshot(encoded);

  assert.equal(restored.rows[0].count, 9);
  assert.equal(Array.isArray(Array.from(restored.state.selected)), true);
  assert.equal(restored.state.layout.hidden.has("team"), true);
  assert.doesNotMatch(encoded, /undefined/);
});

test("exposes controlled state actions in async toolbar and full example", () => {
  assert.match(source, /"Save snapshot"/);
  assert.match(source, /"Restore snapshot"/);
  assert.match(source, /"Save state"/);
  assert.match(source, /"Restore state"/);
  assert.match(source, /"Add transaction"/);
  assert.match(source, /"Add row"/);
  assert.match(source, /"Remove selection"/);
  assert.match(source, /"Pin selected rows"/);
  assert.match(source, /dgd-row-number/);
  assert.match(source, /changedCells\.add/);
  assert.match(source, /is-cell-changed/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /container-name: dgd-preview/);
  assert.match(styles, /dgd-state-output\[hidden\]/);
  assert.match(source, /createGridHistory\(\{ rows: localRows \}\)/);
  assert.match(source, /function capture\(message, dataChange\)/);
  assert.match(source, /if \(dataChange\) history\.commit\(\{ rows: localRows \}\)/);
  assert.match(source, /message\.replace\(\/\[\.\\s\]\+\$\/, ""\)/);
  assert.match(source, /"More actions"/);
  assert.match(source, /"Open Filters panel"/);
  assert.match(source, /"Open Columns panel"/);
  assert.match(source, /"Open State panel"/);
  assert.match(source, /"Open " \+ label/);
  assert.match(source, /Full grid state snapshot saved/);
  assert.match(source, /Full example grid state snapshot/);
  assert.match(source, /snapshotOutput\.hidden = true/);
  assert.match(source, /snapshotOutput\.hidden = false/);
});

test("keeps pinned rows stable at the start without mutating source order", () => {
  const behavior = demos.behavior;
  const pinned = new Set(["r3", "r1"]);
  const ordered = behavior.pinRowsFirst(behavior.rows, pinned);
  assert.deepEqual(Array.from(ordered, (row) => row.id), ["r1", "r3", "r2", "r4", "r5"]);
  assert.deepEqual(Array.from(behavior.rows, (row) => row.id), ["r1", "r2", "r3", "r4", "r5"]);
});

test("quick filter requires every token and ignores case", () => {
  const matches = demos.behavior.quickFilterRows(demos.behavior.rows, "READY FIELD");
  const numeric = demos.behavior.quickFilterRows(demos.behavior.rows, "24 STUDIO");
  assert.deepEqual(Array.from(matches, (row) => row.id), ["r1"]);
  assert.deepEqual(Array.from(numeric, (row) => row.id), ["r3"]);
});

test("selects operator-specific input arity by type", () => {
  const behavior = demos.behavior;
  assert.equal(behavior.filterInputKind("number", "between"), "range");
  assert.equal(behavior.filterInputKind("date", "after"), "date");
  assert.equal(behavior.filterInputKind("set", "equals"), "select");
  assert.equal(behavior.filterInputKind("boolean", "is-true"), "none");
  assert.equal(behavior.filterInputKind("text", "contains"), "text");
  assert.ok(behavior.filterOperators("number").some((entry) => entry[0] === "not-between"));
  assert.ok(behavior.filterOperators("boolean").some((entry) => entry[0] === "is-false"));
});

test("normalizes a two-condition pending filter model", () => {
  const draft = demos.behavior.normalizeFilterDraft({
    logic: "invalid",
    conditions: [
      { column: "count", operator: "between", value: 1, value2: 9 },
      { column: "status", operator: "equals", value: "Ready" },
      { column: "name", operator: "contains", value: "extra" }
    ]
  });
  assert.equal(draft.logic, "and");
  assert.equal(draft.conditions.length, 2);
  assert.equal(draft.conditions[0].value2, 9);
  assert.deepEqual(Array.from(draft.conditions, (item) => item.column), ["count", "status"]);
});

test("renders parity controls with distinct filter and menu semantics", () => {
  assert.match(source, /Typed compound filters/);
  assert.match(source, /Filter draft reset to applied state/);
  assert.match(source, /Filter draft cleared; Apply commits the clear/);
  assert.match(source, /Filter changes cancelled/);
  assert.match(source, /Floating .* filter applied/);
  assert.match(source, /Choose columns…/);
  assert.match(source, /Pin →/);
  assert.match(source, /Column chooser reset to defaults/);
  assert.match(source, /Cut row/);
  assert.match(source, /Copy row/);
  assert.match(source, /Paste row/);
  assert.match(source, /Export row → CSV/);
  assert.match(source, /Shift\+F10/);
  assert.match(source, /event\.key === "Tab"/);
  assert.match(source, /Filters panel/);
  assert.match(source, /Columns panel/);
  assert.match(source, /Data panel/);
});
