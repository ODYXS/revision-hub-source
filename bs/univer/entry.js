/* Univer (open-source spreadsheet, Apache-2.0) for the Excel training page.
   Bundled by build_site.py with esbuild into public/vendor/univer.js and univer.css, loaded only when an Excel task shows.
   window.BSUniver.mount(container, { cells, lang, dark, onEdit }) opens one workbook with the exercise's table and returns
   { api, workbook, snapshot(), dispose() }. Univer knows English function names only: onEdit lets the page rewrite what the
   student typed (French SOMME(…;…) → SUM(…,…)) right after each edit. */
import { LocaleType, LogLevel, Univer, UniverInstanceType, merge } from '@univerjs/core';
import { FUniver } from '@univerjs/core/facade';
import { greenTheme } from '@univerjs/themes';
import { UniverDocsPlugin } from '@univerjs/docs';
import { UniverDocsUIPlugin } from '@univerjs/docs-ui';
import { UniverFormulaEnginePlugin } from '@univerjs/engine-formula';
import { UniverRenderEnginePlugin } from '@univerjs/engine-render';
import { UniverSheetsPlugin } from '@univerjs/sheets';
import { UniverSheetsUIPlugin } from '@univerjs/sheets-ui';
import { UniverUIPlugin } from '@univerjs/ui';
import { UniverSheetsFormulaPlugin } from '@univerjs/sheets-formula';
import { UniverSheetsFormulaUIPlugin } from '@univerjs/sheets-formula-ui';
import { UniverSheetsNumfmtPlugin } from '@univerjs/sheets-numfmt';
import { UniverSheetsNumfmtUIPlugin } from '@univerjs/sheets-numfmt-ui';
import { UniverSheetsFilterPlugin } from '@univerjs/sheets-filter';
import { UniverSheetsFilterUIPlugin } from '@univerjs/sheets-filter-ui';
import { UniverSheetsSortPlugin } from '@univerjs/sheets-sort';
import { UniverSheetsSortUIPlugin } from '@univerjs/sheets-sort-ui';
import { UniverSheetsConditionalFormattingPlugin } from '@univerjs/sheets-conditional-formatting';
import { UniverSheetsConditionalFormattingUIPlugin } from '@univerjs/sheets-conditional-formatting-ui';
import { UniverSheetsTablePlugin } from '@univerjs/sheets-table';
import { UniverSheetsTableUIPlugin } from '@univerjs/sheets-table-ui';

import '@univerjs/engine-formula/facade';
import '@univerjs/ui/facade';
import '@univerjs/docs/facade';
import '@univerjs/docs-ui/facade';
import '@univerjs/sheets/facade';
import '@univerjs/sheets-ui/facade';
import '@univerjs/sheets-formula/facade';
import '@univerjs/sheets-numfmt/facade';
import '@univerjs/sheets-filter/facade';
import '@univerjs/sheets-sort/facade';
import '@univerjs/sheets-conditional-formatting/facade';
import '@univerjs/sheets-table/facade';

import '@univerjs/design/lib/index.css';
import '@univerjs/ui/lib/index.css';
import '@univerjs/docs-ui/lib/index.css';
import '@univerjs/sheets-ui/lib/index.css';
import '@univerjs/sheets-formula-ui/lib/index.css';
import '@univerjs/sheets-numfmt-ui/lib/index.css';
import '@univerjs/sheets-filter-ui/lib/index.css';
import '@univerjs/sheets-sort-ui/lib/index.css';
import '@univerjs/sheets-conditional-formatting-ui/lib/index.css';
import '@univerjs/sheets-table-ui/lib/index.css';

import DesignEN from '@univerjs/design/locale/en-US';
import UIEN from '@univerjs/ui/locale/en-US';
import DocsUIEN from '@univerjs/docs-ui/locale/en-US';
import SheetsEN from '@univerjs/sheets/locale/en-US';
import SheetsUIEN from '@univerjs/sheets-ui/locale/en-US';
import FormulaEN from '@univerjs/engine-formula/locale/en-US';
import SheetsFormulaEN from '@univerjs/sheets-formula/locale/en-US';
import SheetsFormulaUIEN from '@univerjs/sheets-formula-ui/locale/en-US';
import NumfmtUIEN from '@univerjs/sheets-numfmt-ui/locale/en-US';
import FilterEN from '@univerjs/sheets-filter/locale/en-US';
import FilterUIEN from '@univerjs/sheets-filter-ui/locale/en-US';
import SortUIEN from '@univerjs/sheets-sort-ui/locale/en-US';
import CFEN from '@univerjs/sheets-conditional-formatting/locale/en-US';
import CFUIEN from '@univerjs/sheets-conditional-formatting-ui/locale/en-US';
import TableEN from '@univerjs/sheets-table/locale/en-US';
import TableUIEN from '@univerjs/sheets-table-ui/locale/en-US';
import DesignFR from '@univerjs/design/locale/fr-FR';
import UIFR from '@univerjs/ui/locale/fr-FR';
import DocsUIFR from '@univerjs/docs-ui/locale/fr-FR';
import SheetsFR from '@univerjs/sheets/locale/fr-FR';
import SheetsUIFR from '@univerjs/sheets-ui/locale/fr-FR';
import FormulaFR from '@univerjs/engine-formula/locale/fr-FR';
import SheetsFormulaFR from '@univerjs/sheets-formula/locale/fr-FR';
import SheetsFormulaUIFR from '@univerjs/sheets-formula-ui/locale/fr-FR';
import NumfmtUIFR from '@univerjs/sheets-numfmt-ui/locale/fr-FR';
import FilterFR from '@univerjs/sheets-filter/locale/fr-FR';
import FilterUIFR from '@univerjs/sheets-filter-ui/locale/fr-FR';
import SortUIFR from '@univerjs/sheets-sort-ui/locale/fr-FR';
import CFFR from '@univerjs/sheets-conditional-formatting/locale/fr-FR';
import CFUIFR from '@univerjs/sheets-conditional-formatting-ui/locale/fr-FR';
import TableFR from '@univerjs/sheets-table/locale/fr-FR';
import TableUIFR from '@univerjs/sheets-table-ui/locale/fr-FR';

