"""Assemble the local Markdown review without packaging private inputs."""
from pathlib import Path
import re

source = Path(__file__).resolve().parent
target = source.parents[2] / 'artifacts/phase-7b1/Roll-Call-7B1-Complete-Report.md'
target.parent.mkdir(parents=True, exist_ok=True)
order = 'README architecture parity-matrix dice-rendering controls playback transactions mobile synchronization implementation-plan forward-design verification'.split()
sections = []
for name in order:
    body = (source / (name + '.md')).read_text(encoding='utf-8-sig').strip()
    body = re.sub(r'\]\(([\w-]+)\.md\)', r'](#\1)', body)
    body = body.replace('../../../artifacts/phase-7b1/', './').replace('../phase-7a/README.md', '../../docs/playtesting/phase-7a/README.md')
    sections.append(f'<a id="{name}"></a>\n\n{body}')
target.write_text('\n\n---\n\n'.join(sections) + '\n', encoding='utf8')
print(target, target.stat().st_size)
