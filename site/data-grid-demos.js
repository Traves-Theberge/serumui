(function () {
  "use strict";

  var rows = [
    { id: "r1", name: "Aster", status: "Ready", count: 18, score: 92, active: true, team: "Field", updated: "2026-12-29" },
    { id: "r2", name: "Cedar", status: "Review", count: 7, score: 74, active: false, team: "Field", updated: "2026-12-18" },
    { id: "r3", name: "Morrow", status: "Ready", count: 24, score: 88, active: true, team: "Studio", updated: "2026-12-27" },
    { id: "r4", name: "Vela", status: "Blocked", count: 3, score: 61, active: true, team: "Studio", updated: "2026-11-30" },
    { id: "r5", name: "Oriel", status: "Review", count: 12, score: 83, active: false, team: "Field", updated: "2026-12-21" }
  ];

  function matchesFilter(row, condition) {
    var value = row[condition.column];
    var expected = condition.value;
    if (condition.operator === "is-empty") return value === null || value === undefined || String(value) === "";
    if (condition.operator === "is-true" || condition.operator === "is-false") {
      return Boolean(value) === (condition.operator === "is-true");
    }
    if (condition.operator === "gt" || condition.operator === "gte" || condition.operator === "lt" || condition.operator === "lte") {
      var numeric = Number(value);
      var target = Number(expected);
      if (!Number.isFinite(numeric) || !Number.isFinite(target)) return false;
      if (condition.operator === "gt") return numeric > target;
      if (condition.operator === "gte") return numeric >= target;
      if (condition.operator === "lt") return numeric < target;
      return numeric <= target;
    }
    if (condition.operator === "before" || condition.operator === "after") {
      var actualDate = Date.parse(String(value));
      var expectedDate = Date.parse(String(expected));
      if (!Number.isFinite(actualDate) || !Number.isFinite(expectedDate)) return false;
      return condition.operator === "before" ? actualDate < expectedDate : actualDate > expectedDate;
    }
    if (condition.operator === "between" || condition.operator === "not-between") {
      var actualRange = Number(value);
      var low = Number(expected);
      var high = Number(condition.value2);
      if (!Number.isFinite(actualRange) || !Number.isFinite(low) || !Number.isFinite(high)) return false;
      var inside = actualRange >= low && actualRange <= high;
      return condition.operator === "between" ? inside : !inside;
    }
    var actual = String(value).toLowerCase();
    var wanted = String(expected).toLowerCase();
    if (condition.operator === "equals") return actual === wanted;
    if (condition.operator === "not-equals") return actual !== wanted;
    if (condition.operator === "starts") return actual.indexOf(wanted) === 0;
    if (condition.operator === "ends") return actual.slice(-wanted.length) === wanted;
    return actual.indexOf(wanted) >= 0;
  }

  function filterInputKind(type, operator) {
    if (operator === "is-empty" || operator === "is-true" || operator === "is-false") return "none";
    if (operator === "between" || operator === "not-between") return "range";
    if (type === "set") return "select";
    if (type === "boolean") return "select";
    if (type === "date") return "date";
    if (type === "number") return "number";
    return "text";
  }

  function filterOperators(type) {
    if (type === "number") return [["equals", "Equals"], ["not-equals", "Not equals"], ["gt", "Greater than"], ["gte", "At least"], ["lt", "Less than"], ["lte", "At most"], ["between", "Between"], ["not-between", "Not between"], ["is-empty", "Is empty"]];
    if (type === "date") return [["equals", "Equals"], ["before", "Before"], ["after", "After"], ["is-empty", "Is empty"]];
    if (type === "boolean") return [["is-true", "Is true"], ["is-false", "Is false"], ["is-empty", "Is empty"]];
    if (type === "set") return [["equals", "Is"], ["not-equals", "Is not"], ["contains", "Contains value"], ["is-empty", "Is empty"]];
    return [["contains", "Contains"], ["not-equals", "Does not equal"], ["equals", "Equals"], ["starts", "Starts with"], ["ends", "Ends with"], ["is-empty", "Is empty"]];
  }

  function quickFilterRows(data, query) {
    var tokens = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return data.slice();
    return data.filter(function (row) {
      var haystack = Object.keys(row).map(function (key) { return String(row[key]); }).join(" ").toLowerCase();
      return tokens.every(function (token) { return haystack.indexOf(token) >= 0; });
    });
  }

  function normalizeFilterDraft(draft) {
    return {
      logic: draft.logic === "or" ? "or" : "and",
      conditions: (draft.conditions || []).slice(0, 2).map(function (condition) {
        return {
          column: condition.column,
          operator: condition.operator,
          value: condition.value == null ? "" : condition.value,
          value2: condition.value2 == null ? "" : condition.value2
        };
      })
    };
  }

  function filterRows(data, conditions, logic) {
    if (!conditions.length) return data.slice();
    return data.filter(function (row) {
      var checks = conditions.map(function (condition) { return matchesFilter(row, condition); });
      return logic === "or" ? checks.some(Boolean) : checks.every(Boolean);
    });
  }

  function sortRows(data, specs) {
    return data.map(function (row, index) { return { row: row, index: index }; }).sort(function (a, b) {
      for (var index = 0; index < specs.length; index += 1) {
        var spec = specs[index];
        var left = a.row[spec.column];
        var right = b.row[spec.column];
        var compared = typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
        if (compared) return spec.direction === "asc" ? compared : -compared;
      }
      return a.index - b.index;
    }).map(function (entry) { return entry.row; });
  }

  function pinRowsFirst(data, pinnedRows) {
    return data.map(function (row, index) { return { row: row, index: index }; }).sort(function (a, b) {
      var pinDifference = Number(pinnedRows.has(b.row.id)) - Number(pinnedRows.has(a.row.id));
      return pinDifference || a.index - b.index;
    }).map(function (entry) { return entry.row; });
  }

  function cloneGridValue(value) {
    if (Object.prototype.toString.call(value) === "[object Set]") return { __dgdSet: Array.from(value) };
    if (Array.isArray(value)) return value.map(cloneGridValue);
    if (value && typeof value === "object") {
      return Object.keys(value).reduce(function (copy, key) {
        copy[key] = cloneGridValue(value[key]);
        return copy;
      }, {});
    }
    return value;
  }

  function restoreGridValue(value) {
    if (value && Object.prototype.hasOwnProperty.call(value, "__dgdSet")) return new Set(value.__dgdSet);
    if (Array.isArray(value)) return value.map(restoreGridValue);
    if (value && typeof value === "object") {
      return Object.keys(value).reduce(function (copy, key) {
        copy[key] = restoreGridValue(value[key]);
        return copy;
      }, {});
    }
    return value;
  }

  function gridSnapshot(snapshot) {
    return JSON.stringify(cloneGridValue(snapshot));
  }

  function restoreGridSnapshot(serialized) {
    return restoreGridValue(JSON.parse(serialized));
  }

  function applyRowTransaction(source, transaction) {
    var data = source.map(function (row) { return Object.assign({}, row); });
    if (transaction.type === "add") return data.concat(Object.assign({}, transaction.row));
    if (transaction.type === "update") {
      return data.map(function (row) {
        return row.id === transaction.id ? Object.assign({}, row, transaction.changes) : row;
      });
    }
    if (transaction.type === "remove") return data.filter(function (row) { return row.id !== transaction.id; });
    return data;
  }

  function createGridHistory(initial, limit) {
    var past = [];
    var current = gridSnapshot(initial);
    var future = [];
    var max = limit || 50;
    return {
      commit: function (snapshot) {
        var serialized = gridSnapshot(snapshot);
        if (serialized === current) return false;
        past.push(current);
        if (past.length > max) past.shift();
        current = serialized;
        future.length = 0;
        return true;
      },
      undo: function () {
        if (!past.length) return null;
        future.push(current);
        current = past.pop();
        return restoreGridSnapshot(current);
      },
      redo: function () {
        if (!future.length) return null;
        past.push(current);
        current = future.pop();
        return restoreGridSnapshot(current);
      },
      canUndo: function () { return past.length > 0; },
      canRedo: function () { return future.length > 0; },
      size: function () { return { undo: past.length, redo: future.length }; }
    };
  }

  var demos = [
    {
      id: "typed",
      title: "Typed values & formatters",
      summary: "Text, integer, number, boolean, date and empty cells retain their types.",
      source: 'DataGridColumn {\n    id: "total", label: "Total", format: .Currency\n}\nDataGridRow { id: "r1", cells: [\n    .Text { value: "Aster" },\n    .Integer { value: 18i64 },\n    .Number { value: 92.4 },\n    .Boolean { value: true },\n    .Date { value: "2026-12-29" },\n    .Empty,\n] }'
    },
    {
      id: "states",
      title: "Loading, error, empty & ready",
      summary: "Switch through the four controlled data-fetch states.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .SetStatus { status: .Loading }, rows, columns)\n// Ready, .Error { message }, and .Empty { message }\n// are rendered by the same controlled grid.'
    },
    {
      id: "search",
      title: "Global search",
      summary: "Filter every value with one caller-owned query.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Query { text: query.clone() }, rows, columns)'
    },
    {
      id: "filters",
      title: "Per-column filtering",
      summary: "Choose contains, equals, starts-with or ends-with semantics per column.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .SetFilter {\n        column: 1u64, op: .StartsWith, text: "Re"\n    }, rows, columns)'
    },
    {
      id: "sort",
      title: "Stable multi-sort",
      summary: "Apply a primary order, then a stable secondary order.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Sort { column: 1u64 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .SortMulti { column: 2u64 }, rows, columns)'
    },
    {
      id: "paging",
      title: "Pagination & page size",
      summary: "Move between pages or change the number of visible records.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .PageSize { size: 2u64 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Page { page: 1u64 }, rows, columns)'
    },
    {
      id: "selection",
      title: "Single, multiple & select-page",
      summary: "Choose one row, toggle several, or select the current page.",
      source: 'state.grid.selection = .Multiple\nstate.grid = data_grid_apply(state.grid,\n    .Select { row_id: id.clone(), additive: true }, rows, columns)\nstate.grid = data_grid_apply(state.grid, .SelectPage, rows, columns)'
    },
    {
      id: "editing",
      title: "Validated cell editing",
      summary: "Only a whole non-negative integer commits.",
      source: 'match action {\n    .CommitEdit => {\n        if data_grid_edit_value(column, previous, state.grid.edit_text) is .None {\n            state.grid.edit_error = "Enter a whole number"\n        }\n    }\n}'
    },
    {
      id: "keyboard",
      title: "Keyboard focus & announcements",
      summary: "Use arrow keys, Space and Enter; changes are announced.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Focus { row_id: "r2", column: 1u64 }, rows, columns)\n// Arrow navigation, Space and Enter emit the matching focus/edit actions.'
    },
    {
      id: "virtual",
      title: "Virtualized large-row counts",
      summary: "Scroll 10,000 rows while rendering only the visible window.",
      source: 'let state = data_grid_state(columns)\nstate.viewport_height = 240.0\nstate.row_height = 36.0\nstate.grid = data_grid_apply(state,\n    .Scroll { delta: 720.0 }, rows, columns)'
    },
    {
      id: "tree",
      title: "Tree expand & collapse",
      summary: "Expand a stable parent row to reveal its children.",
      source: 'DataGridRow { id: "child", parent_id: "parent", cells: values }\nstate.grid = data_grid_apply(state.grid,\n    .Expand { row_id: "parent" }, rows, columns)'
    },
    {
      id: "grouping",
      title: "Grouping with aggregate summary",
      summary: "Group records under a summary with count and numeric totals.",
      source: 'DataGridColumn {\n    id: "count", label: "Count", aggregate: .Sum\n}\nDataGridColumn {\n    id: "score", label: "Score", aggregate: .Average\n}\n// The grid renders aggregate summary values from typed columns.'
    },
    {
      id: "pinning",
      title: "Left & right pinning",
      summary: "Pin identity at the left and actions at the right.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Pin { column: 0u64, pin: .Left }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Pin { column: 2u64, pin: .Right }, rows, columns)'
    },
    {
      id: "layout",
      title: "Resize & reorder",
      summary: "Drag a divider or move columns with the explicit controls.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .Resize { column: 1u64, width: 180.0 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Move { column: 1u64, before: 0u64 }, rows, columns)'
    },
    {
      id: "export",
      title: "Safe CSV export",
      summary: "Generate quoted CSV from the current visible values.",
      source: "let csv = data_grid_csv(rows, columns, state.grid)\n// The host writes or shares csv after receiving .Export."
    },
    {
      id: "context",
      title: "Row context menu",
      summary: "Right-click a row to open select, edit and pin actions.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .OpenMenu { row_id: row.id, column: 0u64 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Menu { item: .Select, row_id: row.id, column: 0u64 }, rows, columns)'
    },
    {
      id: "column-menu",
      title: "Column menu",
      summary: "Pin, resize or move a column from its header menu.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .OpenColumnMenu { column: 1u64 }, rows, columns)\nstate.grid = data_grid_apply(state.grid,\n    .Menu { item: .PinLeft, row_id: "", column: 1u64 }, rows, columns)'
    },
    {
      id: "toolbar",
      title: "Toolbar actions",
      summary: "Compose refresh, selection and export actions around the grid.",
      source: 'state.grid = data_grid_apply(state.grid,\n    .OpenToolbarMenu, rows, columns)\n// Menu and toolbar controls compose with .SelectPage and .Export.'
    },
    {
      id: "async",
      title: "Async refresh preserves state",
      summary: "Host pattern: refresh records while retaining search, selection and page.",
      host: true,
      source: 'let grid_before = state.grid.clone()\nstate.loading = true\n// On completion, keep grid_before and replace only the source rows.'
    },
    {
      id: "responsive",
      title: "Responsive density & mobile columns",
      summary: "Host pattern: reduce density and hide a secondary column at narrow widths.",
      host: true,
      source: 'let compact = ui.viewport_width() < 680.0\nstate.grid.row_height = if compact { 32.0 } else { 36.0 }\nlet visible_columns = host.pick_columns(columns, compact)'
    },
    {
      id: "renderers",
      title: "Badge, progress & boolean",
      summary: "Map typed DataGridValue cells into purposeful renderers.",
      source: 'DataGridColumn {\n    id: "status", label: "Status", renderer: .Badge\n}\nDataGridColumn {\n    id: "progress", label: "Progress", renderer: .Progress\n}\nDataGridColumn {\n    id: "active", label: "Active", renderer: .Check\n}'
    }
  ];

  var docs = {
    typed: ["DataGridRow.cells uses DataGridValue variants; DataGridValue.text() exposes a stable editable representation.", "Formatting belongs to presentation. Empty remains distinct from an empty string and locale output must not alter the stored value."],
    states: ["DataGridState.status uses DataGridStatus.Ready, Loading, Error or Empty; SetStatus and Retry transition the native model.", "A failed refresh should preserve the previous rows when possible; an empty result is not the same as a loading placeholder."],
    search: ["Dispatch DataGridAction.Query; the reducer resets page and scroll position before matching all visible values.", "Normalize search in the presentation layer if case-insensitive behavior is desired; matching should remain deterministic."],
    filters: ["Dispatch DataGridAction.SetFilter with a column index, DataGridFilterOp and text; DataGridState also retains compatibility filters.", "Contains, equality, prefix, suffix, numeric and date comparisons compose conjunctively. Keep stable source indexes when columns are reordered."],
    sort: ["DataGridAction.Sort cycles through None, Asc and Desc and compares values according to their DataGridValue variant.", "Sorting should not mutate source rows. Reset paging after direction changes."],
    paging: ["Page and PageSize are caller-owned DataGridState fields. The reducer clamps pages after filtering.", "Page size zero is normalized to the default; a refresh can leave the user on an invalid page unless the reducer is reapplied."],
    selection: ["DataGridSelection controls single or multiple selection; Select and SelectPage update DataGridState.selected.", "Do not interpret selected row indexes as stable identity. Use row IDs and clear or reconcile removed IDs after refresh."],
    editing: ["Begin with Edit, collect EditText, validate with data_grid_edit_value, then commit into source rows.", "Invalid integer, number, boolean, date or constrained option text should leave the edit open and attach an explicit EditError."],
    keyboard: ["Focus is represented by focus_row and focus_column; Space selects and Enter begins an edit on the focused cell.", "Restore focus after rerender, scrolling or a committed edit so announcements do not become detached from the active row."],
    virtual: ["scroll_y, viewport_height and row_height define the visible page window without changing stable source row IDs.", "The virtual window must keep a safe height for large datasets and include the focused row at its boundary."],
    tree: ["parent_id expresses hierarchy while Expand adds or removes a stable parent ID from DataGridState.expanded.", "A search match on a descendant keeps its ancestors visible; expansion should remain independent from selection."],
    grouping: ["DataGridColumn.aggregate selects Count, Sum, Average, Minimum or Maximum for a typed column summary.", "Aggregation should use the currently visible result set only when the control says it does; empty or mixed-type values need an explicit policy."],
    pinning: ["DataGridPin.Left and .Right update DataGridState.pins without changing logical column indexes.", "Pinned columns must avoid overlap and preserve a meaningful tab order at narrow widths."],
    layout: ["Resize and Move update DataGridState.widths and order; min_width protects the usable hit target.", "Column order uses source indexes, not display positions. Pointer capture is a platform delivery detail around the native state action."],
    export: ["data_grid_csv serializes typed cell text, quotes fields and neutralizes spreadsheet formula prefixes.", "CSV is a host delivery concern: offer the generated text through a download or clipboard without exporting markup."],
    context: ["OpenMenu records row and column context; Menu applies a DataGridMenuItem and closes the menu.", "Context actions must also work from keyboard invocation and must never depend on pointer-only positioning."],
    "column-menu": ["OpenColumnMenu records the source column and exposes Pin, Move or Resize actions in the native menu model.", "A menu item should be omitted or disabled when the column capability does not allow that action."],
    toolbar: ["OpenToolbarMenu composes native menu state with actions such as SelectPage and Export; refresh remains a host lifecycle action.", "The toolbar should report disabled states and live result counts without stealing focus from the active cell."],
    async: ["Keep a snapshot of DataGridState while host-owned loading replaces source records, then reconcile stable row IDs.", "Concurrent requests may finish out of order. The host must discard stale responses and explicitly choose whether a missing selection is retained."],
    responsive: ["DataGridState owns density; the host chooses which responsive columns are present based on available layout space.", "Breakpoint and locale decisions remain host-owned because they depend on platform viewport units and typography."],
    renderers: ["DataGridColumn.renderer selects Text, Badge, Progress or Check while DataGridValue supplies typed values and export text.", "Renderers require text equivalents, contrast-safe state meaning and a useful announcement for assistive technology."]
  };

  var reference = {
    typed: [["DataGridValue", "Text / Integer / Number / Boolean / Date / Empty", "Stored typed cell variants."], ["DataGridFormat", "Auto / Plain / Currency / Percent / Boolean", "Presentation-only format; stored value is unchanged."], ["DataGridValue.text(cell)", "DataGridValue -> str", "Stable unformatted export and edit text."]],
    states: [["DataGridStatus", "Ready / Loading / Error { message } / Empty { message }", "Caller-controlled lifecycle state."], ["SetStatus / Retry", "DataGridAction variants", "Replace the status or enter Loading for retry."], ["status", "DataGridStatus = .Ready", "Rendered lifecycle value in DataGridState."]],
    search: [["query", "str = \"\"", "Global search text."], ["Query { text }", "DataGridAction", "Replace the query and reset page/scroll."], ["data_grid_visible_rows(rows, columns, state)", "Vec<DataGridRow>", "Resolve filtered, sorted tree rows."]],
    filters: [["filter_specs", "Vec<DataGridFilterSpec> = []", "Operator-aware per-column filters."], ["DataGridFilterOp", "Contains / Equals / StartsWith / EndsWith / GreaterThan / LessThan / Before / After / IsTrue / IsFalse", "Typed comparison operators."], ["SetFilter / Filter / ClearFilters", "DataGridAction variants", "Update or clear column filters."]],
    sort: [["sorts", "Vec<DataGridSortSpec> = []", "Ordered stable sort chain."], ["DataGridSortSpec", "{ column: u64, direction: DataGridSort }", "direction defaults to .Asc."], ["Sort / SortMulti", "DataGridAction variants", "Cycle primary sort or append a secondary level."]],
    paging: [["page / page_size", "u64 / u64 = 0 / 25", "Current zero-based page and rows per page."], ["Page / PageSize", "DataGridAction variants", "Move or resize the page; reducer normalizes zero size to 25."], ["data_grid_page_rows(rows, columns, state)", "Vec<DataGridRow>", "Return the current page."]],
    selection: [["selection", "DataGridSelection = .Multiple", "None, Single or Multiple."], ["selected / selection_anchor", "Vec<str> / str = [] / \"\"", "Stable row IDs and range anchor."], ["Select / SelectRange / SelectPage", "DataGridAction variants", "Mutate stable-ID selection."]],
    editing: [["edit_row / edit_column / edit_text / edit_error", "str / u64 / str / str", "Caller-owned edit lifecycle."], ["DataGridEditor", "Auto / Text / Number / Boolean / Date / Select", "Editor kind; Select uses column options."], ["Edit / EditText / EditError / CommitEditNext / CommitEditPrevious", "DataGridAction variants", "Enter, validate, commit and advance."], ["data_grid_edit_value(column, previous, text)", "Option<DataGridValue>", "Typed and option validation."]],
    keyboard: [["focus_row / focus_column", "str / u64 = \"\" / 0", "Roving focus identity and source column."], ["Focus / Edit / Select / SelectRange / Page", "DataGridAction variants", "Keyboard outcomes consumed by the host reducer."]],
    virtual: [["scroll_y / viewport_height / row_height", "f32 = 0 / 320 / 36", "Virtual viewport inputs."], ["Scroll { delta }", "DataGridAction", "Apply vertical movement in logical pixels."], ["data_grid_page_rows", "Vec<DataGridRow>", "Resolve a stable page after viewport state changes."]],
    tree: [["parent_id / expanded", "str / Vec<str> = \"\" / []", "Child parent ID and expanded branch IDs."], ["Expand { row_id }", "DataGridAction", "Toggle a stable parent branch."], ["data_grid_visible_rows", "Vec<DataGridRow>", "Keeps matching ancestors visible."]],
    grouping: [["aggregate", "DataGridAggregation = .None", "None, Count, Sum, Average, Minimum or Maximum."], ["data_grid_display_value", "Display text helper", "Resolve typed or aggregate column display."], ["data_grid_filtered_display_value", "Display text helper", "Aggregate from the current filtered row set."]],
    pinning: [["pin / pins", "DataGridPin / Vec<DataGridPin>", "Column default and caller-owned pin vector."], ["Pin { column, pin }", "DataGridAction", "Set None, Left or Right."], ["order", "Vec<u64>", "Stable source-column order independent of pin side."]],
    layout: [["width / min_width / widths", "f32 / f32 / Vec<f32>", "148 / 72 / caller-owned column widths."], ["order", "Vec<u64>", "Stable source-column order."], ["Resize / Move", "DataGridAction variants", "Clamp width and insert a source column."]],
    export: [["data_grid_csv(rows, columns, state)", "str", "Serialize visible display values with CSV quoting and formula neutralization."], ["Export", "DataGridAction", "Host signal to deliver generated CSV."], ["data_grid_filtered_display_value", "Display text helper", "Use filtered display text in export."]],
    context: [["menu_row / menu_column / menu_open", "str / u64 / bool = \"\" / 0 / false", "Row menu target and visibility."], ["OpenMenu / Menu / CloseMenu", "DataGridAction variants", "Open, dispatch and close row menus."], ["DataGridMenuItem", "Edit / Select / PinLeft / PinRight / Unpin / MoveLeft / MoveRight / Export", "Menu action payload."]],
    "column-menu": [["column_menu / menu_column", "bool / u64 = false / 0", "Column menu visibility and source column."], ["OpenColumnMenu / Menu / CloseMenu", "DataGridAction variants", "Open, dispatch and close the column menu."], ["DataGridMenuItem", "Pin / Move / Export variants", "Shared native menu action set."]],
    toolbar: [["toolbar_menu / menu_open", "bool / bool = false / false", "Toolbar menu state."], ["OpenToolbarMenu / CloseMenu", "DataGridAction variants", "Control toolbar menu visibility."], ["SelectPage / Export / SetStatus", "DataGridAction variants", "Toolbar actions compose with caller-owned state."]],
    async: [["status / rows", "DataGridStatus / Vec<DataGridRow>", "Lifecycle and host-replaced source records."], ["SetStatus / Retry", "DataGridAction variants", "Represent loading, failure, empty and retry."], ["selected / page / query", "Caller-owned fields", "Snapshot and reconcile across row replacement."]],
    responsive: [["viewport_height / row_height", "f32 / f32 = 320 / 36", "Host layout inputs and density."], ["order / pins / widths", "Caller-owned vectors", "Preserve source column identity at responsive breakpoints."], ["columns", "[DataGridColumn]", "Host chooses the responsive visible subset."]],
    renderers: [["renderer", "DataGridRenderer = .Text", "Text, Badge, Progress or Check."], ["format", "DataGridFormat = .Auto", "Auto, Plain, Currency, Percent or Boolean."], ["data_grid_formatted_value(cell, format)", "str", "Resolve the renderer-independent text value."]]
  };

  var fullSignature = "pub fn data_grid<Msg>(mut v: ui.View<Msg>, key: str, columns: [DataGridColumn], rows: Vec<DataGridRow>, state: DataGridState, p: serumui.Palette, on_action: |DataGridAction| -> Msg)";
  var api = {
    typed: ["DataGridColumn { format: DataGridFormat, renderer: DataGridRenderer }", [["format", "DataGridFormat", "Value formatting."], ["renderer", "DataGridRenderer", "Typed value presentation."], ["cells", "Vec<DataGridValue>", "Typed cells in source-column order."]]],
    states: ["SetStatus { status: DataGridStatus }", [["status", "DataGridStatus", "Ready, Loading, Error or Empty."], ["message", "str", "Error or empty explanation."]]],
    search: ["Query { text: str }", [["text", "str", "Global search query."]]],
    filters: ["SetFilter { column: u64, op: DataGridFilterOp, text: str } / Filter { column: u64, text: str }", [["column", "u64", "Stable source column index."], ["op", "DataGridFilterOp", "Defaults to .Contains when omitted by the host model."], ["text", "str", "Column-local match text."]]],
    sort: ["Sort { column: u64 } / SortMulti { column: u64 }", [["column", "u64", "Column whose direction cycles; SortMulti appends a stable sort level."]]],
    paging: ["Page { page: u64 } / PageSize { size: u64 }", [["page", "u64", "Zero-based page."], ["size", "u64", "Rows per page."]]],
    selection: ["Select { row_id: str, additive: bool } / SelectPage", [["row_id", "str", "Stable row identity."], ["additive", "bool", "Keep existing selected rows."]]],
    editing: ["Edit { row_id: str, column: u64 } / EditText { text: str } / CommitEdit", [["row_id", "str", "Edited row identity."], ["column", "u64", "Edited source column."], ["text", "str", "Uncommitted text."]]],
    keyboard: ["Focus { row_id: str, column: u64 }", [["row_id", "str", "Focused row identity."], ["column", "u64", "Focused source column."]]],
    virtual: ["Scroll { delta: f32 }", [["delta", "f32", "Vertical movement in logical pixels."], ["viewport_height", "f32", "Visible viewport height."], ["row_height", "f32", "Virtual row height."]]],
    tree: ["Expand { row_id: str }", [["row_id", "str", "Parent branch identity."], ["parent_id", "str", "Parent stored on a child row."]]],
    grouping: ["DataGridColumn { aggregate: DataGridAggregation }", [["aggregate", "DataGridAggregation", "Count, Sum, Average, Minimum or Maximum."]]],
    pinning: ["Pin { column: u64, pin: DataGridPin }", [["column", "u64", "Source column index."], ["pin", "DataGridPin", "None, Left or Right."]]],
    layout: ["Resize { column: u64, width: f32 } / Move { column: u64, before: u64 }", [["column", "u64", "Column to change."], ["width", "f32", "Requested pixel width."], ["before", "u64", "Insertion source index."]]],
    export: ["pub fn data_grid_csv(rows: Vec<DataGridRow>, columns: [DataGridColumn], state: DataGridState) -> str", [["rows", "Vec<DataGridRow>", "Records to serialize."], ["columns", "[DataGridColumn]", "Column order and labels."], ["state", "DataGridState", "Visible result state."]]],
    context: ["OpenMenu { row_id: str, column: u64 } / Menu { item: DataGridMenuItem, row_id: str, column: u64 }", [["row_id", "str", "Context row identity."], ["column", "u64", "Context column identity."], ["item", "DataGridMenuItem", "Selected context action."]]],
    "column-menu": ["OpenColumnMenu { column: u64 }", [["column", "u64", "Source column whose menu opens."]]],
    toolbar: ["OpenToolbarMenu / SelectPage / Export", [["toolbar_menu", "bool", "Caller-owned menu visibility."], ["selected", "Vec<str>", "Stable selected row IDs."]]],
    async: ["DataGridAction: SetStatus / Retry (host lifecycle)", [["status", "DataGridStatus", "Native loading lifecycle state."], ["rows", "Vec<DataGridRow>", "Host-replaced records."]]],
    responsive: ["DataGridState { row_height: f32, viewport_height: f32 } (host layout)", [["row_height", "f32", "Host-selected density."], ["viewport_height", "f32", "Available grid height."], ["columns", "[DataGridColumn]", "Responsive column subset."]]],
    renderers: ["DataGridColumn { format: DataGridFormat, renderer: DataGridRenderer }", [["format", "DataGridFormat", "Auto, Plain, Currency, Percent or Boolean."], ["renderer", "DataGridRenderer", "Text, Badge, Progress or Check."]]]
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function apiTable(rows) {
    return '<table class="api"><thead><tr><th>Parameter</th><th>Type</th><th>Purpose</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td>" + escapeHtml(row[0]) + "</td><td>" + escapeHtml(row[1]) + "</td><td>" + escapeHtml(row[2]) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  function referenceTable(rows) {
    return '<table class="api"><thead><tr><th>Config, state, variant or helper</th><th>Type / shape</th><th>Behavior</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td>" + escapeHtml(row[0]) + "</td><td>" + escapeHtml(row[1]) + "</td><td>" + escapeHtml(row[2]) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  function referenceCells(row, section) {
    if (row.length >= 3) return row.slice(0, 3);
    return [row[0], section === "Public helpers" ? "Helper" : "Action", row[1] || ""];
  }

  function copyCode(code, label) {
    return '<div class="code-wrap"><div class="code-head"><span>' + escapeHtml(label) +
      '</span><span class="grow"></span><button class="copy-btn" type="button" data-dgd-copy aria-label="Copy ' +
      escapeHtml(label) + ' code">Copy</button></div><pre><code>' + escapeHtml(code) + "</code></pre></div>";
  }

  function copyAiButton(id, title) {
    return '<button type="button" class="pv-ai-btn dgd-ai-copy" data-dgd-ai="' + escapeHtml(id) +
      '" aria-label="Copy ' + escapeHtml(title) + ' example for AI">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
      '<span data-dgd-ai-label>Copy for AI</span></button>' +
      '<span class="sr-only" data-dgd-ai-status role="status" aria-live="polite"></span>';
  }

  function exampleToolbarHtml(id, title) {
    return '<div class="pv-toolbar dgd-example-toolbar" data-dgd-toolbar="' + escapeHtml(id) + '">' +
      '<div class="pv-seg" role="group" aria-label="' + escapeHtml(title) + ' view">' +
      '<button type="button" class="on" data-dgd-mode="preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>Preview</button>' +
      '<button type="button" data-dgd-mode="code"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>Code</button>' +
      "</div><div class=\"pv-tools-right\">" +
      '<div class="pv-icon-group" data-dgd-preview-controls role="group" aria-label="' + escapeHtml(title) + ' viewport size">' +
      '<button type="button" class="pv-icon-btn on" data-dgd-vp="desktop" title="Desktop (full width)" aria-label="Desktop width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg></button>' +
      '<button type="button" class="pv-icon-btn" data-dgd-vp="tablet" title="Tablet (768px)" aria-label="Tablet width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="12" cy="18" r=".8" fill="currentColor"/></svg></button>' +
      '<button type="button" class="pv-icon-btn" data-dgd-vp="mobile" title="Mobile (390px)" aria-label="Mobile width"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="7" y="2.5" width="10" height="19" rx="2"/><circle cx="12" cy="18.2" r=".8" fill="currentColor"/></svg></button>' +
      '</div><div class="pv-icon-group" data-dgd-preview-controls>' +
      '<button type="button" class="pv-icon-btn" data-dgd-fullscreen title="Fullscreen preview (Esc to exit)" aria-label="Toggle fullscreen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg></button>' +
      "</div>" + copyAiButton(id, title) + "</div></div>";
  }

  function exampleShellHtml(id, title, previewHtml, code) {
    return '<div class="dgd-example-shell" data-dgd-shell="' + escapeHtml(id) + '">' +
      exampleToolbarHtml(id, title) +
      '<div class="dgd-example-view" data-dgd-view="preview">' +
      '<div class="dgd-example-frame" data-vp="desktop">' +
      '<button type="button" class="pv-fs-close" data-dgd-fullscreen-close aria-label="Exit fullscreen">Esc · Exit</button>' +
      '<div class="preview-box"><div class="preview-stage flat">' + previewHtml + "</div></div>" +
      '</div></div><div class="dgd-example-view dgd-example-code" data-dgd-view="code" hidden>' +
      copyCode(code, title + " usage") + "</div></div>";
  }

  function exampleSpec(id) {
    if (id === "full-example") {
      return {
        title: "Full example",
        summary: "A realistic workspace combining query, filtering, sorting, selection, editing, pinned columns, pagination and CSV export.",
        source: fullCompositionCode(),
        docs: [
          "Compose caller-owned DataGridState with the complete native grid surface: typed values, search, filters, stable multi-sort, range selection, validated editing, pins, menus, pagination and display-aware CSV export.",
          "Preserve stable row IDs across refreshes, apply every action exactly once, and keep host-owned file delivery, asynchronous cancellation and responsive column policy outside the reducer."
        ],
        signature: fullSignature,
        params: [
          ["v", "ui.View<Msg>", "Mutable destination view; required."],
          ["key", "str", "Stable component identity; required."],
          ["columns", "[DataGridColumn]", "Column definitions; IDs are stable and widths default to 148.0."],
          ["rows", "Vec<DataGridRow>", "Source records; row IDs are required and unique."],
          ["state", "DataGridState", "Initialize with data_grid_state(columns)."],
          ["p", "serumui.Palette", "Native theme palette."],
          ["on_action", "|DataGridAction| -> Msg", "Map every emitted action into the host update loop."]
        ],
        host: false
      };
    }
    var demo = null;
    demos.some(function (item) {
      if (item.id === id) demo = item;
      return Boolean(demo);
    });
    if (!demo) return null;
    return {
      title: demo.title,
      summary: demo.summary,
      source: demo.source,
      docs: docs[id],
      signature: api[id][0],
      params: api[id][1],
      host: Boolean(demo.host)
    };
  }

  function aiPrompt(id) {
    var spec = exampleSpec(id);
    if (!spec) return "";
    var parameters = spec.params.map(function (row) {
      return "- `" + row[0] + "` (`" + row[1] + "`): " + row[2];
    }).join("\n");
    var surface = spec.host ? "host integration pattern" : "native DataGrid capability";
    return "# SerumUI DataGrid example: " + spec.title + "\n\n" +
      "Purpose: " + spec.summary + "\n" +
      "Apply or modify this " + surface + " in a Blood application that uses `serumui.components`.\n\n" +
      "## Behavior\n" +
      spec.docs[0] + "\n\n" +
      "## Complete usage and state/event wiring\n" +
      "```blood\n" +
      "// Host-owned source data. Keep this state stable; row/cell values remain typed.\n" +
      "let columns = columns_for_this_view()\n" +
      "let rows = rows_for_this_view()\n" +
      "// Initialize state.grid once with data_grid_state(columns), then retain it.\n" +
      "state.grid = data_grid_state(columns)\n\n" +
      spec.source + "\n\n" +
      "// Render through the public component. The host message includes Grid(DataGridAction).\n" +
      "data_grid(mut v, \"data-grid-example\", columns, rows, state.grid, p,\n" +
      "    |action| Msg.Grid(action.clone()))\n\n" +
      "// In update/on: apply exactly the emitted action to caller-owned state.\n" +
      ".Grid(action) => {\n" +
      "    // Before CommitEdit/CommitEditNext/CommitEditPrevious, validate and\n" +
      "    // update source rows in the host if the edit lifecycle requires it.\n" +
      "    state.grid = data_grid_apply(state.grid, action, state.rows, columns)\n" +
      "}\n" +
      "```\n\n" +
      "## Exact relevant signature\n" +
      "```blood\n" + spec.signature + "\n```\n\n" +
      "## Parameters, types and defaults\n" + parameters + "\n" +
      "- Grid state defaults: `page = 0`, `page_size = 25`, `selection = .Multiple`, `status = .Ready`, `viewport_height = 320.0`, `row_height = 36.0`; use `data_grid_state(columns)` to initialize layout vectors.\n" +
      "- Column defaults: `width = 148.0`, `min_width = 72.0`, `sortable/filterable/resizable/movable = true`, `editable = false`, `pin = .None`, `format = .Auto`, `renderer = .Text`, `aggregate = .None`, `editor = .Auto`, `options = []`.\n" +
      "- Row identity: `id` is required and unique, `parent_id` defaults to `\"\"`, `selectable` defaults to `true`, and `cells` are indexed in the column-definition order.\n\n" +
      "## Accessibility and edge cases\n" +
      spec.docs[1] + "\n" +
      "- Maintain a roving focus target, keyboard-operable menus and visible focus; expose lifecycle and result changes through announcements. Arrow keys move focus, Space selects, Enter/F2 edits, Escape cancels, and Tab commits and advances.\n" +
      "- Keep wide data inside a grid-local horizontal scroller. Do not let code or tables force page-level overflow; use stacked controls and preserve pinned-column order at narrow widths.\n" +
      "- Do not mutate source order for sort/filter state. Reconcile stable selected/expanded IDs after asynchronous row replacement and discard stale requests in the host.\n";
  }

  function capabilityHtml(demo, index) {
    var notes = docs[demo.id];
    var signature = api[demo.id];
    return '<article class="dgd-section" data-dgd-demo="' + demo.id + '" data-section="dgd-' + demo.id + '" aria-labelledby="dgd-' + demo.id + '">' +
      '<h2 id="dgd-' + demo.id + '" tabindex="-1"><span class="dgd-heading-number">' + String(index + 2).padStart(2, "0") +
      "</span> " + demo.title + '</h2><p class="lead">' + demo.summary + ' <span class="pill">' +
      (demo.host ? "Host pattern" : "Runtime capability") + "</span></p>" +
      exampleShellHtml(
        demo.id,
        demo.title,
        '<div class="stage-inner"><div class="dgd-stage" data-dgd-stage></div><p class="dgd-live" data-dgd-live aria-live="polite"></p></div>',
        demo.source
      ) +
      '<section class="dgd-reference" aria-label="Reference">' +
      (window.SERUMUI_COMPONENT_REFERENCE
        ? window.SERUMUI_COMPONENT_REFERENCE({ usage: demo.source, signature: signature[0], props: signature[1] })
        : "") +
      "<h2>Behavior and edge cases</h2><p>" + escapeHtml(notes[0]) + "</p><p><strong>Edge case:</strong> " + escapeHtml(notes[1]) + "</p>" +
      "<h2>Related config, state, actions &amp; helpers</h2>" +
      referenceTable(reference[demo.id]) + "</section></article>";
  }

  function fullCompositionCode() {
    return 'let columns = [\n' +
      '    DataGridColumn { id: "name", label: "Record", pin: .Left, editable: true },\n' +
      '    DataGridColumn { id: "status", label: "Status", renderer: .Badge },\n' +
      '    DataGridColumn { id: "count", label: "Count", aggregate: .Sum },\n' +
      '    DataGridColumn { id: "score", label: "Health", renderer: .Progress, format: .Percent },\n' +
      '    DataGridColumn { id: "owner", label: "Owner", pin: .Right },\n' +
      ']\n\n' +
      'data_grid(mut v, "records", columns, state.rows, state.grid, p,\n' +
      '    |action| Msg.Grid(action.clone()))';
  }

  function flagshipHtml() {
    return '<article class="dgd-section dgd-final" data-section="dgd-full-example" aria-labelledby="dgd-full-example"><h2 id="dgd-full-example" tabindex="-1">' +
      '<span class="dgd-heading-number">01</span> Full example</h2>' +
      '<p class="lead">A realistic workspace combining query, filtering, sorting, selection, editing, pinned columns, pagination and CSV export.</p>' +
      exampleShellHtml(
        "full-example",
        "Full example",
        '<article class="dgd-flagship stage-inner" data-dgd-flagship aria-label="Full example: complete interactive DataGrid example">' +
      '<header class="dgd-flagship-head"><div><span class="dgd-kicker">Workspace records</span><h3>Component health</h3>' +
      '<p>Typed records, pinned identity and controlled analysis in one compact surface.</p></div></header>' +
      '<div class="dgd-flagship-tools" data-dgd-flagship-tools></div>' +
      '<div class="dgd-flagship-table" data-dgd-flagship-table></div>' +
      '<footer class="dgd-flagship-footer" data-dgd-flagship-footer></footer>' +
      '<p class="dgd-live" data-dgd-live aria-live="polite"></p></article>',
        fullCompositionCode()
      ) + "</article>";
  }

  function html() {
    return (
      '<section class="dgd-showcase" aria-labelledby="dgd-index-title">' +
      '<div class="dgd-page-head"><span class="eyebrow">Data / controlled interaction</span>' +
      '<h1 id="dgd-index-title">DataGrid patterns</h1><p class="lead">Start with one cohesive record workflow, then inspect focused recipes for every interaction.</p></div>' +
      flagshipHtml() +
      '<div class="dgd-sections">' + demos.map(capabilityHtml).join("") + "</div></section>"
    );
  }

  function exampleHtml(id) {
    var demo = null;
    demos.some(function (item) {
      if (item.id === id) demo = item;
      return Boolean(demo);
    });
    if (!demo) return "";
    var copy = docs[id] || ["The example composes caller-owned DataGridState with one DataGridAction.", "Preserve stable row identity and announce state transitions."];
    return (
      '<section class="dgd-showcase dgd-example-view" aria-labelledby="dgd-example-title">' +
      '<a class="dgd-back" href="#/components/data_grid">← All DataGrid capabilities</a>' +
      '<article class="dgd-example-doc" data-dgd-demo="' + demo.id + '">' +
      '<header class="dgd-example-head"><div><span class="dgd-kicker">Capability example</span><h2 id="dgd-example-title">' +
      demo.title + "</h2><p>" + demo.summary + "</p></div>" +
      '<div class="dgd-example-actions"><span class="dgd-mode">' + (demo.host ? "Host pattern" : "Runtime capability") +
      "</span>" + copyAiButton(demo.id, demo.title) + "</div></header>" +
      '<section class="dgd-doc-preview" aria-labelledby="dgd-preview-title"><div class="dgd-doc-label"><span id="dgd-preview-title">Interactive preview</span><small>Isolated state</small></div>' +
      '<div class="dgd-stage" data-dgd-stage></div><p class="dgd-live" data-dgd-live aria-live="polite"></p></section>' +
      '<div class="dgd-doc-grid"><section><h3>How it maps to the API</h3><p>' + escapeHtml(copy[0]) + "</p></section>" +
      "<section><h3>Edge case</h3><p>" + escapeHtml(copy[1]) + "</p></section></div>" +
      '<details class="dgd-source" open><summary>Blood source pattern</summary><pre><code>' +
      escapeHtml(demo.source) + "</code></pre></details></article></section>"
    );
  }

  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function button(text, className, onClick) {
    var visual = className && className.indexOf("is-primary") >= 0 ? "primary" : "secondary";
    var el = node("button", "btn " + visual + " sm dgd-button" + (className ? " " + className : ""), text);
    el.type = "button";
    if (onClick) registerEvent(el, "click", onClick);
    return el;
  }

  function checkTarget(input) {
    var label = node("label", "dgd-check-hit");
    label.appendChild(input);
    return label;
  }

  function icon(name) {
    var paths = {
      filter: '<path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z"/>',
      more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
      chevron: '<path d="m8 10 4 4 4-4"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      edit: '<path d="M4 20h4l11-11-4-4L4 16v4Zm9-13 4 4"/>',
      left: '<path d="M11 4 3 12l8 8M3 12h18"/>',
      right: '<path d="m13 4 8 8-8 8M3 12h18"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>'
    };
    var wrap = node("span", "dgd-icon");
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      (paths[name] || paths.more) + "</svg>";
    return wrap;
  }

  function iconButton(name, label, className) {
    var control = node("button", "dgd-icon-button" + (className ? " " + className : ""));
    control.type = "button";
    control.setAttribute("aria-label", label);
    control.appendChild(icon(name));
    return control;
  }

  function headerLabel(text, control) {
    var head = node("span", "dgd-header-label", text);
    if (control) head.appendChild(control);
    return head;
  }

  var activeCleanups = null;
  var activePopover = null;

  function registerEvent(target, type, handler) {
    target.addEventListener(type, handler);
    if (activeCleanups) {
      activeCleanups.push(function () { target.removeEventListener(type, handler); });
    }
  }

  function listen(cleanups, target, type, handler) {
    target.addEventListener(type, handler);
    cleanups.push(function () { target.removeEventListener(type, handler); });
  }

  function announce(card, message) {
    var live = card.querySelector("[data-dgd-live]");
    if (live) live.textContent = message;
  }

  function openPopover(anchor, content, cleanups, options) {
    if (activePopover) activePopover(false);
    var popup = node("div", "dgd-popover " + ((options && options.className) || ""));
    popup.setAttribute("role", (options && options.role) || "dialog");
    popup.tabIndex = -1;
    popup.appendChild(content);
    document.body.appendChild(popup);
    if (anchor) {
      anchor.setAttribute("aria-expanded", "true");
      anchor.classList.add("is-open");
    }
    var closed = false;
    var close = function (returnFocus) {
      if (closed) return;
      closed = true;
      document.removeEventListener("pointerdown", onOutside, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("keydown", onKey);
      popup.remove();
      if (anchor) {
        anchor.setAttribute("aria-expanded", "false");
        anchor.classList.remove("is-open");
        if (returnFocus && anchor.isConnected) anchor.focus();
      }
      if (activePopover === close) activePopover = null;
    };
    var place = function () {
      if (closed || !anchor || !anchor.isConnected) {
        close(false);
        return;
      }
      var edge = 8;
      var trigger = anchor.getBoundingClientRect();
      var box = popup.getBoundingClientRect();
      var left = Math.min(
        Math.max(edge, trigger.left),
        Math.max(edge, document.documentElement.clientWidth - box.width - edge)
      );
      var roomBelow = document.documentElement.clientHeight - trigger.bottom - edge;
      var top = roomBelow >= box.height
        ? trigger.bottom + 6
        : Math.max(edge, trigger.top - box.height - 6);
      popup.style.left = left + "px";
      popup.style.top = top + "px";
      popup.style.maxHeight = Math.max(120, document.documentElement.clientHeight - edge * 2) + "px";
      popup.classList.add("is-ready");
    };
    var onOutside = function (event) {
      if (popup.contains(event.target) || (anchor && anchor.contains(event.target))) return;
      close(true);
    };
    var onKey = function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
        return;
      }
      var focusable = Array.prototype.slice.call(popup.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex='0']"));
      if (!focusable.length) return;
      var current = focusable.indexOf(document.activeElement);
      if (event.key === "Tab") {
        var next = event.shiftKey ? (current <= 0 ? focusable.length - 1 : current - 1) : (current + 1) % focusable.length;
        event.preventDefault();
        focusable[next].focus();
      } else if (popup.getAttribute("role") === "menu" && ["ArrowDown", "ArrowUp", "Home", "End"].indexOf(event.key) >= 0) {
        event.preventDefault();
        if (event.key === "Home") focusable[0].focus();
        else if (event.key === "End") focusable[focusable.length - 1].focus();
        else focusable[(current + (event.key === "ArrowDown" ? 1 : -1) + focusable.length) % focusable.length].focus();
      }
    };
    document.addEventListener("pointerdown", onOutside, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("keydown", onKey);
    cleanups.push(function () { close(false); });
    activePopover = close;
    place();
    window.requestAnimationFrame(function () {
      place();
      var initial = popup.querySelector("input, select, button, [tabindex]");
      if (initial) initial.focus();
      else popup.focus();
    });
    return close;
  }

  function table(headers, dataRows, options) {
    var wrap = node("div", "dgd-table-wrap");
    var grid = node("table", "dgd-table");
    var head = node("thead");
    var headRow = node("tr");
    headers.forEach(function (header) {
      var th = node("th", header instanceof Node ? "" : header.className);
      if (header instanceof Node) th.appendChild(header);
      else th.textContent = header.text || header;
      if (header.width) th.style.width = header.width + "px";
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    grid.appendChild(head);
    var body = node("tbody");
    dataRows.forEach(function (values, index) {
      var tr = node("tr", options && options.rowClass ? options.rowClass(values, index) : "");
      if (options && options.onRow) options.onRow(tr, values, index);
      values.forEach(function (value, valueIndex) {
        var td = node("td");
        if (value instanceof Node) td.appendChild(value);
        else td.textContent = value === null || value === undefined ? "—" : String(value);
        if (options && options.onCell) options.onCell(td, values, index, valueIndex);
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    grid.appendChild(body);
    wrap.appendChild(grid);
    return wrap;
  }

  function controls(stage, items) {
    var bar = node("div", "dgd-controls");
    items.forEach(function (item) { bar.appendChild(item); });
    stage.appendChild(bar);
    return bar;
  }

  function field(label, value) {
    var wrap = node("label", "dgd-field", label + " ");
    var input = node("input", "dgd-input");
    input.value = value || "";
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  function selectField(labelText, values, selected) {
    var wrap = node("label", "dgd-field dgd-popover-field");
    wrap.appendChild(node("span", "", labelText));
    var control = node("select", "dgd-select");
    values.forEach(function (value) {
      var option = node("option", "", value[1] || value[0] || value);
      option.value = value[0] || value;
      if (String(option.value) === String(selected)) option.selected = true;
      control.appendChild(option);
    });
    wrap.appendChild(control);
    return { wrap: wrap, control: control };
  }

  function setFilterTriggerState(trigger, active, label) {
    trigger.classList.toggle("is-active", active);
    trigger.setAttribute("aria-pressed", active ? "true" : "false");
    trigger.setAttribute("aria-label", (active ? "Edit active filter for " : "Filter ") + label);
    trigger.title = active ? label + " filter is active" : "Filter " + label;
  }

  function openFilterPopover(anchor, applied, options, onApply, cleanups) {
    var content = node("div", "dgd-filter-popover");
    content.setAttribute("aria-label", options.title + " filter");
    content.appendChild(node("div", "dgd-popover-title", options.title + " filter"));
    var operator = selectField("Operator", options.operators, applied.operator);
    var value = selectField(options.valueLabel || "Value", options.values, applied.value);
    var reset = button("Reset", "", function () {
      operator.control.value = applied.operator;
      value.control.value = applied.value;
    });
    var clear = button("Clear", "", function () {
      operator.control.value = options.operators[0][0];
      value.control.value = options.clearValue;
    });
    var apply = button("Apply", "is-primary");
    var actions = node("div", "dgd-popover-actions");
    actions.append(reset, clear, apply);
    content.append(operator.wrap, value.wrap, actions);
    var close;
    apply.addEventListener("click", function () {
      var next = { operator: operator.control.value, value: value.control.value };
      onApply(next);
      close(true);
    });
    close = openPopover(anchor, content, cleanups, { className: "dgd-filter-layer" });
  }

  function openTypedFilterPopover(anchor, applied, onApply, cleanups, say) {
    var definitions = [
      ["name", "Name", "text", []],
      ["status", "Status", "set", ["Ready", "Review", "Blocked"]],
      ["count", "Count", "number", []],
      ["active", "Active", "boolean", []],
      ["updated", "Updated", "date", []]
    ];
    var draft = normalizeFilterDraft(applied);
    var content = node("div", "dgd-filter-popover");
    var logic = selectField("Combine", [["and", "AND"], ["or", "OR"]], draft.logic);
    var list = node("div", "dgd-filter-conditions");
    function draw() {
      list.replaceChildren();
      draft.conditions.forEach(function (condition, index) {
        var definition = definitions.find(function (item) { return item[0] === condition.column; }) || definitions[0];
        var line = node("fieldset", "dgd-filter-condition");
        line.appendChild(node("legend", "", "Condition " + (index + 1)));
        var column = selectField("Column", definitions.map(function (item) { return [item[0], item[1]]; }), condition.column);
        var operator = selectField("Operator", filterOperators(definition[2]), condition.operator);
        var inputs = node("div", "dgd-filter-inputs");
        var kind = filterInputKind(definition[2], condition.operator);
        if (kind === "none") inputs.appendChild(node("span", "dgd-hint", "No value required"));
        else if (kind === "select") {
          var select = node("select", "dgd-select");
          var choices = definition[2] === "boolean" ? ["true", "false"] : definition[3];
          choices.forEach(function (choice) {
            var option = node("option", "", String(choice));
            option.value = String(choice);
            option.selected = String(condition.value) === String(choice);
            select.appendChild(option);
          });
          inputs.appendChild(select);
          listen(cleanups, select, "change", function () { condition.value = select.value; });
        } else {
          var value = node("input", "dgd-input");
          value.type = kind === "range" ? "number" : kind;
          value.value = condition.value;
          value.setAttribute("aria-label", "Value for condition " + (index + 1));
          inputs.appendChild(value);
          listen(cleanups, value, "input", function () { condition.value = value.value; });
          if (kind === "range") {
            var upper = node("input", "dgd-input");
            upper.type = "number";
            upper.value = condition.value2 || "";
            upper.setAttribute("aria-label", "Upper value for condition " + (index + 1));
            inputs.appendChild(upper);
            listen(cleanups, upper, "input", function () { condition.value2 = upper.value; });
          }
        }
        listen(cleanups, column.control, "change", function () {
          condition.column = column.control.value;
          var nextDefinition = definitions.find(function (item) { return item[0] === condition.column; });
          condition.operator = filterOperators(nextDefinition[2])[0][0];
          condition.value = "";
          condition.value2 = "";
          draw();
        });
        listen(cleanups, operator.control, "change", function () {
          condition.operator = operator.control.value;
          condition.value = condition.value || "";
          condition.value2 = condition.value2 || "";
          draw();
        });
        line.append(column.wrap, operator.wrap, inputs);
        list.appendChild(line);
      });
    }
    draw();
    var add = button("Add condition", "", function () {
      if (draft.conditions.length < 2) {
        draft.conditions.push({ column: "count", operator: "gt", value: "0", value2: "" });
        draw();
      }
      add.disabled = draft.conditions.length >= 2;
    });
    add.disabled = draft.conditions.length >= 2;
    var reset = button("Reset", "", function () {
      draft = normalizeFilterDraft(applied);
      logic.control.value = draft.logic;
      draw();
      add.disabled = draft.conditions.length >= 2;
      say("Filter draft reset to applied state.");
    });
    var clear = button("Clear", "", function () {
      draft = { logic: "and", conditions: [] };
      logic.control.value = "and";
      draw();
      add.disabled = false;
      say("Filter draft cleared; Apply commits the clear.");
    });
    var cancel = button("Cancel", "", function () { close(true); say("Filter changes cancelled."); });
    var apply = button("Apply", "is-primary");
    var actions = node("div", "dgd-popover-actions");
    actions.append(reset, clear, cancel, apply, add);
    content.append(node("div", "dgd-popover-title", "Typed compound filters"), logic.wrap, list, actions);
    var close;
    apply.addEventListener("click", function () {
      draft.logic = logic.control.value;
      onApply(normalizeFilterDraft(draft));
      close(true);
    });
    listen(activeCleanups || [], content, "keydown", function (event) {
      if (event.key === "Enter" && event.target.tagName !== "BUTTON") {
        event.preventDefault();
        apply.click();
      }
    });
    close = openPopover(anchor, content, cleanups, { className: "dgd-filter-layer dgd-wide-layer" });
  }

  function renderBasic(stage, data) {
    stage.replaceChildren(table(["Name", "Status", "Count"], data.map(function (row) {
      return [row.name, row.status, row.count];
    })));
  }

  function bindTyped(card, stage, say, cleanups) {
    var formats = [
      ["Text", "Aster", "string"],
      ["Integer", new Intl.NumberFormat().format(18420), "integer"],
      ["Number", new Intl.NumberFormat(undefined, { minimumFractionDigits: 2 }).format(92.4), "number"],
      ["Boolean", "yes", "boolean"],
      ["Date", "2026-12-29", "date"],
      ["Empty", "—", "empty"]
    ];
    stage.appendChild(table(["DataGridValue", "Formatted", "Type"], formats));
    say("Six typed values are rendered independently.");
  }

  function bindStates(card, stage, say, cleanups) {
    var phase = "ready";
    var view = node("div", "dgd-state-view");
    var render = function () {
      view.className = "dgd-state-view is-" + phase;
      view.replaceChildren();
      if (phase === "loading") {
        var loader = node("span", "dgd-loader");
        loader.setAttribute("aria-hidden", "true");
        view.appendChild(loader);
        view.appendChild(node("span", "", "Loading records…"));
      } else if (phase === "error") {
        view.appendChild(node("strong", "", "Records could not be loaded."));
        view.appendChild(button("Retry", "", function () { phase = "ready"; render(); say("Ready: records restored."); }));
      } else if (phase === "empty") {
        view.appendChild(node("strong", "", "No records match."));
      } else {
        view.appendChild(table(["Name", "Status"], rows.slice(0, 2).map(function (row) { return [row.name, row.status]; })));
      }
    };
    controls(stage, ["loading", "error", "empty", "ready"].map(function (item) {
      return button(item[0].toUpperCase() + item.slice(1), phase === item ? "is-active" : "", function () {
        phase = item;
        render();
        say("State changed to " + item + ".");
      });
    }));
    stage.appendChild(view);
    render();
  }

  function bindSearch(card, stage, say, cleanups) {
    var query = field("Search every column", "");
    query.input.setAttribute("placeholder", "Try ready or 24");
    var result = node("div");
    var render = function () {
      var term = query.input.value.trim().toLowerCase();
      var matches = rows.filter(function (row) {
        return Object.keys(row).some(function (key) { return String(row[key]).toLowerCase().indexOf(term) >= 0; });
      });
      result.replaceChildren(table(["Name", "Status", "Count"], matches.map(function (row) {
        return [row.name, row.status, row.count];
      })));
      say(matches.length + " matching rows.");
    };
    controls(stage, [query.wrap]);
    stage.appendChild(result);
    listen(cleanups, query.input, "input", render);
    render();
  }

  function bindFilters(card, stage, say, cleanups) {
    var result = node("div");
    var applied = { logic: "and", conditions: [{ column: "status", operator: "equals", value: "Ready", value2: "" }] };
    var summary = node("span", "dgd-count");
    var quick = field("Quick filter", "");
    quick.input.placeholder = "All tokens · case-insensitive";
    var render = function () {
      var visible = quickFilterRows(filterRows(rows, applied.conditions, applied.logic), quick.input.value);
      var trigger = iconButton("filter", "Filter columns", applied.conditions.length ? "is-active" : "");
      trigger.setAttribute("aria-haspopup", "dialog");
      setFilterTriggerState(trigger, applied.conditions.length > 0, "columns");
      listen(cleanups, trigger, "click", function () {
        openTypedFilterPopover(trigger, applied, function (next) {
          applied = next;
          render();
          say(applied.conditions.length + " typed conditions applied with " + applied.logic.toUpperCase() + ".");
        }, cleanups, say);
      });
      var floating = node("div", "dgd-floating-filters");
      ["name", "status", "count", "active", "updated"].forEach(function (column) {
        var current = applied.conditions.find(function (condition) { return condition.column === column; });
        var input = node("input", "dgd-input");
        input.value = current ? current.value : "";
        input.placeholder = column;
        input.setAttribute("aria-label", "Floating " + column + " filter; Enter to apply");
        listen(cleanups, input, "keydown", function (event) {
          if (event.key !== "Enter") return;
          event.preventDefault();
          applied.conditions = applied.conditions.filter(function (condition) { return condition.column !== column; });
          if (input.value) applied.conditions.push({ column: column, operator: "contains", value: input.value, value2: "" });
          applied.conditions = applied.conditions.slice(0, 2);
          render();
          say("Floating " + column + " filter applied.");
        });
        floating.appendChild(input);
      });
      result.replaceChildren(floating, table(["Name", headerLabel("Status", trigger), "Count", "Active", "Updated"], visible.map(function (row) {
        return [row.name, row.status, row.count, row.active ? "Yes" : "No", row.updated];
      })));
      summary.textContent = applied.conditions.length
        ? applied.conditions.map(function (item) { return item.column + " " + item.operator + " " + item.value; }).join(" " + applied.logic.toUpperCase() + " ")
        : "No active filters";
      say(summary.textContent + "; " + visible.length + " rows.");
    };
    controls(stage, [summary, button("Reset demo", "", function () {
      applied = { logic: "and", conditions: [{ column: "status", operator: "equals", value: "Ready", value2: "" }] };
      quick.input.value = "";
      render();
      say("Compound filter reset.");
    }), quick.wrap]);
    stage.appendChild(result);
    listen(cleanups, quick.input, "input", render);
    render();
  }

  function bindSort(card, stage, say, cleanups) {
    var specs = [];
    var result = node("div");
    var columns = [["status", "Status"], ["score", "Score"], ["count", "Count"], ["name", "Name"]];
    var sortControls = columns.map(function (column) {
      return button(column[1] + " ↕", "", function () {
        var existing = specs.findIndex(function (spec) { return spec.column === column[0]; });
        if (existing < 0) specs.push({ column: column[0], direction: "asc" });
        else if (specs[existing].direction === "asc") specs[existing].direction = "desc";
        else specs.splice(existing, 1);
        render();
      });
    });
    var render = function () {
      var ordered = sortRows(rows, specs);
      sortControls.forEach(function (control, index) {
        var specIndex = specs.findIndex(function (spec) { return spec.column === columns[index][0]; });
        var spec = specs[specIndex];
        control.textContent = columns[index][1] + (spec ? (spec.direction === "asc" ? " ↑" : " ↓") + " " + (specIndex + 1) : " ↕");
        control.classList.toggle("is-active", Boolean(spec));
      });
      result.replaceChildren(table(["Name", "Status", "Score", "Count"], ordered.map(function (row) {
        return [row.name, row.status, row.score, row.count];
      })));
      say(specs.length
        ? specs.map(function (spec, index) { return (index + 1) + ". " + spec.column + " " + spec.direction; }).join(", ") + "."
        : "Original row order; click headers to build a multi-sort chain.");
    };
    controls(stage, sortControls.concat(button("Clear sort", "", function () { specs = []; render(); })));
    stage.appendChild(result);
    render();
  }

  function bindPaging(card, stage, say, cleanups) {
    var page = 0;
    var size = 2;
    var result = node("div");
    var pageLabel = node("span", "dgd-count");
    var sizeSelect = node("select", "dgd-select");
    [2, 3, 5].forEach(function (value) {
      var option = node("option", "", String(value));
      option.value = String(value);
      sizeSelect.appendChild(option);
    });
    var previous = button("←", "", function () { page = Math.max(0, page - 1); render(); });
    var next = button("→", "", function () { page = Math.min(Math.ceil(rows.length / size) - 1, page + 1); render(); });
    previous.setAttribute("aria-label", "Previous page");
    next.setAttribute("aria-label", "Next page");
    var sizeLabel = node("label", "dgd-field", "Rows ");
    sizeLabel.appendChild(sizeSelect);
    var render = function () {
      var offset = page * size;
      result.replaceChildren(table(["Name", "Count"], rows.slice(offset, offset + size).map(function (row) {
        return [row.name, row.count];
      })));
      pageLabel.textContent = "Page " + (page + 1) + " / " + Math.ceil(rows.length / size);
      previous.disabled = page === 0;
      next.disabled = page >= Math.ceil(rows.length / size) - 1;
      say(pageLabel.textContent + ", " + size + " rows per page.");
    };
    controls(stage, [previous, pageLabel, next, sizeLabel]);
    stage.appendChild(result);
    listen(cleanups, sizeSelect, "change", function () { size = Number(sizeSelect.value); page = 0; render(); });
    render();
  }

  function bindSelection(card, stage, say, cleanups) {
    var mode = "multiple";
    var page = 0;
    var pageSize = 2;
    var selected = new Set();
    var anchor = -1;
    var result = node("div");
    var count = node("span", "dgd-count");
    var modeSelect = node("select", "dgd-select");
    ["single", "multiple"].forEach(function (value) {
      var option = node("option", "", value[0].toUpperCase() + value.slice(1));
      option.value = value;
      modeSelect.appendChild(option);
    });
    var render = function () {
      selectPage.disabled = mode === "single";
      var visible = rows.slice(page * pageSize, page * pageSize + pageSize);
      var allChecked = visible.length > 0 && visible.every(function (row) { return selected.has(row.id); });
      var someChecked = visible.some(function (row) { return selected.has(row.id); });
      var header = node("input", "dgd-check");
      header.type = "checkbox";
      header.checked = allChecked;
      header.indeterminate = someChecked && !allChecked;
      header.disabled = mode === "single";
      header.setAttribute("aria-label", "Select visible page");
      listen(cleanups, header, "change", function () {
        visible.forEach(function (row) { allChecked ? selected.delete(row.id) : selected.add(row.id); });
        render();
        say(selected.size + " selected across all pages.");
      });
      var grid = table([checkTarget(header), "Name", "Status"], visible.map(function (row) {
        var check = node("input", "dgd-check");
        check.type = mode === "single" ? "radio" : "checkbox";
        check.name = "dgd-selection-" + card.getAttribute("data-dgd-demo");
        check.checked = selected.has(row.id);
        check.setAttribute("aria-label", "Select " + row.name);
        listen(cleanups, check, "click", function (event) {
          var absolute = rows.findIndex(function (candidate) { return candidate.id === row.id; });
          if (mode === "single") selected.clear();
          if (event.shiftKey && anchor >= 0 && mode === "multiple") {
            for (var index = Math.min(anchor, absolute); index <= Math.max(anchor, absolute); index += 1) selected.add(rows[index].id);
          } else if (check.checked) selected.add(row.id);
          else selected.delete(row.id);
          anchor = absolute;
          count.textContent = selected.size + " selected · " + selected.size + " across pages";
          render();
          say("Range selection updated; " + selected.size + " records selected across all pages.");
        });
        return [checkTarget(check), row.name, row.status];
      }));
      result.replaceChildren(grid);
      count.textContent = selected.size + " selected · page " + (page + 1) + " / " + Math.ceil(rows.length / pageSize);
    };
    var selectPage = button("Select page", "", function () {
      var ids = rows.slice(page * pageSize, page * pageSize + pageSize).map(function (row) { return row.id; });
      var all = ids.every(function (id) { return selected.has(id); });
      ids.forEach(function (id) { all ? selected.delete(id) : selected.add(id); });
      render();
      say(count.textContent + ".");
    });
    var previous = button("←", "", function () { page = Math.max(0, page - 1); render(); });
    var next = button("→", "", function () { page = Math.min(Math.ceil(rows.length / pageSize) - 1, page + 1); render(); });
    previous.setAttribute("aria-label", "Previous selection page");
    next.setAttribute("aria-label", "Next selection page");
    controls(stage, [modeSelect, previous, next, selectPage, count]);
    stage.appendChild(result);
    listen(cleanups, modeSelect, "change", function () { mode = modeSelect.value; selected.clear(); render(); say(mode + " selection."); });
    render();
  }

  function bindEditing(card, stage, say, cleanups) {
    var record = Object.assign({}, rows[0]);
    var result = node("div");
    function openEditor(key, label, options) {
      return function (anchor) {
        var content = node("div", "dgd-cell-editor");
        var editor = field(label, String(record[key]));
        if (options.choices) {
          var select = node("select", "dgd-select");
          select.setAttribute("aria-label", label);
          options.choices.forEach(function (choice) {
            var option = node("option", "", choice);
            option.value = choice;
            option.selected = String(record[key]) === choice;
            select.appendChild(option);
          });
          editor.wrap.replaceChild(select, editor.input);
          editor.input = select;
        } else if (options.type) editor.input.type = options.type;
        if (options.min !== undefined) editor.input.min = String(options.min);
        var error = node("span", "dgd-error");
        var cancel = button("Cancel", "", function () { close(true); say("Edit cancelled."); });
        var save = button("Commit", "is-primary");
        var actions = node("div", "dgd-popover-actions");
        actions.append(cancel, save);
        content.append(node("div", "dgd-popover-title", "Edit " + label.toLowerCase()), editor.wrap, error, actions);
        var close;
        var commit = function () {
          var parsed = options.parse(editor.input.value);
          if (parsed === null || parsed === undefined) {
            editor.input.setAttribute("aria-invalid", "true");
            error.textContent = options.message;
            say(error.textContent);
            return;
          }
          record[key] = parsed;
          close(false);
          render();
          var next = result.querySelector('[data-dgd-editor="' + key + '"]');
          if (next) next.focus();
          say(label + " saved as " + String(parsed) + ".");
        };
        save.addEventListener("click", commit);
        editor.input.addEventListener("keydown", function (event) {
          if (event.key === "Enter") commit();
          if (event.key === "Tab") {
            event.preventDefault();
            commit();
            window.requestAnimationFrame(function () {
              var all = Array.prototype.slice.call(result.querySelectorAll("[data-dgd-editor]"));
              var current = all.indexOf(anchor);
              var next = all[(current + (event.shiftKey ? -1 : 1) + all.length) % all.length];
              if (next) next.click();
            });
          }
          if (event.key === "Escape") { event.stopPropagation(); close(true); }
        });
        close = openPopover(anchor, content, cleanups, { className: "dgd-editor-layer" });
      };
    }
    var editors = [
      ["name", "Name", { parse: function (value) { return value.trim() || null; }, message: "Name cannot be empty." }],
      ["count", "Whole number", { type: "number", min: 0, parse: function (value) { return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null; }, message: "Enter a whole non-negative integer." }],
      ["score", "Decimal", { type: "number", min: 0, parse: function (value) { return value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null; }, message: "Enter a non-negative number." }],
      ["active", "Boolean", { choices: ["true", "false"], parse: function (value) { var text = value.toLowerCase(); return text === "true" || text === "false" ? text === "true" : null; }, message: "Choose true or false." }],
      ["updated", "Date", { type: "date", parse: function (value) { return /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : null; }, message: "Enter a valid ISO date." }]
    ];
    function render() {
      var values = editors.map(function (item) {
        var edit = button(String(record[item[0]]), "dgd-cell-button");
        edit.dataset.dgdEditor = item[0];
        edit.setAttribute("aria-label", "Edit " + item[1].toLowerCase());
        edit.setAttribute("aria-haspopup", "dialog");
        listen(cleanups, edit, "click", function () { openEditor.apply(null, item)(edit); });
        return edit;
      });
      result.replaceChildren(table(editors.map(function (item) { return item[1]; }), [values]));
    }
    stage.appendChild(result);
    render();
  }

  function bindKeyboard(card, stage, say, cleanups) {
    var position = { row: 0, col: 0 };
    var selected = new Set();
    var editing = false;
    var grid = node("div", "dgd-key-grid");
    var render = function () {
      grid.replaceChildren();
      grid.setAttribute("role", "grid");
      grid.setAttribute("aria-label", "Keyboard example");
      rows.forEach(function (row, rowIndex) {
        var line = node("div", "dgd-key-row");
        line.setAttribute("role", "row");
        [row.name, row.status, row.count].forEach(function (text, colIndex) {
          var focused = position.row === rowIndex && position.col === colIndex;
          var cell = node("button", "dgd-key-cell" + (focused ? " is-focused" : "") + (selected.has(row.id) ? " is-selected" : ""), text);
          cell.setAttribute("role", "gridcell");
          cell.tabIndex = focused && !editing ? 0 : -1;
          if (focused && editing) {
            var input = node("input", "dgd-input dgd-key-editor");
            input.value = String(text);
            input.setAttribute("aria-label", "Edit " + ["name", "status", "count"][colIndex] + " for " + row.name);
            cell.replaceChildren(input);
            listen(cleanups, input, "keydown", function (event) {
              if (event.key === "Enter") {
                editing = false;
                row[["name", "status", "count"][colIndex]] = colIndex === 2 ? Math.max(0, Number(input.value) || 0) : input.value;
                renderAndFocus();
                say("Committed " + row.name + ".");
              } else if (event.key === "Escape") {
                editing = false;
                renderAndFocus();
                say("Edit cancelled.");
              }
            });
          }
          registerEvent(cell, "click", function () { position = { row: rowIndex, col: colIndex }; render(); });
          registerEvent(cell, "keydown", function (event) {
            if (event.key === "ArrowRight") position.col = Math.min(2, position.col + 1);
            else if (event.key === "ArrowLeft") position.col = Math.max(0, position.col - 1);
            else if (event.key === "ArrowDown") position.row = Math.min(rows.length - 1, position.row + 1);
            else if (event.key === "ArrowUp") position.row = Math.max(0, position.row - 1);
            else if (event.key === "Home") position.col = 0;
            else if (event.key === "End") position.col = 2;
            else if (event.key === "PageDown") position.row = Math.min(rows.length - 1, position.row + 3);
            else if (event.key === "PageUp") position.row = Math.max(0, position.row - 3);
            else if (event.key === "Tab") {
              position.col += event.shiftKey ? -1 : 1;
              if (position.col > 2) { position.col = 0; position.row = Math.min(rows.length - 1, position.row + 1); }
              if (position.col < 0) { position.col = 2; position.row = Math.max(0, position.row - 1); }
            } else if (event.key === " ") {
              selected.has(rows[position.row].id) ? selected.delete(rows[position.row].id) : selected.add(rows[position.row].id);
              say(rows[position.row].name + (selected.has(rows[position.row].id) ? " selected." : " deselected."));
            } else if (event.key === "Enter" || event.key === "F2") {
              editing = true;
              renderAndFocus();
              say("Editing " + rows[position.row].name + ".");
              return;
            }
            else return;
            event.preventDefault();
            renderAndFocus();
            if (event.key !== " ") say("Focused row " + (position.row + 1) + ", column " + (position.col + 1) + "; " + selected.size + " selected.");
          });
          line.appendChild(cell);
        });
        grid.appendChild(line);
      });
    };
    function renderAndFocus() {
      render();
      window.requestAnimationFrame(function () {
        var focused = grid.querySelector(".is-focused");
        var target = editing && focused ? focused.querySelector("input") : focused;
        if (target) target.focus();
      });
    }
    stage.appendChild(grid);
    render();
    say("Use arrows, Home, End, PageUp, PageDown, Tab, Space, Enter or F2.");
  }

  function bindVirtual(card, stage, say, cleanups) {
    var viewport = node("div", "dgd-virtual");
    viewport.setAttribute("tabindex", "0");
    viewport.setAttribute("aria-label", "Ten thousand virtual rows and thirty virtual columns");
    var canvas = node("div", "dgd-virtual-spacer");
    var range = node("span", "dgd-count");
    var total = 10000;
    var columnTotal = 30;
    var rowHeight = 30;
    var columnWidth = 112;
    var render = function () {
      var rowStart = Math.min(total - 1, Math.floor(viewport.scrollTop / rowHeight));
      var columnStart = Math.min(columnTotal - 1, Math.floor(viewport.scrollLeft / columnWidth));
      var height = Math.max(1, Math.ceil(viewport.clientHeight / rowHeight) + 2);
      var width = Math.max(1, Math.ceil(viewport.clientWidth / columnWidth) + 2);
      canvas.style.height = total * rowHeight + "px";
      canvas.style.width = columnTotal * columnWidth + "px";
      canvas.replaceChildren();
      for (var rowIndex = rowStart; rowIndex < Math.min(total, rowStart + height); rowIndex += 1) {
        for (var colIndex = columnStart; colIndex < Math.min(columnTotal, columnStart + width); colIndex += 1) {
          var cell = node("div", "dgd-virtual-cell", colIndex === 0 ? String(rowIndex + 1).padStart(5, "0") : "R" + (rowIndex + 1) + " C" + (colIndex + 1));
          cell.style.transform = "translate(" + colIndex * columnWidth + "px," + rowIndex * rowHeight + "px)";
          canvas.appendChild(cell);
        }
      }
      var rendered = Math.min(height, total - rowStart) * Math.min(width, columnTotal - columnStart);
      range.textContent = "Rendered " + rendered + " cells · rows " + (rowStart + 1) + "–" + Math.min(total, rowStart + height) + " · cols " + (columnStart + 1) + "–" + Math.min(columnTotal, columnStart + width);
      say(range.textContent + " of 300,000 logical cells.");
    };
    viewport.appendChild(canvas);
    controls(stage, [range]);
    stage.appendChild(viewport);
    listen(cleanups, viewport, "scroll", render);
    window.requestAnimationFrame(render);
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(render);
      observer.observe(viewport);
      cleanups.push(function () { observer.disconnect(); });
    }
  }

  function bindTree(card, stage, say, cleanups) {
    var expanded = new Set(["field"]);
    var list = node("div", "dgd-tree");
    var branches = [
      { id: "field", name: "Field team", depth: 0, children: [
        { id: "field-ready", name: "Ready", depth: 1, children: [{ id: "r1", name: "Aster", depth: 2 }, { id: "r2", name: "Cedar", depth: 2 }] },
        { id: "field-review", name: "Review", depth: 1, children: [{ id: "r5", name: "Oriel", depth: 2 }] }
      ]},
      { id: "studio", name: "Studio team", depth: 0, children: [{ id: "r3", name: "Morrow", depth: 1 }, { id: "r4", name: "Vela", depth: 1 }] }
    ];
    var render = function () {
      list.replaceChildren();
      function draw(item) {
        var row = node("div", "dgd-tree-row");
        row.style.paddingLeft = 4 + item.depth * 22 + "px";
        if (item.children) {
          var toggle = button(expanded.has(item.id) ? "−" : "+", "is-icon", function () {
            expanded.has(item.id) ? expanded.delete(item.id) : expanded.add(item.id);
            render();
            say(item.name + (expanded.has(item.id) ? " expanded." : " collapsed."));
          });
          toggle.setAttribute("aria-label", (expanded.has(item.id) ? "Collapse " : "Expand ") + item.name);
          toggle.setAttribute("aria-expanded", expanded.has(item.id) ? "true" : "false");
          row.appendChild(toggle);
        } else row.appendChild(node("span", "dgd-tree-leaf", "·"));
        row.appendChild(node(item.children ? "strong" : "span", "", item.name));
        list.appendChild(row);
        if (item.children && expanded.has(item.id)) item.children.forEach(draw);
      }
      branches.forEach(draw);
    };
    stage.appendChild(list);
    render();
    say("Field branch is expanded; nested status branches are available.");
  }

  function bindGrouping(card, stage, say, cleanups) {
    var groups = node("div", "dgd-groups");
    var mode = "team";
    var controlsRoot = controls(stage, [
      button("By team", "", function () { mode = "team"; render(); }),
      button("By team, then status", "", function () { mode = "nested"; render(); })
    ]);
    controlsRoot.setAttribute("aria-label", "Grouping level");
    function render() {
      groups.replaceChildren();
      ["Field", "Studio"].forEach(function (team) {
        var members = rows.filter(function (row) { return row.team === team; });
        var total = members.reduce(function (sum, row) { return sum + row.count; }, 0);
        var details = node("details", "dgd-group");
        details.appendChild(node("summary", "", team + " · " + members.length + " rows · " + total + " total"));
        if (mode === "nested") {
          ["Ready", "Review", "Blocked"].forEach(function (status) {
            var nested = members.filter(function (row) { return row.status === status; });
            if (!nested.length) return;
            var subgroup = node("details", "dgd-subgroup");
            subgroup.appendChild(node("summary", "", status + " · " + nested.length + " rows"));
            subgroup.appendChild(table(["Name", "Count"], nested.map(function (row) { return [row.name, row.count]; })));
            details.appendChild(subgroup);
          });
        } else details.appendChild(table(["Name", "Count"], members.map(function (row) { return [row.name, row.count]; })));
        groups.appendChild(details);
        listen(cleanups, details, "toggle", function () { if (details.open) say((mode === "nested" ? "Nested " : "") + team + " group expanded; aggregate " + total + "."); });
      });
    }
    stage.appendChild(groups);
    render();
  }

  function bindPinning(card, stage, say, cleanups) {
    var pins = { name: "left", action: "right" };
    var target = "status";
    var scroll = node("div", "dgd-pin-scroll");
    var grid = node("div", "dgd-pin-grid");
    var render = function () {
      grid.replaceChildren();
      var widths = [96, 190, 150, 100];
      [["Name", "Status detail", "Team", "Action"]].concat(rows.slice(0, 2).map(function (row) {
        return [row.name, row.status + " — validated", row.team, "Open"];
      })).forEach(function (values, rowIndex) {
        var line = node("div", "dgd-pin-row");
        values.forEach(function (value, column) {
          var cell = node(rowIndex ? "span" : "strong", "dgd-pin-cell");
          cell.textContent = value;
          cell.style.minWidth = widths[column] + "px";
          var key = ["name", "status", "team", "action"][column];
          if (pins[key] === "left") cell.classList.add("is-left-pin");
          if (pins[key] === "right") cell.classList.add("is-right-pin");
          line.appendChild(cell);
        });
        grid.appendChild(line);
      });
    };
    var pick = selectField("Column", [["name", "Name"], ["status", "Status"], ["team", "Team"], ["action", "Action"]], target);
    controls(stage, [pick.wrap,
      button("Pin left", "", function () { pins[pick.control.value] = "left"; render(); say(pick.control.value + " pinned left."); }),
      button("Pin right", "", function () { pins[pick.control.value] = "right"; render(); say(pick.control.value + " pinned right."); }),
      button("Unpin", "", function () { delete pins[pick.control.value]; render(); say(pick.control.value + " unpinned."); })
    ]);
    scroll.appendChild(grid);
    stage.appendChild(scroll);
    render();
  }

  function bindLayout(card, stage, say, cleanups) {
    var order = ["Name", "Status", "Count"];
    var width = 120;
    var hidden = new Set();
    var grid = node("table", "dgd-table dgd-layout-table");
    var render = function () {
      grid.replaceChildren();
      var head = node("thead");
      var hr = node("tr");
      order.forEach(function (label, index) {
        if (hidden.has(label)) return;
        var th = node("th", "", label);
        if (label === "Status") th.style.width = width + "px";
        var handle = node("button", "dgd-resize", "⋮");
        handle.type = "button";
        handle.title = label === "Status" ? "Drag or use arrow keys to resize Status" : "Resize handle";
        handle.setAttribute("aria-label", "Resize " + label);
        if (label === "Status") {
          listen(cleanups, handle, "keydown", function (event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            width = Math.max(82, Math.min(240, width + (event.key === "ArrowRight" ? 12 : -12)));
            render();
            say("Status resized to " + Math.round(width) + "px.");
            var nextHandle = grid.querySelector('button[aria-label="Resize Status"]');
            if (nextHandle) nextHandle.focus();
          });
          listen(cleanups, handle, "mousedown", function (event) {
            event.preventDefault();
            var startX = event.clientX;
            var startWidth = width;
            var move = function (moveEvent) {
              width = Math.max(82, startWidth + moveEvent.clientX - startX);
              render();
            };
            var up = function () {
              window.removeEventListener("mousemove", move);
              window.removeEventListener("mouseup", up);
              say("Column resized to " + Math.round(width) + "px.");
            };
            window.addEventListener("mousemove", move);
            window.addEventListener("mouseup", up);
            cleanups.push(function () {
              window.removeEventListener("mousemove", move);
              window.removeEventListener("mouseup", up);
            });
          });
        }
        th.appendChild(handle);
        hr.appendChild(th);
      });
      head.appendChild(hr);
      grid.appendChild(head);
      var body = node("tbody");
      rows.slice(0, 2).forEach(function (row) {
        var values = { Name: row.name, Status: row.status, Count: row.count };
        body.appendChild(node("tr"));
        order.forEach(function (label) {
          if (hidden.has(label)) return;
          body.lastChild.appendChild(node("td", "", values[label]));
        });
      });
      grid.appendChild(body);
    };
    controls(stage, [
      button("Move status left", "", function () {
        var at = order.indexOf("Status");
        order.splice(at, 1);
        order.splice(Math.max(0, at - 1), 0, "Status");
        render(); say("Column order: " + order.join(", ") + ".");
      }),
      button("Move status right", "", function () {
        var at = order.indexOf("Status");
        order.splice(at, 1);
        order.splice(Math.min(order.length, at + 1), 0, "Status");
        render(); say("Column order: " + order.join(", ") + ".");
      }),
      button("Auto-size", "", function () { width = 184; render(); say("Status auto-sized to 184px."); }),
      button("Toggle Count", "", function () {
        hidden.has("Count") ? hidden.delete("Count") : hidden.add("Count");
        render(); say("Count column " + (hidden.has("Count") ? "hidden." : "visible."));
      })
    ]);
    stage.appendChild(grid);
    render();
  }

  function csvValue(value) {
    var text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return "\"" + text.replace(/"/g, "\"\"") + "\"";
  }

  function bindExport(card, stage, say, cleanups) {
    var output = node("textarea", "dgd-output");
    output.readOnly = true;
    output.setAttribute("aria-label", "CSV output");
    controls(stage, [button("Export visible CSV", "is-primary", function () {
      var values = [["Name", "Status", "Count"]].concat(rows.slice(0, 3).map(function (row) {
        return [row.name, row.status, row.count];
      }));
      output.value = values.map(function (line) { return line.map(csvValue).join(","); }).join("\n");
      say("Generated 3 CSV records; formula prefixes are neutralized.");
    })]);
    stage.appendChild(output);
  }

  function menuAt(anchor, items, onPick, cleanups) {
    var menuContent = node("div");
    var menu = node("div", "dgd-menu");
    menu.setAttribute("role", "menu");
    var close;
    items.forEach(function (item) {
      var label = typeof item === "string" ? item : item.label;
      var choice = button(label, "", function () {
        if (typeof item !== "string" && item.disabled) return;
        onPick(label);
        close(true);
      });
      choice.setAttribute("role", "menuitem");
      if (typeof item !== "string") choice.disabled = Boolean(item.disabled);
      menu.appendChild(choice);
    });
    menuContent.appendChild(menu);
    close = openPopover(anchor, menuContent, cleanups, { role: "menu", className: "dgd-menu-layer" });
  }

  function bindContext(card, stage, say, cleanups) {
    var selected = "";
    var pinned = false;
    var localRows = rows.map(function (row) { return Object.assign({}, row); });
    var result = node("div");
    var render = function () {
      var nameHead = headerLabel("Name");
      var grid = table([nameHead, "Status"], localRows.slice(0, 3).map(function (row) { return [row.name, row.status]; }), {
        rowClass: function (values) { return selected === values[0] ? "is-selected" : ""; },
        onCell: function (td, values, rowIndex, valueIndex) {
          if (pinned && valueIndex === 0) td.classList.add("is-pin-left");
        },
        onRow: function (tr, values) {
          tr.tabIndex = 0;
          registerEvent(tr, "contextmenu", function (event) {
            event.preventDefault();
            menuAt(tr, ["Select", "Deselect", "Edit", "Cut row", "Copy row", "Paste row", "Export row → CSV", "Pin left", "Clear pin"], function (item) {
              if (item === "Select" || item === "Deselect") {
                selected = item === "Select" ? values[0] : "";
                render();
              } else if (item === "Pin left") {
                pinned = true;
                render();
              } else if (item === "Clear pin") {
                pinned = false;
                render();
              } else if (item === "Copy row" || item === "Cut row" || item === "Export row → CSV") {
                var csv = values.map(csvValue).join(",");
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(csv).then(function () { say((item.indexOf("CSV") >= 0 ? "CSV export" : item) + " copied for " + values[0] + "."); });
                } else say("Clipboard export unavailable in this browser context.");
                if (item === "Cut row") {
                  localRows = localRows.filter(function (candidate) { return candidate.name !== values[0]; });
                  render();
                }
              } else if (item === "Paste row") {
                if (navigator.clipboard && navigator.clipboard.readText) {
                  navigator.clipboard.readText().then(function (text) {
                    var parts = text.split(",");
                    var next = Object.assign({}, localRows[0], { id: "paste-" + Date.now(), name: parts[0] || "Pasted row", status: parts[1] || "Ready" });
                    localRows.push(next);
                    render();
                    say("Pasted clipboard row " + next.name + ".");
                  }, function () { say("Clipboard read permission was not granted."); });
                } else say("Clipboard paste is unavailable in this browser context.");
              } else if (item === "Edit") {
                var content = node("div", "dgd-cell-editor");
                var editor = field("Name", values[0]);
                var cancel = button("Cancel", "", function () { close(true); });
                var save = button("Save", "is-primary");
                var actions = node("div", "dgd-popover-actions");
                actions.append(cancel, save);
                content.append(node("div", "dgd-popover-title", "Edit row"), editor.wrap, actions);
                var close;
                save.addEventListener("click", function () {
                  var row = localRows.find(function (candidate) { return candidate.name === values[0]; });
                  if (row) row.name = editor.input.value.trim() || row.name;
                  close(false);
                  render();
                  var nextRow = Array.prototype.find.call(result.querySelectorAll("tbody tr"), function (candidate) {
                    return candidate.cells[0] && candidate.cells[0].textContent === row.name;
                  });
                  if (nextRow) nextRow.focus();
                });
                close = openPopover(tr, content, cleanups, { className: "dgd-editor-layer" });
                return;
              }
              var nextRow = Array.prototype.find.call(result.querySelectorAll("tbody tr"), function (candidate) {
                return candidate.cells[0] && candidate.cells[0].textContent === values[0];
              });
              if (nextRow) nextRow.focus();
              say(item + " action on " + values[0] + ".");
            }, cleanups);
          });
        }
      });
      if (pinned) grid.querySelector("th").classList.add("is-pin-left");
      result.replaceChildren(grid);
    };
    stage.append(node("p", "dgd-hint", "Right-click or press Shift+F10 on a row to open its menu."), result);
    render();
    listen(cleanups, stage, "keydown", function (event) {
      if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
        event.preventDefault();
        var tr = event.target.closest("tr");
        if (tr) tr.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
      }
    });
  }

  function bindColumnMenu(card, stage, say, cleanups) {
    var action = node("span", "dgd-count", "Choose a column action.");
    var result = node("div");
    var columns = [
      { key: "name", label: "Name", width: 0, pin: "" },
      { key: "status", label: "Status", width: 0, pin: "" },
      { key: "count", label: "Count", width: 0, pin: "" }
    ];
    var defaults = columns.map(function (column) { return column.key; });
    function chooser(anchor) {
      var content = node("div", "dgd-column-chooser");
      content.appendChild(node("div", "dgd-popover-title", "Choose columns"));
      var search = field("Search", "");
      var list = node("div", "dgd-column-list");
      function draw() {
        list.replaceChildren();
        var visibleColumns = columns.filter(function (column) { return column.label.toLowerCase().indexOf(search.input.value.toLowerCase()) >= 0; });
        visibleColumns.forEach(function (column) {
          var label = node("label", "dgd-column-choice");
          var check = node("input", "dgd-check");
          check.type = "checkbox";
          check.checked = !column.hidden;
          check.setAttribute("aria-label", "Show " + column.label);
          listen(cleanups, check, "change", function () { column.hidden = !check.checked; render(); });
          var up = button("↑", "", function () {
            var index = columns.indexOf(column);
            columns.splice(index, 1);
            columns.splice(Math.max(0, index - 1), 0, column);
            draw(); render();
          });
          var down = button("↓", "", function () {
            var index = columns.indexOf(column);
            columns.splice(index, 1);
            columns.splice(Math.min(columns.length - 1, index + 1), 0, column);
            draw(); render();
          });
          up.setAttribute("aria-label", "Move " + column.label + " left");
          down.setAttribute("aria-label", "Move " + column.label + " right");
          label.append(check, node("span", "", column.label), up, down);
          list.appendChild(label);
        });
      }
      search.input.addEventListener("input", draw);
      var all = button("Select all", "", function () { columns.forEach(function (column) { column.hidden = false; }); draw(); render(); });
      var reset = button("Reset", "", function () {
        columns.sort(function (left, right) { return defaults.indexOf(left.key) - defaults.indexOf(right.key); });
        columns.forEach(function (column) { column.hidden = false; column.pin = ""; column.width = 0; });
        draw(); render(); say("Column chooser reset to defaults.");
      });
      var done = button("Done", "is-primary", function () { close(true); say("Column visibility and order saved."); });
      var close;
      content.append(search.wrap, list, node("div", "dgd-popover-actions", ""));
      content.lastChild.append(all, reset, done);
      draw();
      close = openPopover(anchor, content, cleanups, { className: "dgd-chooser-layer" });
    }
    var render = function () {
      var headers = columns.filter(function (column) { return !column.hidden; }).map(function (column) {
        var open = iconButton("more", "Open " + column.label + " column menu");
        open.setAttribute("aria-haspopup", "menu");
        listen(cleanups, open, "click", function () {
        menuAt(open, ["Sort ascending", "Sort descending", "Clear sort", "Pin →", "Move left", "Move right", "Auto-size", "Choose columns…", "Hide", "Reset column"], function (item) {
          if (item.indexOf("Sort") === 0 || item === "Clear sort") {
            action.textContent = item + ": " + column.label;
            render();
            say(item + " emitted for " + column.label + ".");
            return;
          }
          if (item === "Pin →") {
            menuAt(open, ["Pin left", "Pin right", "Unpin"], function (pin) {
              column.pin = pin === "Pin left" ? "is-pin-left" : pin === "Pin right" ? "is-pin-right" : "";
              action.textContent = pin + ": " + column.label;
              render();
              say(action.textContent + ".");
            }, cleanups);
            return;
          }
          if (item === "Move left" || item === "Move right") {
            var index = columns.indexOf(column);
            var next = Math.max(0, Math.min(columns.length - 1, index + (item === "Move left" ? -1 : 1)));
            columns.splice(index, 1);
            columns.splice(next, 0, column);
          }
          if (item === "Auto-size") column.width = Math.max(120, column.label.length * 12);
          if (item === "Choose columns…") { chooser(open); return; }
          if (item === "Hide") column.hidden = true;
          if (item === "Reset column") { column.width = 0; column.pin = ""; column.hidden = false; }
          action.textContent = item + ": " + column.label;
          render();
          var nextTrigger = Array.prototype.find.call(result.querySelectorAll("th .dgd-icon-button"), function (candidate) {
            return candidate.getAttribute("aria-label") === "Open " + column.label + " column menu";
          });
          if (nextTrigger) nextTrigger.focus();
          say(action.textContent + ".");
        }, cleanups);
        });
        return headerLabel(column.label, open);
      });
      var grid = table(headers, rows.slice(0, 2).map(function (row) {
        return columns.filter(function (column) { return !column.hidden; }).map(function (column) { return row[column.key]; });
      }));
      grid.querySelectorAll("th").forEach(function (th, index) {
        var visible = columns.filter(function (column) { return !column.hidden; });
        if (visible[index].pin) th.classList.add(visible[index].pin);
        if (visible[index].width) th.style.minWidth = visible[index].width + "px";
      });
      grid.querySelectorAll("tbody tr").forEach(function (tr) {
        columns.filter(function (column) { return !column.hidden; }).forEach(function (column, index) {
          if (column.pin) tr.cells[index].classList.add(column.pin);
        });
      });
      result.replaceChildren(grid);
    };
    controls(stage, [action, button("Choose columns", "", function (event) { chooser(event.currentTarget); }), button("Show all columns", "", function () {
      columns.forEach(function (column) { column.hidden = false; });
      render(); say("All columns restored.");
    })]);
    stage.appendChild(result);
    render();
  }

  function bindToolbar(card, stage, say, cleanups) {
    var localRows = rows.map(function (row) { return Object.assign({}, row); });
    var state = { selected: new Set(), filter: "All", sort: "none", order: ["Name", "Status", "Count"] };
    var panel = "filters";
    var saved = "";
    var status = node("span", "dgd-count", "No rows selected");
    var output = node("textarea", "dgd-output");
    output.readOnly = true;
    output.setAttribute("aria-label", "Toolbar export output");
    var history = createGridHistory({ rows: localRows, state: state });
    var undoButton;
    var redoButton;
    function capture() {
      history.commit({ rows: localRows, state: state });
      render();
    }
    function restore(snapshot, message) {
      if (!snapshot) return;
      localRows = snapshot.rows;
      state = snapshot.state;
      render();
      say(message + "; history " + history.size().undo + " undo / " + history.size().redo + " redo.");
    }
    var refresh = button("↻ Refresh", "", function () {
      refresh.disabled = true;
      status.textContent = "Refreshing…";
      say("Refreshing rows; selection and controls are disabled during the request.");
      window.setTimeout(function () {
        refresh.disabled = false;
        status.textContent = state.selected.size + " rows selected";
        render();
        say("Refresh complete; " + state.selected.size + " selections preserved and snapshot still valid.");
      }, 300);
    });
    undoButton = button("Undo", "", function () { restore(history.undo(), "Undid controlled grid change"); });
    redoButton = button("Redo", "", function () { restore(history.redo(), "Redid controlled grid change"); });
    controls(stage, [
      refresh,
      undoButton,
      redoButton,
      button("Select all", "", function () { state.selected = new Set(localRows.map(function (row) { return row.id; })); capture(); say(status.textContent); }),
      button("Clear selection", "", function () { state.selected.clear(); capture(); say("Selection cleared."); }),
      button("Ready only", "", function () { state.filter = state.filter === "Ready" ? "All" : "Ready"; capture(); say("Filter " + state.filter + "."); }),
      button("Sort count", "", function () { state.sort = state.sort === "count-asc" ? "count-desc" : "count-asc"; capture(); say("Sort " + state.sort + "."); }),
      button("Move Count left", "", function () { var index = state.order.indexOf("Count"); state.order.splice(index, 1); state.order.splice(Math.max(0, index - 1), 0, "Count"); capture(); say("Layout " + state.order.join(", ") + "."); }),
      button("Add row", "is-primary", function () {
        var number = localRows.filter(function (row) { return row.id.indexOf("tx-") === 0; }).length + 1;
        localRows = applyRowTransaction(localRows, { type: "add", row: { id: "tx-" + number, name: "Nova " + number, status: "Ready", count: number, score: 50, active: true, team: "Field", updated: "2026-12-29" } });
        capture(); say("Added controlled transaction tx-" + number + ".");
      }),
      button("Update selected", "", function () {
        var target = Array.from(state.selected)[0] || localRows[0] && localRows[0].id;
        if (!target) { say("No row available to update."); return; }
        localRows = applyRowTransaction(localRows, { type: "update", id: target, changes: { status: "Review", count: localRows.find(function (row) { return row.id === target; }).count + 1 } });
        capture(); say("Updated " + target + ".");
      }),
      button("Remove selected", "", function () {
        var target = Array.from(state.selected)[0];
        if (!target) { say("Select a row before removing it."); return; }
        localRows = applyRowTransaction(localRows, { type: "remove", id: target });
        state.selected.delete(target);
        capture(); say("Removed " + target + ".");
      }),
      button("Save state", "", function () { saved = gridSnapshot({ rows: localRows, state: state }); output.value = saved; say("Full grid state snapshot saved."); }),
      button("Restore state", "", function () { if (!saved) { say("Save a snapshot before restoring."); return; } var snapshot = restoreGridSnapshot(saved); localRows = snapshot.rows; state = snapshot.state; capture(); say("Full grid state snapshot restored."); }),
      button("↓ Export", "", function () {
        var values = localRows.filter(function (row) { return !state.selected.size || state.selected.has(row.id); });
        output.value = values.map(function (row) { return row.name + "," + row.status + "," + row.count; }).join("\n");
        say("Exported " + values.length + " " + (state.selected.size ? "selected" : "visible") + " rows.");
      }),
      button("Filters panel", "", function () { panel = panel === "filters" ? "" : "filters"; renderPanels(); }),
      button("Columns panel", "", function () { panel = panel === "columns" ? "" : "columns"; renderPanels(); }),
      button("Data panel", "", function () { panel = panel === "data" ? "" : "data"; renderPanels(); }),
      status
    ]);
    var result = node("div");
    var panelRoot = node("aside", "dgd-side-panel");
    function renderPanels() {
      panelRoot.replaceChildren();
      panelRoot.hidden = !panel;
      if (!panel) return;
      panelRoot.appendChild(node("strong", "dgd-side-title", panel === "filters" ? "Filter panel" : panel === "columns" ? "Column panel" : "Data tools"));
      if (panel === "filters") {
        panelRoot.append(node("span", "dgd-hint", "Filter: " + state.filter + " · Sort: " + state.sort),
          button("Clear filter", "", function () { state.filter = "All"; capture(); renderPanels(); }));
      } else if (panel === "columns") {
        state.order.forEach(function (column) {
          var choice = node("label", "dgd-column-choice");
          var check = node("input", "dgd-check");
          check.type = "checkbox";
          check.checked = true;
          choice.append(check, node("span", "", column));
          panelRoot.appendChild(choice);
        });
      } else {
        panelRoot.append(node("span", "dgd-count", localRows.length + " rows · " + state.selected.size + " selected"),
          button("Refresh data", "", function () { refresh.click(); }));
      }
    }
    function render() {
      var visible = localRows.filter(function (row) { return state.filter === "All" || row.status === state.filter; });
      if (state.sort.indexOf("count") === 0) visible = sortRows(visible, [{ column: "count", direction: state.sort === "count-asc" ? "asc" : "desc" }]);
      status.textContent = (state.selected.size ? state.selected.size + " rows selected" : "No rows selected") + " · history " + history.size().undo + "/" + history.size().redo;
      undoButton.disabled = !history.canUndo();
      redoButton.disabled = !history.canRedo();
      result.replaceChildren(table([""].concat(state.order), visible.map(function (row) {
        var check = node("input", "dgd-check");
        check.type = "checkbox";
        check.checked = state.selected.has(row.id);
        check.setAttribute("aria-label", "Select " + row.name);
        listen(cleanups, check, "change", function () { check.checked ? state.selected.add(row.id) : state.selected.delete(row.id); capture(); });
        var values = { Name: row.name, Status: row.status, Count: row.count };
        return [check].concat(state.order.map(function (column) { return values[column]; }));
      })));
    }
    stage.append(panelRoot, result, output);
    render();
    renderPanels();
  }

  function bindAsync(card, stage, say, cleanups) {
    var version = 1;
    var loading = false;
    var requestId = 0;
    var localRows = rows.map(function (row) { return Object.assign({}, row); });
    var state = { selection: new Set(["r2"]), page: 0, sort: "none" };
    var saved = "";
    var timer = null;
    var result = node("div");
    var history = createGridHistory({ rows: localRows, state: state, version: version });
    function capture() { history.commit({ rows: localRows, state: state, version: version }); render(); }
    function restore(snapshot, message) {
      if (!snapshot) return;
      localRows = snapshot.rows;
      state = snapshot.state;
      version = snapshot.version;
      render();
      say(message + " at revision " + version + ".");
    }
    var refresh = button("Refresh asynchronously", "is-primary", function () {
      if (loading) return;
      var current = ++requestId;
      loading = true;
      refresh.disabled = true;
      say("Refreshing; selection r2 remains selected.");
      timer = window.setTimeout(function () {
        if (current !== requestId) return;
        version += 1;
        loading = false;
        refresh.disabled = false;
        capture();
        say("Refresh v" + version + " complete; selection and page state preserved.");
        timer = null;
      }, 650);
    });
    var fail = button("Simulate stale response", "", function () {
      requestId += 1;
      loading = false;
      refresh.disabled = false;
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      say("Stale response discarded; v" + version + " remains authoritative.");
    });
    var render = function () {
      result.replaceChildren(table(["Name", "Revision"], localRows.map(function (row) {
        return [(state.selection.has(row.id) ? "● " : "○ ") + row.name, "v" + version];
      })));
      undo.disabled = !history.canUndo();
      redo.disabled = !history.canRedo();
    };
    var undo = button("Undo", "", function () { restore(history.undo(), "Undid async controlled state"); });
    var redo = button("Redo", "", function () { restore(history.redo(), "Redid async controlled state"); });
    var save = button("Save snapshot", "", function () { saved = gridSnapshot({ rows: localRows, state: state, version: version }); say("Async full grid snapshot saved."); });
    var restoreSaved = button("Restore snapshot", "", function () {
      if (!saved) { say("No async snapshot is available."); return; }
      restore(restoreGridSnapshot(saved), "Saved async grid state restored");
      capture();
    });
    cleanups.push(function () { if (timer !== null) window.clearTimeout(timer); });
    controls(stage, [
      refresh, fail, undo, redo, save, restoreSaved,
      button("Add transaction", "", function () {
        var id = "async-" + (localRows.length + 1);
        localRows = applyRowTransaction(localRows, { type: "add", row: Object.assign({}, rows[0], { id: id, name: "Async " + (localRows.length + 1) }) });
        capture(); say("Added " + id + " transaction before refresh.");
      }),
      button("Remove last", "", function () {
        if (!localRows.length) return;
        var id = localRows[localRows.length - 1].id;
        localRows = applyRowTransaction(localRows, { type: "remove", id: id });
        state.selection.delete(id);
        capture(); say("Removed " + id + " transaction.");
      }),
      node("span", "dgd-count", "Controlled page · r2 selected")
    ]);
    stage.appendChild(result);
    render();
  }

  function bindResponsive(card, stage, say, cleanups) {
    var density = "comfortable";
    var result = node("div", "dgd-responsive");
    var render = function () {
      result.className = "dgd-responsive is-" + density;
      result.replaceChildren(table(["Name", "Status", "Team"], rows.slice(0, 3).map(function (row) {
        return [row.name, row.status, row.team];
      }), {
        onCell: function (td, values, rowIndex, valueIndex) {
          if (valueIndex === 2) td.classList.add("dgd-mobile-hide");
        }
      }));
      result.querySelectorAll("th:nth-child(3)").forEach(function (th) { th.classList.add("dgd-mobile-hide"); });
    };
    controls(stage, [
      button("Comfortable", "", function () { density = "comfortable"; render(); say("Comfortable row density."); }),
      button("Compact", "", function () { density = "compact"; render(); say("Compact row density."); })
    ]);
    stage.appendChild(result);
    render();
  }

  function bindRenderers(card, stage, say, cleanups) {
    var statuses = ["Ready", "Review", "Blocked"];
    var result = node("div");
    var render = function () {
      var grid = table(["Badge", "Progress", "Active"], rows.slice(0, 3).map(function (row, index) {
        var badge = button(statuses[index], "dgd-badge is-" + statuses[index].toLowerCase(), function () {
          statuses[index] = statuses[index] === "Ready" ? "Review" : statuses[index] === "Review" ? "Blocked" : "Ready";
          render(); say(row.name + " badge changed to " + statuses[index] + ".");
        });
        var progress = node("button", "dgd-progress");
        var fill = node("i");
        fill.style.width = row.score + "%";
        progress.appendChild(fill);
        progress.setAttribute("aria-label", row.score + " percent; activate to increase");
        listen(cleanups, progress, "click", function () { row.score = row.score >= 100 ? 0 : Math.min(100, row.score + 5); render(); say(row.name + " progress is " + row.score + " percent."); });
        var bool = button(row.active ? "✓ Active" : "× Inactive", "dgd-boolean" + (row.active ? " is-on" : ""), function () {
          row.active = !row.active; render(); say(row.name + " is " + (row.active ? "active." : "inactive."));
        });
        return [badge, progress, bool];
      }));
      result.replaceChildren(grid);
    };
    stage.appendChild(result);
    render();
    say("Badge, progress and boolean renderers are interactive and expose equivalent text.");
  }

  function bindFlagship(card, say, cleanups) {
    var tools = card.querySelector("[data-dgd-flagship-tools]");
    var tableRoot = card.querySelector("[data-dgd-flagship-table]");
    var footer = card.querySelector("[data-dgd-flagship-footer]");
    tools.replaceChildren();
    tableRoot.replaceChildren();
    footer.replaceChildren();
    var state = {
      query: "",
      status: "All",
      statusOp: "contains",
      sort: "none",
      page: 0,
      pageSize: 3,
      selected: new Set(),
      editing: null,
      editValue: "",
      error: "",
      refreshing: false,
      revision: 1,
      pinnedName: true,
      pinnedRows: new Set()
    };
    var panel = "";
    var localRows = rows.map(function (row) { return Object.assign({}, row); });
    var savedSnapshot = "";
    var history = createGridHistory({ rows: localRows });
    var changedCells = new Set();
    var changeTimer = null;
    var snapshotOutput = node("textarea", "dgd-output dgd-state-output");
    var panelRoot = node("aside", "dgd-side-panel dgd-flagship-side-panel");
    panelRoot.hidden = true;
    var workspace = node("div", "dgd-flagship-workspace");
    tableRoot.replaceWith(workspace);
    workspace.append(tableRoot, panelRoot);
    snapshotOutput.hidden = true;
    snapshotOutput.readOnly = true;
    snapshotOutput.setAttribute("aria-label", "Full example grid state snapshot");
    function capture(message, dataChange) {
      if (dataChange) history.commit({ rows: localRows });
      render();
      if (changedCells.size) {
        if (changeTimer !== null) window.clearTimeout(changeTimer);
        changeTimer = window.setTimeout(function () {
          changedCells.clear();
          tableRoot.querySelectorAll(".is-cell-changed,.is-row-changed").forEach(function (cell) {
            cell.classList.remove("is-cell-changed", "is-row-changed");
          });
          changeTimer = null;
        }, 1100);
      }
      if (message) {
        var summary = message.replace(/[.\s]+$/, "");
        say(summary + "; history " + history.size().undo + " undo / " + history.size().redo + " redo.");
      }
    }
    function restoreSnapshot(snapshot, message) {
      if (!snapshot) return;
      localRows = snapshot.rows;
      state = snapshot.state;
      if (!state.pinnedRows) state.pinnedRows = new Set();
      search.value = state.query;
      statusSelect.value = state.status;
      render();
      say(message + ".");
    }
    function restoreDataSnapshot(snapshot, message) {
      if (!snapshot) return;
      localRows = snapshot.rows;
      var rowIds = new Set(localRows.map(function (row) { return row.id; }));
      state.selected = new Set(Array.from(state.selected).filter(function (id) { return rowIds.has(id); }));
      state.pinnedRows = new Set(Array.from(state.pinnedRows).filter(function (id) { return rowIds.has(id); }));
      render();
      say(message + ".");
    }
    var refreshTimer = null;
    var search = node("input", "dgd-input dgd-flagship-search");
    search.type = "search";
    search.placeholder = "Search records";
    search.setAttribute("aria-label", "Search all record values");
    var statusLabel = node("label", "dgd-field", "Status ");
    var statusSelect = node("select", "dgd-select");
    ["All", "Ready", "Review", "Blocked"].forEach(function (status) {
      var option = node("option", "", status);
      option.value = status;
      statusSelect.appendChild(option);
    });
    statusLabel.appendChild(statusSelect);
    var refresh = button("↻ Refresh", "", function () {
      if (state.refreshing) return;
      state.refreshing = true;
      refresh.disabled = true;
      refreshTimer = window.setTimeout(function () {
        state.revision += 1;
        state.refreshing = false;
        refresh.disabled = false;
        refreshTimer = null;
        capture("Revision " + state.revision + " loaded; query, page and " + state.selected.size + " selections were preserved");
      }, 650);
      say("Refreshing source records; current grid state is retained.");
    });
    var exportButton = button("↓ Export CSV", "", function () {
      var visible = pageRows();
      var csv = [
        ["Name", "Status", "Count", "Score", "Team"],
      ].concat(visible.map(function (row) { return [row.name, row.status, row.count, row.score, row.team]; }))
        .map(function (line) { return line.map(csvValue).join(","); }).join("\n");
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = node("a");
      link.href = url;
      link.download = "component-health.csv";
      link.click();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 0);
      say("Exported " + visible.length + " visible rows as CSV.");
    });
    var undoButton = button("Undo", "", function () { restoreDataSnapshot(history.undo(), "Undid data change"); });
    var redoButton = button("Redo", "", function () { restoreDataSnapshot(history.redo(), "Redid data change"); });
    var saveButton = button("Save state", "", function () {
      savedSnapshot = gridSnapshot({ rows: localRows, state: state });
      snapshotOutput.value = savedSnapshot;
      snapshotOutput.hidden = false;
      say("Saved full grid state snapshot with " + localRows.length + " rows.");
    });
    var restoreButton = button("Restore state", "", function () {
      if (!savedSnapshot) { say("Save a full state snapshot first."); return; }
      restoreSnapshot(restoreGridSnapshot(savedSnapshot), "Restored full grid state snapshot");
      capture("", true);
    });
    var addButton = button("Add row", "is-primary", function () {
      var number = localRows.length + 1;
      var id = "tx-" + number;
      localRows = applyRowTransaction(localRows, { type: "add", row: { id: id, name: "Nova " + number, status: "Ready", count: number, score: 75, active: true, team: "Field", updated: "2026-12-29" } });
      ["name", "status", "count", "score", "team"].forEach(function (column) {
        changedCells.add(id + ":" + column);
      });
      capture("Added " + id + " controlled transaction", true);
    });
    var updateButton = button("Update selection", "", function () {
      var ids = Array.from(state.selected);
      if (!ids.length) { say("Select a row before updating."); return; }
      localRows = ids.reduce(function (data, id) {
        var current = data.find(function (row) { return row.id === id; });
        return current ? applyRowTransaction(data, { type: "update", id: id, changes: { status: "Review", count: current.count + 1 } }) : data;
      }, localRows);
      ids.forEach(function (id) {
        changedCells.add(id + ":status");
        changedCells.add(id + ":count");
      });
      capture("Updated " + ids.length + " selected rows", true);
    });
    var removeButton = button("Remove selection", "", function () {
      var ids = Array.from(state.selected);
      if (!ids.length) { say("Select a row before removing."); return; }
      localRows = ids.reduce(function (data, id) { return applyRowTransaction(data, { type: "remove", id: id }); }, localRows);
      ids.forEach(function (id) { state.pinnedRows.delete(id); });
      state.selected.clear();
      capture("Removed " + ids.length + " selected rows", true);
    });
    var pinButton = button("Toggle identity pin", "", function () {
      state.pinnedName = !state.pinnedName;
      capture("Identity column " + (state.pinnedName ? "pinned left" : "unpinned"));
    });
    var pinRowsButton = button("Pin selected rows", "", function () {
      if (!state.selected.size) { say("Select a row before pinning."); return; }
      state.selected.forEach(function (id) { state.pinnedRows.add(id); });
      state.page = 0;
      capture("Pinned " + state.selected.size + " selected rows at the top.");
    });

    function filteredRows() {
      var term = state.query.trim().toLowerCase();
      var visible = localRows.filter(function (row) {
        var matchesSearch = !term || [row.name, row.status, row.count, row.score, row.team].some(function (value) {
          return String(value).toLowerCase().indexOf(term) >= 0;
        });
        var statusMatch = state.status === "All" ||
          (state.statusOp === "equals" ? row.status === state.status :
            state.statusOp === "starts" ? row.status.indexOf(state.status) === 0 :
            state.statusOp === "ends" ? row.status.slice(-state.status.length) === state.status :
            row.status.indexOf(state.status) >= 0);
        return matchesSearch && statusMatch;
      });
      if (state.sort === "name-asc") visible.sort(function (a, b) { return a.name.localeCompare(b.name); });
      if (state.sort === "name-desc") visible.sort(function (a, b) { return b.name.localeCompare(a.name); });
      if (state.sort === "count-asc") visible.sort(function (a, b) { return a.count - b.count; });
      if (state.sort === "count-desc") visible.sort(function (a, b) { return b.count - a.count; });
      return state.pinnedRows.size ? pinRowsFirst(visible, state.pinnedRows) : visible;
    }

    function pageRows() {
      var filtered = filteredRows();
      state.page = Math.min(state.page, Math.max(0, Math.ceil(filtered.length / state.pageSize) - 1));
      return filtered.slice(state.page * state.pageSize, state.page * state.pageSize + state.pageSize);
    }

    function editCount(anchor, row) {
      var content = node("div", "dgd-cell-editor");
      var editor = field("Whole number", String(row.count));
      var error = node("span", "dgd-error");
      var cancel = button("Cancel", "", function () { close(true); say("Edit cancelled."); });
      var save = button("Commit", "is-primary");
      var actions = node("div", "dgd-popover-actions");
      actions.append(cancel, save);
      content.append(node("div", "dgd-popover-title", "Edit " + row.name), editor.wrap, error, actions);
      var close;
      var commit = function () {
        var text = editor.input.value;
        if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) {
          editor.input.setAttribute("aria-invalid", "true");
          error.textContent = "Enter a whole non-negative integer.";
          say(error.textContent);
          return;
        }
        var before = row.count;
        row.count = Number(text);
        changedCells.add(row.id + ":count");
        close(false);
        capture(row.name + " count updated from " + before + " to " + row.count, true);
        var next = tableRoot.querySelector('[data-dgd-edit-row="' + row.id + '"]');
        if (next) next.focus();
        say(row.name + " count saved as " + row.count + ".");
      };
      save.addEventListener("click", commit);
      editor.input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") { event.stopPropagation(); close(true); }
      });
      close = openPopover(anchor, content, cleanups, { className: "dgd-editor-layer" });
    }

    function rowMenu(row, anchor) {
      menuAt(anchor, ["Select row", "Deselect row", "Edit count", (state.pinnedRows.has(row.id) ? "Unpin row" : "Pin row"), "Pin column", "Remove row"], function (item) {
        if (item === "Select row") state.selected.add(row.id);
        if (item === "Deselect row") state.selected.delete(row.id);
        if (item === "Edit count") editCount(anchor, row);
        else if (item === "Remove row") {
          localRows = applyRowTransaction(localRows, { type: "remove", id: row.id });
          state.selected.delete(row.id);
          state.pinnedRows.delete(row.id);
          capture("Removed " + row.name, true);
        } else if (item === "Pin row") {
          state.pinnedRows.add(row.id);
          capture("Pinned " + row.name + " at the top");
        } else if (item === "Unpin row") {
          state.pinnedRows.delete(row.id);
          capture("Unpinned " + row.name);
        } else if (item === "Pin column") {
          state.pinnedName = !state.pinnedName;
          capture("Identity pin " + (state.pinnedName ? "enabled" : "disabled"));
        } else capture(item + " on " + row.name);
      }, cleanups);
    }

    function openColumnMenu(column, label, anchor) {
      var items = ["Sort ascending", "Sort descending", "Clear sort", "Open Columns panel", "Open Filters panel"];
      if (column === "name") items.splice(3, 0, state.pinnedName ? "Unpin identity" : "Pin identity");
      menuAt(anchor, items, function (item) {
        if (item === "Sort ascending") state.sort = column + "-asc";
        else if (item === "Sort descending") state.sort = column + "-desc";
        else if (item === "Clear sort") state.sort = "none";
        else if (item === "Pin identity" || item === "Unpin identity") state.pinnedName = !state.pinnedName;
        else if (item === "Open Columns panel") {
          panel = "columns";
          renderPanels();
          return;
        } else if (item === "Open Filters panel") {
          panel = "filters";
          renderPanels();
          return;
        }
        state.page = 0;
        capture(item + " for " + label);
      }, cleanups);
    }

    function renderPanels() {
      workspace.classList.toggle("is-panel-open", Boolean(panel));
      panelRoot.replaceChildren();
      panelRoot.hidden = !panel;
      if (!panel) return;
      panelRoot.append(node("div", "dgd-side-title", panel === "filters" ? "Filter tools"
        : panel === "columns" ? "Column and row layout" : "State and data"));
      var close = button("Close panel", "", function () { panel = ""; renderPanels(); });
      panelRoot.appendChild(close);
      if (panel === "filters") {
        panelRoot.appendChild(node("p", "dgd-hint", "Active status: " + state.status));
        ["All", "Ready", "Review", "Blocked"].forEach(function (status) {
          panelRoot.appendChild(button(status, state.status === status ? "is-primary" : "", function () {
            state.status = status;
            state.statusOp = "equals";
            statusSelect.value = status;
            state.page = 0;
            capture(status === "All" ? "Status filter cleared" : status + " status");
            renderPanels();
          }));
        });
      } else if (panel === "columns") {
        panelRoot.append(
          node("span", "dgd-count", state.pinnedName ? "Identity column is pinned left" : "Identity column is not pinned"),
          button(state.pinnedName ? "Unpin identity" : "Pin identity", "", function () {
            state.pinnedName = !state.pinnedName;
            capture(state.pinnedName ? "Identity column pinned left" : "Identity column unpinned");
            renderPanels();
          }),
          node("span", "dgd-count", state.pinnedRows.size + " pinned rows"),
          button("Pin selected rows", "", function () {
            pinRowsButton.click();
            renderPanels();
          }),
          button("Unpin all rows", "", function () {
            state.pinnedRows.clear();
            capture("All pinned rows cleared");
            renderPanels();
          })
        );
      } else {
        panelRoot.append(
          node("span", "dgd-count", localRows.length + " rows · v" + state.revision),
          node("span", "dgd-count", state.selected.size + " selected · " + history.size().undo + " data undo"),
          button("Save state", "", function () { saveButton.click(); }),
          button("Restore state", "", function () { restoreButton.click(); }),
          button("Export visible CSV", "", function () { exportButton.click(); })
        );
      }
    }

    function renderTable() {
      var visible = pageRows();
      tableRoot.replaceChildren();
      var scroll = node("div", "dgd-flagship-scroll");
      var grid = node("table", "dgd-flagship-grid");
      grid.setAttribute("role", "grid");
      grid.setAttribute("aria-rowcount", String(filteredRows().length));
      var head = node("thead");
      var hr = node("tr");
      var selectAll = node("input", "dgd-check");
      selectAll.type = "checkbox";
      selectAll.setAttribute("aria-label", "Select visible page");
      selectAll.checked = visible.length > 0 && visible.every(function (row) { return state.selected.has(row.id); });
      listen(cleanups, selectAll, "change", function () {
        var all = visible.every(function (row) { return state.selected.has(row.id); });
        visible.forEach(function (row) { all ? state.selected.delete(row.id) : state.selected.add(row.id); });
        capture(state.selected.size + " records selected");
      });
      var selectTh = node("th", "dgd-select-col");
      selectTh.appendChild(checkTarget(selectAll));
      hr.appendChild(selectTh);
      hr.appendChild(node("th", "dgd-row-number", "#"));
      [
        ["name", "Record"],
        ["status", "Status"],
        ["count", "Count"],
        ["score", "Health"],
        ["team", "Owner"]
      ].forEach(function (column) {
        var th = node("th", column[0] === "name" && state.pinnedName ? "is-pin-left" : "");
        var label = column[1];
        if (column[0] === "name" || column[0] === "count") {
          var sortButton = button(label + (state.sort.indexOf(column[0]) === 0 ? (state.sort.indexOf("desc") >= 0 ? " ↓" : " ↑") : " ↕"), "dgd-th-button", function () {
            if (state.sort === column[0] + "-asc") state.sort = column[0] + "-desc";
            else if (state.sort === column[0] + "-desc") state.sort = "none";
            else state.sort = column[0] + "-asc";
            state.page = 0;
            capture(state.sort === "none" ? "Original order restored." : "Sorted by " + label + (state.sort.indexOf("desc") >= 0 ? ", descending." : ", ascending."));
          });
          var columnMenu = iconButton("more", "Open " + label + " column menu");
          listen(cleanups, columnMenu, "click", function () { openColumnMenu(column[0], label, columnMenu); });
          var head = headerLabel("");
          head.replaceChildren(sortButton, columnMenu);
          th.appendChild(head);
        } else if (column[0] === "status") {
          var filterButton = iconButton("filter", "Filter Status", state.status === "All" ? "" : "is-active");
          filterButton.setAttribute("aria-haspopup", "dialog");
          setFilterTriggerState(filterButton, state.status !== "All", "Status");
          listen(cleanups, filterButton, "click", function () {
            openFilterPopover(filterButton, { operator: state.statusOp, value: state.status }, {
              title: "Status",
              operators: [["contains", "Contains"], ["equals", "Equals"], ["starts", "Starts with"], ["ends", "Ends with"]],
              values: [["All", "All"], ["Ready", "Ready"], ["Review", "Review"], ["Blocked", "Blocked"]],
              clearValue: "All"
            }, function (next) {
              state.status = next.value;
              state.statusOp = next.operator;
              state.page = 0;
              statusSelect.value = state.status;
              capture(next.value === "All" ? "Status filter cleared." : "Status " + next.operator + " " + next.value);
              var nextTrigger = tableRoot.querySelector('th .dgd-icon-button[aria-label*="Status"]');
              if (nextTrigger) nextTrigger.focus();
            }, cleanups);
          });
          th.appendChild(headerLabel(label, filterButton));
        } else th.textContent = label;
        hr.appendChild(th);
      });
      hr.appendChild(node("th", "is-pin-right", "Actions"));
      head.appendChild(hr);
      grid.appendChild(head);
      var body = node("tbody");
      visible.forEach(function (row, rowIndex) {
        var changedRow = ["name", "status", "count", "score", "team"].some(function (column) {
          return changedCells.has(row.id + ":" + column);
        });
        var tr = node("tr", (state.selected.has(row.id) ? "is-selected " : "")
          + (state.pinnedRows.has(row.id) ? "is-row-pinned " : "")
          + (changedRow ? "is-row-changed" : ""));
        tr.tabIndex = 0;
        tr.setAttribute("aria-label", row.name + ", row " + (state.page * state.pageSize + rowIndex + 1) + ", " + row.status + ", " + row.count + " records");
        tr.setAttribute("aria-rowindex", String(state.page * state.pageSize + rowIndex + 2));
        var checkCell = node("td", "dgd-select-col");
        var check = node("input", "dgd-check");
        check.type = "checkbox";
        check.checked = state.selected.has(row.id);
        check.setAttribute("aria-label", "Select " + row.name);
        listen(cleanups, check, "change", function () {
          check.checked ? state.selected.add(row.id) : state.selected.delete(row.id);
          capture(row.name + (check.checked ? " selected." : " deselected."));
        });
        checkCell.appendChild(checkTarget(check));
        tr.appendChild(checkCell);
        tr.appendChild(node("td", "dgd-row-number", String(state.page * state.pageSize + rowIndex + 1)));
        tr.appendChild(node("td", (state.pinnedName ? "is-pin-left " : "") + "dgd-record-name", row.name));
        var badge = node("span", "dgd-badge is-" + row.status.toLowerCase(), row.status);
        var statusCell = node("td", changedCells.has(row.id + ":status") ? "is-cell-changed" : "");
        statusCell.appendChild(badge);
        tr.appendChild(statusCell);
        var countCell = node("td", "dgd-editable-cell" + (changedCells.has(row.id + ":count") ? " is-cell-changed" : ""));
        var countButton = button(String(row.count), "dgd-cell-button");
        countButton.dataset.dgdEditRow = row.id;
        countButton.setAttribute("aria-label", "Edit count for " + row.name);
        countButton.setAttribute("aria-haspopup", "dialog");
        listen(cleanups, countButton, "click", function () { editCount(countButton, row); });
        countCell.appendChild(countButton);
        tr.appendChild(countCell);
        var scoreCell = node("td", changedCells.has(row.id + ":score") ? "is-cell-changed" : "");
        var progress = node("span", "dgd-progress");
        progress.setAttribute("aria-label", row.score + " percent health");
        var progressFill = node("i");
        progressFill.style.width = row.score + "%";
        progress.appendChild(progressFill);
        scoreCell.appendChild(progress);
        scoreCell.appendChild(node("small", "dgd-score", row.score + "%"));
        tr.appendChild(scoreCell);
        tr.appendChild(node("td", changedCells.has(row.id + ":team") ? "is-cell-changed" : "", row.team));
        var actionCell = node("td", "is-pin-right");
        var menuButton = iconButton("more", "Actions for " + row.name);
        listen(cleanups, menuButton, "click", function () { rowMenu(row, menuButton); });
        menuButton.setAttribute("aria-haspopup", "menu");
        actionCell.appendChild(menuButton);
        tr.appendChild(actionCell);
        listen(cleanups, tr, "keydown", function (event) {
          if (event.key === " " && event.target === tr) {
            event.preventDefault();
            state.selected.has(row.id) ? state.selected.delete(row.id) : state.selected.add(row.id);
            capture(row.name + " selection toggled");
          } else if (event.key === "ArrowDown" && rowIndex + 1 < visible.length) {
            event.preventDefault();
            var rowsInTable = grid.querySelectorAll("tbody tr");
            rowsInTable[rowIndex + 1].focus();
          } else if (event.key === "ArrowUp" && rowIndex > 0) {
            event.preventDefault();
            grid.querySelectorAll("tbody tr")[rowIndex - 1].focus();
          } else if (event.key === "Enter" && event.target === tr) {
            event.preventDefault();
            editCount(countButton, row);
          }
        });
        listen(cleanups, tr, "contextmenu", function (event) {
          event.preventDefault();
          rowMenu(row, tr);
        });
        body.appendChild(tr);
      });
      grid.appendChild(body);
      scroll.appendChild(grid);
      tableRoot.appendChild(scroll);
    }

    function renderFooter() {
      var total = filteredRows().length;
      var pages = Math.max(1, Math.ceil(total / state.pageSize));
      footer.replaceChildren();
      footer.appendChild(node("span", "dgd-count", total + " records · " + state.selected.size + " selected · v" + state.revision + " · history " + history.size().undo + "/" + history.size().redo));
      var paging = node("div", "dgd-pager");
      var previous = button("←", "", function () { state.page -= 1; capture("Page " + (state.page + 1)); });
      var next = button("→", "", function () { state.page += 1; capture("Page " + (state.page + 1)); });
      previous.disabled = state.page === 0;
      next.disabled = state.page >= pages - 1;
      previous.setAttribute("aria-label", "Previous page");
      next.setAttribute("aria-label", "Next page");
      var pageSize = node("select", "dgd-select");
      [2, 3, 5].forEach(function (size) {
        var option = node("option", "", String(size) + " rows");
        option.value = String(size);
        option.selected = size === state.pageSize;
        pageSize.appendChild(option);
      });
      listen(cleanups, pageSize, "change", function () { state.pageSize = Number(pageSize.value); state.page = 0; capture(pageSize.value + " rows per page"); });
      paging.append(previous, node("span", "dgd-count", (state.page + 1) + " / " + pages), next, pageSize);
      footer.appendChild(paging);
    }

    function render() {
      renderTable();
      renderFooter();
      renderPanels();
      refresh.disabled = state.refreshing;
      refresh.textContent = state.refreshing ? "Refreshing…" : "↻ Refresh";
      undoButton.disabled = !history.canUndo();
      redoButton.disabled = !history.canRedo();
    }

    var toolsLeft = node("div", "dgd-flagship-tools-left");
    toolsLeft.append(search, statusLabel);
    var toolsRight = node("div", "dgd-flagship-tools-right");
    var more = button("More actions", "", function () {
      menuAt(more, [
        "Update selection",
        "Remove selection",
        "Pin selected rows",
        "Toggle identity pin",
        "Open Filters panel",
        "Open Columns panel",
        "Open State panel",
        "Save state",
        "Restore state",
        "Export CSV"
      ], function (item) {
        if (item === "Update selection") updateButton.click();
        else if (item === "Remove selection") removeButton.click();
        else if (item === "Pin selected rows") pinRowsButton.click();
        else if (item === "Toggle identity pin") pinButton.click();
        else if (item === "Open Filters panel") { panel = "filters"; renderPanels(); }
        else if (item === "Open Columns panel") { panel = "columns"; renderPanels(); }
        else if (item === "Open State panel") { panel = "state"; renderPanels(); }
        else if (item === "Save state") saveButton.click();
        else if (item === "Restore state") restoreButton.click();
        else if (item === "Export CSV") exportButton.click();
      }, cleanups);
    });
    more.setAttribute("aria-haspopup", "menu");
    toolsRight.append(refresh, addButton, undoButton, redoButton, more);
    tools.append(toolsLeft, toolsRight);
    card.querySelector(".dgd-flagship-footer").after(snapshotOutput);
    cleanups.push(function () { if (changeTimer !== null) window.clearTimeout(changeTimer); });
    listen(cleanups, search, "input", function () { state.query = search.value; state.page = 0; capture(filteredRows().length + " matching records"); });
    listen(cleanups, statusSelect, "change", function () { state.status = statusSelect.value; state.statusOp = "equals"; state.page = 0; capture(state.status + " status: " + filteredRows().length + " records"); });
    cleanups.push(function () { if (refreshTimer !== null) window.clearTimeout(refreshTimer); });
    render();
    say("Ready with 5 records. Search, select, sort, edit and export are available.");
  }

  var binders = {
    typed: bindTyped,
    states: bindStates,
    search: bindSearch,
    filters: bindFilters,
    sort: bindSort,
    paging: bindPaging,
    selection: bindSelection,
    editing: bindEditing,
    keyboard: bindKeyboard,
    virtual: bindVirtual,
    tree: bindTree,
    grouping: bindGrouping,
    pinning: bindPinning,
    layout: bindLayout,
    export: bindExport,
    context: bindContext,
    "column-menu": bindColumnMenu,
    toolbar: bindToolbar,
    async: bindAsync,
    responsive: bindResponsive,
    renderers: bindRenderers
  };

  function bindExampleShells(root, cleanups) {
    root.querySelectorAll("[data-dgd-shell]").forEach(function (shell) {
      var frame = shell.querySelector(".dgd-example-frame");
      var preview = shell.querySelector('[data-dgd-view="preview"]');
      var code = shell.querySelector('[data-dgd-view="code"]');
      var setFullscreen = function (on) {
        if (!frame) return;
        var enabled = Boolean(on);
        frame.classList.toggle("is-fullscreen", enabled);
        window.setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
      };
      shell.querySelectorAll("[data-dgd-mode]").forEach(function (modeButton) {
        listen(cleanups, modeButton, "click", function () {
          var isPreview = modeButton.getAttribute("data-dgd-mode") === "preview";
          shell.querySelectorAll("[data-dgd-mode]").forEach(function (button) {
            var active = button === modeButton;
            button.classList.toggle("on", active);
            button.setAttribute("aria-pressed", active ? "true" : "false");
          });
          preview.hidden = !isPreview;
          code.hidden = isPreview;
          shell.querySelectorAll("[data-dgd-preview-controls]").forEach(function (control) {
            control.hidden = !isPreview;
          });
          if (!isPreview) setFullscreen(false);
        });
      });
      shell.querySelectorAll("[data-dgd-vp]").forEach(function (viewportButton) {
        listen(cleanups, viewportButton, "click", function () {
          frame.dataset.vp = viewportButton.getAttribute("data-dgd-vp");
          frame.style.width = "";
          shell.querySelectorAll("[data-dgd-vp]").forEach(function (button) {
            button.classList.toggle("on", button === viewportButton);
          });
          window.setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 200);
        });
      });
      var fullscreenButton = shell.querySelector("[data-dgd-fullscreen]");
      var fullscreenClose = shell.querySelector("[data-dgd-fullscreen-close]");
      listen(cleanups, fullscreenButton, "click", function () {
        setFullscreen(!frame.classList.contains("is-fullscreen"));
      });
      listen(cleanups, fullscreenClose, "click", function () { setFullscreen(false); });
      listen(cleanups, document, "keydown", function (event) {
        if (event.key === "Escape" && frame.classList.contains("is-fullscreen") && !document.querySelector(".dgd-popover")) {
          event.preventDefault();
          setFullscreen(false);
          fullscreenButton.focus();
        }
      });
    });
  }

  function bind(root, exampleId) {
    if (!root || !root.querySelectorAll) return function () {};
    var cleanups = [];
    activeCleanups = cleanups;
    try {
      bindExampleShells(root, cleanups);
      if (exampleId === undefined) {
        root.querySelectorAll("[data-dgd-demo]").forEach(function (card) {
          var id = card.getAttribute("data-dgd-demo");
          var stage = card.querySelector("[data-dgd-stage]");
          var binder = binders[id];
          if (stage && binder) binder(card, stage, function (message) { announce(card, message); }, cleanups);
        });
        var flagship = root.querySelector("[data-dgd-flagship]");
        if (flagship) bindFlagship(flagship, function (message) { announce(flagship, message); }, cleanups);
      } else {
        var card = root.matches && root.matches("[data-dgd-demo]") && root.getAttribute("data-dgd-demo") === exampleId ? root : null;
        if (!card) {
          root.querySelectorAll("[data-dgd-demo]").forEach(function (candidate) {
            if (!card && candidate.getAttribute("data-dgd-demo") === exampleId) card = candidate;
          });
        }
        var stage = card && card.querySelector("[data-dgd-stage]");
        var binder = binders[exampleId];
        if (card && stage && binder) {
          binder(card, stage, function (message) { announce(card, message); }, cleanups);
        }
      }
      root.querySelectorAll("[data-dgd-copy]").forEach(function (copyButton) {
        listen(cleanups, copyButton, "click", function () {
          var wrapper = copyButton.closest(".code-wrap, .cmd-bar");
          var code = wrapper && wrapper.querySelector("pre code, .code-wrap pre, code");
          var text = code ? code.textContent : "";
          var copied = function () {
            copyButton.textContent = "Copied";
            copyButton.classList.add("ok");
            window.setTimeout(function () { copyButton.textContent = "Copy"; copyButton.classList.remove("ok"); }, 1200);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(copied, function () {});
          }
        });
      });
      root.querySelectorAll("[data-dgd-ai]").forEach(function (copyButton) {
        var resetTimer = null;
        listen(cleanups, copyButton, "click", function () {
          var payload = aiPrompt(copyButton.getAttribute("data-dgd-ai"));
          var label = copyButton.querySelector("[data-dgd-ai-label]");
          var status = copyButton.parentNode.querySelector("[data-dgd-ai-status]");
          var finish = function (message, succeeded) {
            if (label) label.textContent = succeeded ? "Copied" : "Copy failed";
            if (status) status.textContent = message;
            copyButton.classList.toggle("ok", succeeded);
            if (resetTimer !== null) window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
              if (label) label.textContent = "Copy for AI";
              copyButton.classList.remove("ok");
            }, 1600);
          };
          if (!payload) {
            finish("No prompt payload is available for this example.", false);
            return;
          }
          if (!navigator.clipboard || !navigator.clipboard.writeText) {
            finish("Clipboard access is unavailable in this browser context.", false);
            return;
          }
          copyButton.disabled = true;
          navigator.clipboard.writeText(payload).then(function () {
            copyButton.disabled = false;
            finish("Copied the complete " + copyButton.getAttribute("aria-label").replace(/^Copy /, "").replace(/ for AI$/, "") + " prompt for AI.", true);
          }, function () {
            copyButton.disabled = false;
            finish("Could not copy this prompt. Check browser clipboard permission and try again.", false);
          });
        });
        cleanups.push(function () {
          if (resetTimer !== null) window.clearTimeout(resetTimer);
        });
      });
    } finally {
      activeCleanups = null;
    }
    return function () { cleanups.splice(0).forEach(function (cleanup) { cleanup(); }); };
  }

  var examples = demos.map(function (demo) {
    return { id: demo.id, title: demo.title, summary: demo.summary, host: Boolean(demo.host) };
  });
  var navigationSections = [{ id: "dgd-full-example", title: "Full example" }].concat(
    examples.map(function (example) { return { id: "dgd-" + example.id, title: example.title }; }),
    [{ id: "dgd-global-reference", title: "Global reference" }]
  );

  window.DATA_GRID_DEMOS = {
    html: html,
    bind: bind,
    examples: examples,
    exampleHtml: exampleHtml,
    aiPrompt: aiPrompt,
    copyAiButton: copyAiButton,
    referenceCells: referenceCells,
    navigationSections: navigationSections,
    behavior: {
      rows: rows,
      filterRows: filterRows,
      sortRows: sortRows,
      pinRowsFirst: pinRowsFirst,
      csvValue: csvValue,
      applyRowTransaction: applyRowTransaction,
      createGridHistory: createGridHistory,
      gridSnapshot: gridSnapshot,
      restoreGridSnapshot: restoreGridSnapshot,
      quickFilterRows: quickFilterRows,
      filterOperators: filterOperators,
      filterInputKind: filterInputKind,
      normalizeFilterDraft: normalizeFilterDraft
    }
  };
}());
