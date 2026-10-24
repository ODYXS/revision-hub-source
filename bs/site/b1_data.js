/* Business Software: Word and Excel, trained for the TOSA certification (Isograd).
   One page per software (word.html, excel.html), built from the same files; the build sets APP. */
const APPS = {
  word: {
    name: 'Word',
    title: 'Get ready for the TOSA Word.',
    lead: 'Questions and tasks in a Word that runs in your browser, in the format of the real exam: 35 questions, 1 hour, a score out of 1000.',
    domains: [
      ['Environment and methods', 'The ribbon, views and navigation, saving, file formats and printing.'],
      ['Formatting', 'Characters and paragraphs, styles, lists, tabs and the format painter.'],
      ['Page layout', 'Margins, orientation, sections, columns, headers, footers and page numbers.'],
      ['Graphic objects and tables', 'Tables, pictures, shapes and SmartArt: inserting, laying out and formatting them.'],
    ],
  },
  excel: {
    name: 'Excel',
    title: 'Get ready for the TOSA Excel.',
    lead: 'Questions and tasks in an Excel that runs in your browser, in the format of the real exam: 35 questions, 1 hour, a score out of 1000.',
    domains: [
      ['Environment and methods', 'Workbooks and sheets, the ribbon, views, selecting, printing and saving.'],
      ['Calculations', 'Formulas, relative and absolute references, and functions from SUM to IF and VLOOKUP.'],
      ['Formatting', 'Number formats, alignment, borders, cell styles and conditional formatting.'],
      ['Data management', 'Tables, sorting and filters, charts and pivot tables.'],
    ],
  },
};
/* the TOSA score (1 to 1000) and its five levels */
const LEVELS = [['Initial', 1, 350], ['Basic', 351, 550], ['Operational', 551, 725], ['Advanced', 726, 875], ['Expert', 876, 1000]];
