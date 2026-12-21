"""Check the public supplement against the published edit and subtitle tracks."""
from html.parser import HTMLParser
from hashlib import sha256
from urllib.parse import parse_qs, urlsplit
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
        self.paper_url = None

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get('id') == 'paper-viewer':
            assert tag == 'iframe'
            self.paper_url = urlsplit(values['src'])
        if 'id' in values:
            self.ids.append(values['id'])
        if values.get('href', '').startswith('#'):
            self.targets.append(values['href'][1:])
        if 'data-seek' in values and 'chapter' in values.get('class', '').split():
            self.starts.append(float(values['data-seek']))
        for key in ('href', 'src', 'poster'):
            link, _, query = values.get(key, '').partition('?')
            if link in ('assets/trace.js', 'assets/trace.css'):
                assert parse_qs(query)['v'] == [sha256((ROOT / link).read_bytes()).hexdigest()[:12]]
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
    assert page.paper_url and page.paper_url.scheme == 'https'
    assert page.paper_url.netloc == 'suiuko.github.io'
    assert page.paper_url.path == '/BioAgent_worldweb/tasks/'
    params = parse_qs(page.paper_url.query)
    assert params['embed'] == ['paper'] and params['lang'] == ['en']
    assert page.starts == [0, 12, 44, 200, 224, 271.4]
    overview, clip = track('bioagent-overview'), track('skill-acquisition')
    assert len(overview) == 32 and overview[-1][1] == 298638
    assert len(clip) == 4
    start, end = (t * 1000 for t in page.starts[3:5])
    excerpt = [(a, b) for a, b in overview if start <= a < end]
    assert [(a + start, b + start) for a, b in clip] == excerpt
    data = json.loads((ROOT / 'assets/agent-runs.json').read_text())
    for key, size, elapsed in [('team', 15, 11882), ('single', 7, 6560)]:
        log = data[key]['events']
        assert [e['seq'] for e in log] == list(range(1, size + 1))
        assert [e['ms'] for e in log] == sorted(e['ms'] for e in log)
        assert log[0]['ms'] == 0 and log[-1]['ms'] == elapsed
        deps, replies, received = {}, set(), set()
        for e in log:
            kind, job = e['kind'], e['job']
            assert set(e) <= {'seq','ms','kind','job','source','after','summary','title','recorded_message_zh','record_numbers'}
            if kind == 'assign':
                assert job not in deps and set(e['after']) <= deps.keys()
                deps[job] = e['after']
            elif kind == 'handoff':
                assert e['source'] in replies and e['source'] in deps[job]
                upstream = next(x for x in log if x['job'] == e['source'] and x['kind'] == 'reply')
                assert e['recorded_message_zh'] == upstream['recorded_message_zh']
                received.add((e['source'], job))
            elif kind == 'start':
                assert all((source, job) in received for source in deps[job])
            elif kind == 'reply':
                assert job in deps
                replies.add(job)
            elif kind in {'merge','done'}:
                assert replies == set(data[key]['agents'])
        assert len(received) == (2 if key == 'team' else 0)
    print('Checked video sources, 15 team events, both dependencies and 7 single-agent events.')


if __name__ == '__main__':
    main()
