"""Check the public supplement against the published edit and subtitle tracks."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


class ProjectPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.targets = []
        self.starts = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.append(values['id'])
        if values.get('href', '').startswith('#'):
            self.targets.append(values['href'][1:])
        if 'data-seek' in values and 'chapter' in values.get('class', '').split():
            self.starts.append(float(values['data-seek']))
        for key in ('href', 'src', 'poster'):
            link = values.get(key, '').split('?')[0]
            if link.startswith('assets/'):
                assert (ROOT / link).is_file(), link


def milliseconds(timestamp):
    h, m, s, ms = map(int, re.split('[:.]', timestamp))
    return (((h * 60 + m) * 60) + s) * 1000 + ms


def track(name):
    lines = (ROOT / 'assets' / (name + '.en.vtt')).read_text().splitlines()
    return [tuple(map(milliseconds, line.split(' --> '))) for line in lines if ' --> ' in line]


def main():
    page = ProjectPage()
    page.feed((ROOT / 'index.html').read_text())
    assert len(set(page.ids)) == len(page.ids)
    assert not set(page.targets) - set(page.ids), set(page.targets) - set(page.ids)
    assert page.starts == [0, 12, 44, 200, 224, 271.4]
    overview, clip = track('bioagent-overview'), track('skill-acquisition')
    assert len(overview) == 32 and overview[-1][1] == 298638
    assert len(clip) == 4
    start, end = (t * 1000 for t in page.starts[3:5])
    excerpt = [(a, b) for a, b in overview if start <= a < end]
    assert [(a + start, b + start) for a, b in clip] == excerpt
    script = (ROOT / 'assets' / 'trace.js').read_text()
    marks = json.loads(re.search(r'marks: (\[[^\]]+\])', script).group(1))
    assert [round(t * 1000) for t in marks] == [a for a, _ in excerpt]
    print('Checked anchors, local media, 6 chapters, 32 overview cues and all 4 clip intervals.')


if __name__ == '__main__':
    main()
