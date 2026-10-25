/* Business Software: Word and Excel, trained for the TOSA certification (Isograd).
   One page per software (word.html, excel.html), built from the same files; the build sets APP.
   The domains are the four of the official TOSA 365 exam blueprints; the levels are in b3_adapt.js. */
const APPS = {
  word: {
    name: 'Word',
    title: 'Get ready for the TOSA Word.',
    // what the student is told about the software they work in: emulated, not Microsoft's, not every command
    emulated: {
      task: 'This Word is emulated in your browser: it is not Microsoft Word, so not every command works. Everything this task needs is there.',
      zone: 'A copy of Word\'s ribbon: click the command you would use. Nothing changes here, and some commands of the real Word are left out.',
      intro: 'Word is emulated in your browser: not every command of the real Word is available, but everything the questions ask for is.',
    },
    lead: 'Questions and tasks in a Word that runs in your browser, in the format of the real exam: 35 questions, 1 hour, a score out of 1000.',
    domains: [
      ['Environments and Methods', 'The main functions, display modes, themes and the working environment.'],
      ['Page Layout and Formatting', 'Characters, paragraphs, styles, margins, orientation, columns and breaks.'],
      ['Editing Tools', 'Track changes, find and replace, lists, headers and footers, notes and tables of contents.'],
      ['Graphic Objects and Tables', 'Pictures, shapes and SmartArt, and tables: creating, laying out and formatting them.'],
    ],
  },
  excel: {
    name: 'Excel',
    title: 'Get ready for the TOSA Excel.',
    emulated: {
      task: 'This Excel is emulated in your browser (Univer, an open-source spreadsheet): it is not Microsoft Excel, so some functions and commands are missing or look different. Everything this task needs is there.',
      zone: 'A copy of Excel\'s ribbon: click the command you would use. Nothing changes here, and some commands of the real Excel are left out.',
      intro: 'Excel is emulated in your browser: not every function of the real Excel is available, but everything the questions ask for is.',
    },
    lead: 'Questions and tasks in an Excel that runs in your browser, in the format of the real exam: 35 questions, 1 hour, a score out of 1000.',
    domains: [
      ['Environment and Methods', 'Editing tools, the ribbon, workbooks and sheets, display modes and printing.'],
      ['Functions', 'Formulas, relative and absolute references, and functions from SUM to IF, VLOOKUP and INDEX / MATCH.'],
      ['Formatting', 'Number formats, cell styles, tables and conditional formatting.'],
      ['Data Manipulation', 'Sorting and filters, removing duplicates, charts and pivot tables.'],
    ],
  },
};
