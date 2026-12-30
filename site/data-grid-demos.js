(function () {
  "use strict";

  var rows = [
    { id: "r1", name: "Aster", status: "Ready", count: 18, score: 92, active: true, team: "Field", updated: "2026-12-29" },
    { id: "r2", name: "Cedar", status: "Review", count: 7, score: 74, active: false, team: "Field", updated: "2026-12-18" },
    { id: "r3", name: "Morrow", status: "Ready", count: 24, score: 88, active: true, team: "Studio", updated: "2026-12-27" },
    { id: "r4", name: "Vela", status: "Blocked", count: 3, score: 61, active: true, team: "Studio", updated: "2026-11-30" },
    { id: "r5", name: "Oriel", status: "Review", count: 12, score: 83, active: false, team: "Field", updated: "2026-12-21" },
    { id: "r6", name: "Sable", status: "Ready", count: 31, score: 95, active: true, team: "Studio", updated: "2026-12-30" }
  ];

  var columns = [
    { id: "name", label: "Name", width: 148, editable: true },
    { id: "status", label: "Status", width: 112, editable: true },
    { id: "count", label: "Count", width: 88, editable: true },
    { id: "score", label: "Score", width: 88 },
    { id: "team", label: "Team", width: 106, responsive: true }
  ];

  var examples = [
    {
      id: "search",
      title: "Search",
      summary: "Search every visible value with one caller-owned query.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Query { text: query.clone() }, rows, columns)'
    },
    {
      id: "filters",
      title: "Column filters",
      summary: "Combine simple contains filters without a separate filter panel.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Filter { column: 1u64, text: "Ready" }, rows, columns)'
    },
    {
      id: "sort",
      title: "Stable sorting",
      summary: "Cycle ascending, descending, and source order by header.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Sort { column: 2u64 }, rows, columns)'
    },
    {
      id: "paging",
      title: "Pagination",
      summary: "Keep page and page size in caller-owned state.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .PageSize { size: 2u64 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Page { page: 1u64 }, rows, columns)'
    },
    {
      id: "selection",
      title: "Selection",
      summary: "Select rows by stable identity or toggle the current page.",
      source: 'state.grid.selection = .Multiple\nstate.grid = data_grid_apply(state.grid,\n    .Select { row_id: id.clone(), additive: true }, rows, columns)'
    },
    {
      id: "editing",
      title: "Cell editing",
      summary: "Edit a basic cell and validate the typed result before commit.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Edit { row_id: id.clone(), column: 0u64 }, rows, columns)\nlet value = data_grid_edit_value(column, previous, state.grid.edit_text)'
    },
    {
      id: "layout",
      title: "Column layout",
      summary: "Resize, reorder, hide, and restore ordinary columns.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Resize { column: 0u64, width: 180.0 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Move { column: 0u64, before: 2u64 }, rows, columns)'
    },
    {
      id: "export",
      title: "CSV export",
      summary: "Create safe quoted CSV for the current visible page.",
      source: 'let csv = data_grid_csv(rows, columns, state.grid)\n// The host writes or shares the returned text.'
    },
    {
      id: "responsive",
      title: "Responsive table",
      summary: "Keep the showcase left-aligned with compact density and horizontal scrolling.",
      source: 'state.grid.row_height = if compact { 32.0 } else { 36.0 }\n// The scroll container exposes every retained column on narrow screens.'
    }
  ];

  var docs = {
    search: [
      "DataGridAction.Query replaces one global query and resets pagination.",
      "Search reads the text representation of every typed value; the host owns case and locale policy."
    ],
    filters: [
      "DataGridAction.Filter updates one contains filter indexed by the source column.",
      "Filters compose conjunctively and ClearFilters also clears the global query."
    ],
    sort: [
      "DataGridAction.Sort cycles a single source column through None, Asc and Desc.",
      "Sorting never mutates source rows and keeps equal values in stable source order."
    ],
    paging: [
      "Page and PageSize remain caller-owned and zero size normalizes to 25.",
      "Changing filters, search, sort, or page size returns the user to the first page."
    ],
    selection: [
      "Selection stores stable row IDs and supports None, Single, and Multiple modes.",
      "SelectPage skips rows whose selectable flag is false."
    ],
    editing: [
      "Edit begins an edit, EditText updates its draft, and the host validates with data_grid_edit_value.",
      "The host applies a valid value to its source rows before dispatching CommitEdit."
    ],
    layout: [
      "Resize and Move update caller-owned width and source-order vectors.",
      "ToggleColumn and ShowAllColumns provide direct basic visibility controls."
    ],
    export: [
      "data_grid_csv quotes fields and neutralizes spreadsheet formula prefixes.",
      "CSV delivery through a download or clipboard remains a host responsibility."
    ],
    responsive: [
      "The native grid scrolls horizontally when columns cannot fit the available width.",
      "row_height is caller-owned so compact hosts can retain readable hit targets."
    ]
  };

  var reference = {
    search: [["query", "str = \"\"", "Global text query."], ["Query { text }", "DataGridAction", "Replace search and reset the page."]],
    filters: [["filters", "Vec<str> = []", "One contains filter per source column."], ["Filter / ClearFilters", "DataGridAction", "Update one filter or clear all filters."]],
    sort: [["sort_column / sort", "u64 / DataGridSort", "Source column and None, Asc, or Desc."], ["Sort { column }", "DataGridAction", "Cycle the selected column."]],
    paging: [["page / page_size", "u64 / u64 = 0 / 25", "Zero-based page and rows per page."], ["Page / PageSize", "DataGridAction", "Move or resize the page."]],
    selection: [["selected", "Vec<str> = []", "Stable selected row IDs."], ["Select / SelectPage", "DataGridAction", "Toggle a row or the visible page."]],
    editing: [["edit_row / edit_text", "str / str", "Caller-owned edit target and draft."], ["data_grid_edit_value", "Option<DataGridValue>", "Typed and option validation."]],
    layout: [["order / widths / hidden", "Vec<u64> / Vec<f32> / Vec<bool>", "Column layout vectors."], ["Resize / Move / ToggleColumn", "DataGridAction", "Update width, source order, or visibility."]],
    export: [["data_grid_csv", "(rows, columns, state) -> str", "Serialize the current visible page."], ["Export", "DataGridAction", "Host export signal."]],
    responsive: [["row_height", "f32 = 36.0", "Host-controlled density."], ["scroll body", "native behavior", "Horizontal overflow preserves access to all columns."]]
  };

  var fullSignature = "pub fn data_grid<Msg>(mut v: ui.View<Msg>, key: str, columns: [DataGridColumn], rows: Vec<DataGridRow>, state: DataGridState, p: serumui.Palette, on_action: |DataGridAction| -> Msg)";

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function csvValue(value) {
    var text = String(value == null ? "" : value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function quickFilterRows(data, query) {
    var tokens = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return data.slice();
    return data.filter(function (row) {
      var text = Object.keys(row).map(function (key) { return String(row[key]); }).join(" ").toLowerCase();
      return tokens.every(function (token) { return text.indexOf(token) >= 0; });
    });
  }

  function filterRows(data, filters) {
    return data.filter(function (row) {
      return Object.keys(filters).every(function (column) {
        var wanted = String(filters[column] || "").toLowerCase();
        return !wanted || String(row[column] == null ? "" : row[column]).toLowerCase().indexOf(wanted) >= 0;
      });
    });
  }

  function sortRows(data, sort) {
    if (!sort) return data.slice();
    return data.map(function (row, index) { return { row: row, index: index }; }).sort(function (a, b) {
      var left = a.row[sort.column];
      var right = b.row[sort.column];
      var compared = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right));
      if (!compared) return a.index - b.index;
      return sort.direction === "asc" ? compared : -compared;
    }).map(function (entry) { return entry.row; });
  }

  function parseEdit(previous, text) {
    if (typeof previous === "number") {
      var number = Number(text);
      return Number.isFinite(number) ? number : null;
    }
    if (typeof previous === "boolean") {
      if (text === "true") return true;
      if (text === "false") return false;
      return null;
    }
    return text;
  }

  function referenceCells(row, section) {
    if (row.length >= 3) return row.slice(0, 3);
    return [row[0], section === "Public helpers" ? "Helper" : "Action", row[1] || ""];
  }

  function tableRows(section, rowsToRender) {
    return '<table class="api"><thead><tr><th>' +
      (section === "DataGridAction" ? "Action" : "Config, state or helper") +
      '</th><th>Type / shape</th><th>Behavior</th></tr></thead><tbody>' +
      rowsToRender.map(function (row) {
        var cells = referenceCells(row, section);
        return "<tr><td>" + escapeHtml(cells[0]) + "</td><td>" + escapeHtml(cells[1]) +
          "</td><td>" + escapeHtml(cells[2]) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  function copyAiButton(id, title) {
    return '<button type="button" class="pv-ai-btn dgd-ai-copy" data-dgd-ai="' + escapeHtml(id) +
      '" aria-label="Copy ' + escapeHtml(title) + ' example for AI"><span>Copy for AI</span></button>' +
      '<span class="sr-only" data-dgd-ai-status role="status" aria-live="polite"></span>';
  }

  function toolbarHtml(id, title) {
    return '<div class="pv-toolbar dgd-example-toolbar" data-dgd-toolbar="' + escapeHtml(id) + '">' +
      '<div class="pv-seg" role="group" aria-label="' + escapeHtml(title) + ' view">' +
      '<button type="button" class="on" data-dgd-mode="preview">Preview</button>' +
      '<button type="button" data-dgd-mode="code">Code</button></div>' +
      '<div class="pv-tools-right"><div class="pv-icon-group" role="group" aria-label="Preview width">' +
      '<button type="button" class="pv-icon-btn on" data-dgd-vp="desktop" aria-label="Desktop width">D</button>' +
      '<button type="button" class="pv-icon-btn" data-dgd-vp="tablet" aria-label="Tablet width">T</button>' +
      '<button type="button" class="pv-icon-btn" data-dgd-vp="mobile" aria-label="Mobile width">M</button>' +
      "</div></div>" + copyAiButton(id, title) + "</div>";
  }

  function exampleShellHtml(id, title, source) {
    return '<section class="dgd-section" id="dgd-' + escapeHtml(id) + '">' +
      '<div class="dgd-flagship-head"><div><h2>' + escapeHtml(title) + "</h2><p>" +
      escapeHtml(exampleSpec(id).summary) + '</p></div></div>' +
      toolbarHtml(id, title) +
      '<div class="dgd-example-frame" data-dgd-frame="' + escapeHtml(id) + '" data-vp="desktop">' +
      '<div class="dgd-stage" data-dgd-stage="' + escapeHtml(id) + '"></div>' +
      '<div class="dgd-example-code" data-dgd-code hidden>' +
      '<div class="code-wrap"><pre><code>' + escapeHtml(source) + "</code></pre></div></div></div>" +
      '<p class="dgd-live" role="status" aria-live="polite"></p></section>';
  }

  function fullCompositionCode() {
    return 'pub fn draw_grid<Msg>(\n    mut v: ui.View<Msg>, rows: Vec<DataGridRow>, state: DataGridState,\n    p: serumui.Palette, on_action: |DataGridAction| -> Msg,\n) {\n    data_grid(mut v, "records", columns, rows, state, p, on_action)\n}';
  }

  function flagshipHtml() {
    return '<section class="dgd-section dgd-final" id="dgd-full-example">' +
      '<div class="dgd-flagship-head"><div><h2>Full example</h2>' +
      '<p>A left-aligned, responsive workspace showing the complete basic grid slice.</p></div></div>' +
      toolbarHtml("full-example", "Full example") +
      '<div class="dgd-example-frame" data-dgd-frame="full-example" data-vp="desktop">' +
      '<div class="dgd-stage" data-dgd-stage="full-example"></div>' +
      '<div class="dgd-example-code" data-dgd-code hidden><div class="code-wrap"><pre><code>' +
      escapeHtml(fullCompositionCode()) + "</code></pre></div></div></div>" +
      '<p class="dgd-live" role="status" aria-live="polite"></p></section>';
  }

  function capabilityHtml(example) {
    var itemDocs = docs[example.id] || [];
    return exampleShellHtml(example.id, example.title, example.source) +
      '<section class="dgd-reference"><h3>How it works</h3><p>' + escapeHtml(itemDocs[0] || "") +
      "</p><p>" + escapeHtml(itemDocs[1] || "") + "</p>" +
      '<h3>Related config, state, actions &amp; helpers</h3>' +
      tableRows("Related", reference[example.id] || []) + "</section>";
  }

  function html() {
    return '<div class="dgd-showcase"><header class="dgd-page-head"><h1>DataGrid</h1>' +
      '<p class="lead">A focused controlled grid for search, filtering, sorting, selection, pagination, editing, column layout, CSV, and responsive tables.</p></header>' +
      flagshipHtml() + examples.map(capabilityHtml).join("") +
      '<section class="dgd-section" id="dgd-global-reference"><h2>Global reference</h2>' +
      '<div class="code-wrap"><pre><code>' + escapeHtml(fullSignature) + "</code></pre></div>" +
      tableRows("Configuration", [
        ["columns", "[DataGridColumn]", "Stable IDs, labels, width, format, editor, and capabilities."],
        ["rows", "Vec<DataGridRow>", "Typed cells with stable row IDs."],
        ["state", "DataGridState", "Caller-owned search, filters, sort, page, selection, editing, and layout."],
        ["on_action", "|DataGridAction| -> Msg", "Maps emitted actions into the host message type."]
      ]) +
      tableRows("Public helpers", [
        ["data_grid_state(columns)", "DataGridState", "Initialize order, widths, filters, and visibility."],
        ["data_grid_visible_rows", "Vec<DataGridRow>", "Apply search, filters, and stable sorting."],
        ["data_grid_page_rows", "Vec<DataGridRow>", "Return the current page."],
        ["data_grid_apply", "DataGridState", "Apply one controlled action."],
        ["data_grid_edit_value", "Option<DataGridValue>", "Parse and validate an edit."],
        ["data_grid_csv", "str", "Export safe CSV for the current page."]
      ]) + "</section></div>";
  }

  function exampleSpec(id) {
    if (id === "full-example") {
      return { id: id, title: "Full example", summary: "A realistic workspace using the complete basic grid slice." };
    }
    return examples.filter(function (example) { return example.id === id; })[0];
  }

  function exampleHtml(id) {
    var example = exampleSpec(id);
    if (!example) return "";
    if (id === "full-example") return flagshipHtml();
    return exampleShellHtml(id, example.title, example.source) + capabilityHtml(example).slice(
      exampleShellHtml(example.id, example.title, example.source).length
    );
  }

  function aiPrompt(id) {
    var example = exampleSpec(id);
    if (!example) return "";
    return [
      "SerumUI DataGrid example: " + example.title,
      "Purpose: " + example.summary,
      "Provide complete usage and state/event wiring for the shipped basic DataGrid surface.",
      "Exact relevant signature: " + fullSignature,
      "Parameters, types and defaults:",
      "- DataGridColumn: id, label, width=148, min_width=72, sortable/filterable/editable/resizable/movable booleans, format, editor, options.",
      "- DataGridState: sort, query, per-column filters, page, page_size=25, selected, order, widths, hidden, selection, focus, edit state, row_height=36.",
      "Accessibility and edge cases: preserve stable IDs, row selectability, valid typed edits, page clamping, and keyboard focus.",
      "Use data_grid_apply for actions and data_grid_edit_value before committing source data."
    ].join("\n");
  }

  function makeState() {
    return {
      data: rows.map(function (row) { return Object.assign({}, row); }),
      query: "",
      filters: {},
      sort: null,
      page: 0,
      pageSize: 3,
      selected: new Set(),
      order: columns.map(function (column) { return column.id; }),
      widths: columns.reduce(function (out, column) { out[column.id] = column.width; return out; }, {}),
      hidden: new Set(),
      editing: null
    };
  }

  function visibleRows(state) {
    var searched = quickFilterRows(state.data, state.query);
    var filtered = filterRows(searched, state.filters);
    return sortRows(filtered, state.sort);
  }

  function pageRows(state) {
    var visible = visibleRows(state);
    var pages = Math.max(1, Math.ceil(visible.length / state.pageSize));
    state.page = Math.max(0, Math.min(state.page, pages - 1));
    return visible.slice(state.page * state.pageSize, (state.page + 1) * state.pageSize);
  }

  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }

  function button(text, className, onClick) {
    var element = node("button", className || "dgd-button", text);
    element.type = "button";
    element.addEventListener("click", onClick);
    return element;
  }

  function renderGrid(stage, state, mode, say) {
    stage.innerHTML = "";
    var visible = visibleRows(state);
    var current = pageRows(state);
    var pages = Math.max(1, Math.ceil(visible.length / state.pageSize));

    var toolbar = node("div", "dgd-controls");
    var search = node("input", "dgd-input");
    search.placeholder = "Search all columns";
    search.value = state.query;
    search.setAttribute("aria-label", "Search all columns");
    search.addEventListener("input", function () {
      state.query = search.value;
      state.page = 0;
      renderGrid(stage, state, mode, say);
    });
    toolbar.appendChild(search);
    var count = node("span", "dgd-count", visible.length + " rows · " + state.selected.size + " selected");
    toolbar.appendChild(count);
    toolbar.appendChild(button("Clear filters", "dgd-button", function () {
      state.query = "";
      state.filters = {};
      state.page = 0;
      renderGrid(stage, state, mode, say);
      say("Filters cleared");
    }));
    if (state.hidden.size) {
      toolbar.appendChild(button("Show all columns", "dgd-button", function () {
        state.hidden.clear();
        renderGrid(stage, state, mode, say);
        say("All columns restored");
      }));
    }
    toolbar.appendChild(button("Export CSV", "dgd-button", function () {
      var names = state.order.filter(function (id) { return !state.hidden.has(id); });
      var lines = [names.map(function (id) {
        return csvValue(columns.filter(function (column) { return column.id === id; })[0].label);
      }).join(",")];
      current.forEach(function (row) {
        lines.push(names.map(function (id) { return csvValue(row[id]); }).join(","));
      });
      var output = stage.querySelector("[data-dgd-output]");
      if (!output) {
        output = node("textarea", "dgd-output");
        output.setAttribute("data-dgd-output", "");
        output.readOnly = true;
        stage.appendChild(output);
      }
      output.value = lines.join("\n");
      output.hidden = false;
      say("CSV generated for " + current.length + " visible rows");
    }));
    stage.appendChild(toolbar);

    var wrap = node("div", "dgd-table-wrap");
    var table = node("table", "dgd-table");
    var thead = node("thead");
    var header = node("tr");
    var selectHead = node("th");
    var selectPage = node("input", "dgd-check");
    selectPage.type = "checkbox";
    var selectable = current.filter(function (row) { return row.id !== "r4"; });
    selectPage.checked = selectable.length > 0 && selectable.every(function (row) { return state.selected.has(row.id); });
    selectPage.setAttribute("aria-label", "Select page");
    selectPage.addEventListener("change", function () {
      selectable.forEach(function (row) {
        if (selectPage.checked) state.selected.add(row.id);
        else state.selected.delete(row.id);
      });
      renderGrid(stage, state, mode, say);
    });
    selectHead.appendChild(selectPage);
    header.appendChild(selectHead);

    state.order.forEach(function (id, orderIndex) {
      if (state.hidden.has(id)) return;
      var column = columns.filter(function (item) { return item.id === id; })[0];
      var th = node("th");
      th.style.width = state.widths[id] + "px";
      th.style.minWidth = state.widths[id] + "px";
      var head = node("div", "dgd-column-head");
      var sortLabel = column.label;
      if (state.sort && state.sort.column === id) sortLabel += state.sort.direction === "asc" ? " ↑" : " ↓";
      var sortButton = button(sortLabel, "dgd-th-button", function () {
        state.sort = !state.sort || state.sort.column !== id
          ? { column: id, direction: "asc" }
          : state.sort.direction === "asc"
            ? { column: id, direction: "desc" }
            : null;
        state.page = 0;
        renderGrid(stage, state, mode, say);
        say(column.label + " sort updated");
      });
      head.appendChild(sortButton);
      head.appendChild(button("←", "dgd-icon-button", function () {
        if (orderIndex > 0) {
          state.order.splice(orderIndex, 1);
          state.order.splice(orderIndex - 1, 0, id);
          renderGrid(stage, state, mode, say);
        }
      }));
      head.appendChild(button("→", "dgd-icon-button", function () {
        if (orderIndex + 1 < state.order.length) {
          state.order.splice(orderIndex, 1);
          state.order.splice(orderIndex + 1, 0, id);
          renderGrid(stage, state, mode, say);
        }
      }));
      head.appendChild(button("+", "dgd-icon-button", function () {
        state.widths[id] = Math.min(220, state.widths[id] + 12);
        renderGrid(stage, state, mode, say);
      }));
      head.appendChild(button("−", "dgd-icon-button", function () {
        state.widths[id] = Math.max(72, state.widths[id] - 12);
        renderGrid(stage, state, mode, say);
      }));
      head.appendChild(button("×", "dgd-icon-button", function () {
        state.hidden.add(id);
        renderGrid(stage, state, mode, say);
        say(column.label + " column hidden");
      }));
      th.appendChild(head);
      var filter = node("input", "dgd-input dgd-column-filter");
      filter.placeholder = "Filter " + column.label;
      filter.value = state.filters[id] || "";
      filter.setAttribute("aria-label", "Filter " + column.label);
      filter.addEventListener("input", function () {
        state.filters[id] = filter.value;
        state.page = 0;
        renderGrid(stage, state, mode, say);
      });
      th.appendChild(filter);
      header.appendChild(th);
    });
    thead.appendChild(header);
    table.appendChild(thead);

    var tbody = node("tbody");
    current.forEach(function (row) {
      var tr = node("tr", state.selected.has(row.id) ? "is-selected" : "");
      var checkCell = node("td");
      var check = node("input", "dgd-check");
      check.type = "checkbox";
      check.checked = state.selected.has(row.id);
      check.disabled = row.id === "r4";
      check.setAttribute("aria-label", "Select " + row.name);
      check.addEventListener("change", function () {
        if (check.checked) state.selected.add(row.id);
        else state.selected.delete(row.id);
        renderGrid(stage, state, mode, say);
      });
      checkCell.appendChild(check);
      tr.appendChild(checkCell);
      state.order.forEach(function (id) {
        if (state.hidden.has(id)) return;
        var column = columns.filter(function (item) { return item.id === id; })[0];
        var td = node("td");
        if (state.editing && state.editing.id === row.id && state.editing.column === id) {
          var input = node("input", "dgd-input dgd-key-editor");
          input.value = state.editing.text;
          input.setAttribute("aria-label", "Edit " + column.label);
          input.addEventListener("input", function () { state.editing.text = input.value; });
          input.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
              var parsed = parseEdit(row[id], state.editing.text);
              if (parsed == null) {
                input.setAttribute("aria-invalid", "true");
                say("Enter a valid " + column.label + " value");
                return;
              }
              row[id] = parsed;
              state.editing = null;
              renderGrid(stage, state, mode, say);
              say(column.label + " updated");
            }
            if (event.key === "Escape") {
              state.editing = null;
              renderGrid(stage, state, mode, say);
            }
          });
          td.appendChild(input);
        } else {
          td.textContent = String(row[id]);
          if (column.editable) {
            td.tabIndex = 0;
            td.className = "dgd-editable";
            td.setAttribute("title", "Press Enter to edit");
            td.addEventListener("keydown", function (event) {
              if (event.key === "Enter") {
                state.editing = { id: row.id, column: id, text: String(row[id]) };
                renderGrid(stage, state, mode, say);
                var editor = stage.querySelector(".dgd-key-editor");
                if (editor) editor.focus();
              }
            });
            td.addEventListener("dblclick", function () {
              state.editing = { id: row.id, column: id, text: String(row[id]) };
              renderGrid(stage, state, mode, say);
            });
          }
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    stage.appendChild(wrap);

    var footer = node("div", "dgd-pager");
    footer.appendChild(node("span", "dgd-count", "Page " + (state.page + 1) + " / " + pages));
    var size = node("select", "dgd-select");
    [2, 3, 5].forEach(function (value) {
      var option = node("option", "", value + " / page");
      option.value = String(value);
      option.selected = value === state.pageSize;
      size.appendChild(option);
    });
    size.addEventListener("change", function () {
      state.pageSize = Number(size.value);
      state.page = 0;
      renderGrid(stage, state, mode, say);
    });
    footer.appendChild(size);
    footer.appendChild(button("Previous", "dgd-button", function () {
      state.page -= 1;
      renderGrid(stage, state, mode, say);
    }));
    footer.lastChild.disabled = state.page === 0;
    footer.appendChild(button("Next", "dgd-button", function () {
      state.page += 1;
      renderGrid(stage, state, mode, say);
    }));
    footer.lastChild.disabled = state.page + 1 >= pages;
    stage.appendChild(footer);
  }

  function bindExample(root, id) {
    var stage = root.querySelector('[data-dgd-stage="' + id + '"]');
    if (!stage) return function () {};
    var state = makeState();
    var section = stage.closest(".dgd-section") || root;
    var live = section.querySelector(".dgd-live");
    function say(message) { if (live) live.textContent = message; }
    renderGrid(stage, state, id, say);
    return function () {};
  }

  function bindShellControls(root, cleanups) {
    root.querySelectorAll("[data-dgd-toolbar]").forEach(function (toolbar) {
      var id = toolbar.getAttribute("data-dgd-toolbar");
      var frame = root.querySelector('[data-dgd-frame="' + id + '"]');
      if (!frame) return;
      toolbar.querySelectorAll("[data-dgd-mode]").forEach(function (control) {
        var handler = function () {
          toolbar.querySelectorAll("[data-dgd-mode]").forEach(function (item) {
            item.classList.toggle("on", item === control);
          });
          var code = control.getAttribute("data-dgd-mode") === "code";
          var stage = frame.querySelector("[data-dgd-stage]");
          var codePanel = frame.querySelector("[data-dgd-code]");
          stage.hidden = code;
          codePanel.hidden = !code;
        };
        control.addEventListener("click", handler);
        cleanups.push(function () { control.removeEventListener("click", handler); });
      });
      toolbar.querySelectorAll("[data-dgd-vp]").forEach(function (control) {
        var handler = function () {
          toolbar.querySelectorAll("[data-dgd-vp]").forEach(function (item) {
            item.classList.toggle("on", item === control);
          });
          frame.setAttribute("data-vp", control.getAttribute("data-dgd-vp"));
        };
        control.addEventListener("click", handler);
        cleanups.push(function () { control.removeEventListener("click", handler); });
      });
      var copy = toolbar.querySelector("[data-dgd-ai]");
      if (copy) {
        var copyHandler = function () {
          var payload = aiPrompt(id);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(payload);
          }
          var label = copy.querySelector("span");
          if (label) label.textContent = "Copied";
        };
        copy.addEventListener("click", copyHandler);
        cleanups.push(function () { copy.removeEventListener("click", copyHandler); });
      }
    });
  }

  function bind(root, exampleId) {
    var cleanups = [];
    bindShellControls(root, cleanups);
    if (exampleId) {
      cleanups.push(bindExample(root, exampleId));
    } else {
      cleanups.push(bindExample(root, "full-example"));
      examples.forEach(function (example) { cleanups.push(bindExample(root, example.id)); });
    }
    return function () { cleanups.forEach(function (cleanup) { cleanup(); }); };
  }

  window.DATA_GRID_DEMOS = {
    html: html,
    bind: bind,
    examples: examples,
    exampleHtml: exampleHtml,
    aiPrompt: aiPrompt,
    copyAiButton: copyAiButton,
    referenceCells: referenceCells,
    behavior: {
      rows: rows,
      csvValue: csvValue,
      quickFilterRows: quickFilterRows,
      filterRows: filterRows,
      sortRows: sortRows,
      parseEdit: parseEdit
    }
  };
}());
