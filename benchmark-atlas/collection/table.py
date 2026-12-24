"""Read the design rows from the supplied HTML table."""
from html.parser import HTMLParser
from pathlib import Path
import sys, json

class Table(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.row, self.cell = [], [], None
    def handle_starttag(self, tag, attrs):
        if tag == 'tr': self.row = []
        if tag in ('th','td'): self.cell = []
    def handle_data(self, text):
        if self.cell is not None: self.cell.append(text)
    def handle_endtag(self, tag):
        if tag in ('th','td') and self.cell is not None:
            self.row.append(''.join(self.cell).strip())
            self.cell = None
        if tag == 'tr' and self.row: self.rows.append(self.row)

if __name__ == '__main__':
    parser = Table()
    parser.feed(Path(sys.argv[1]).read_text())
    head, *rows = parser.rows
    data = [dict(zip(head,r, strict=True)) for r in rows]
    assert len({r['设计 ID'] for r in data}) == len(data) == 104
    Path(__file__).with_name('design.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