const LOCALES = {
  [LocaleType.EN_US]: merge({}, DesignEN, UIEN, DocsUIEN, SheetsEN, SheetsUIEN, FormulaEN, SheetsFormulaEN, SheetsFormulaUIEN, NumfmtUIEN, FilterEN, FilterUIEN, SortUIEN, CFEN, CFUIEN, TableEN, TableUIEN),
  [LocaleType.FR_FR]: merge({}, DesignFR, UIFR, DocsUIFR, SheetsFR, SheetsUIFR, FormulaFR, SheetsFormulaFR, SheetsFormulaUIFR, NumfmtUIFR, FilterFR, FilterUIFR, SortUIFR, CFFR, CFUIFR, TableFR, TableUIFR),
};

const ref = s => { const m = /^([A-Z]+)(\d+)$/.exec(s); let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return { r: +m[2] - 1, c: c - 1 }; };
// the exercise's table ({ A1: 'Rep', C2: 120, E2: '=C2*D2' }) as a Univer workbook
function workbookData(spec) {
  const cellData = {};
  for (const [k, v] of Object.entries(spec.cells || {})) {
    // the value's type matters: without it, Univer sorts numbers as text (140 before 60)
    const { r, c } = ref(k); (cellData[r] = cellData[r] || {})[c] = typeof v === 'string' && v[0] === '=' ? { f: v } : { v, t: typeof v === 'number' ? 2 : typeof v === 'boolean' ? 3 : 1 };
  }
  return {
    id: 'bs-book', name: 'Book1', sheetOrder: ['sheet1'], styles: {},
    sheets: { sheet1: { id: 'sheet1', name: spec.name || 'Sheet1', rowCount: Math.max(30, spec.rows || 0), columnCount: Math.max(15, spec.cols || 0), cellData, defaultColumnWidth: 80 } },
  };
}

function mount(container, opts = {}) {
  const fr = opts.lang === 'fr';
  const univer = new Univer({ theme: greenTheme, darkMode: !!opts.dark, locale: fr ? LocaleType.FR_FR : LocaleType.EN_US, locales: LOCALES, logLevel: LogLevel.WARN });
  univer.registerPlugin(UniverRenderEnginePlugin);
  univer.registerPlugin(UniverFormulaEnginePlugin);
  univer.registerPlugin(UniverUIPlugin, { container, header: true, toolbar: true, footer: true, ribbonType: opts.ribbon || 'grid', contextMenu: true });
  univer.registerPlugin(UniverDocsPlugin);
  univer.registerPlugin(UniverDocsUIPlugin);
  univer.registerPlugin(UniverSheetsPlugin);
  univer.registerPlugin(UniverSheetsUIPlugin);
  univer.registerPlugin(UniverSheetsFormulaPlugin);
  univer.registerPlugin(UniverSheetsFormulaUIPlugin);
  univer.registerPlugin(UniverSheetsNumfmtPlugin);
  univer.registerPlugin(UniverSheetsNumfmtUIPlugin);
  univer.registerPlugin(UniverSheetsFilterPlugin);
  univer.registerPlugin(UniverSheetsFilterUIPlugin);
  univer.registerPlugin(UniverSheetsSortPlugin);
  univer.registerPlugin(UniverSheetsSortUIPlugin);
  univer.registerPlugin(UniverSheetsConditionalFormattingPlugin);
  univer.registerPlugin(UniverSheetsConditionalFormattingUIPlugin);
  univer.registerPlugin(UniverSheetsTablePlugin);
  univer.registerPlugin(UniverSheetsTableUIPlugin);
  const api = FUniver.newAPI(univer);
  const workbook = api.createWorkbook(workbookData(opts.start || {}));
  const subs = [];
  if (opts.onEdit) subs.push(api.addEvent(api.Event.SheetEditEnded, p => {
    if (!p.isConfirm) return;
    const range = p.worksheet.getRange(p.row, p.column), f = range.getFormula(), v = range.getValue();
    const fixed = opts.onEdit(f || (typeof v === 'string' ? v : null));
    if (fixed != null && fixed !== f && fixed !== v) range.setValue(fixed);
  }));
  return {
    api, workbook, univer,
    snapshot: () => api.getActiveWorkbook().save(),
    dispose() { subs.forEach(s => s && s.dispose && s.dispose()); univer.dispose(); },
  };
}
window.BSUniver = { mount, UniverInstanceType };
