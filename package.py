"""Run with Python 3 from the repository root."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

source = Path('impulse')
manifest = json.loads((source/'manifest.json').read_text())
for name in ['impulse-new-tab', 'impulse-firefox', 'impulse-webkit', 'impulse-safari-source']:
    prefix = '' if name == 'impulse-firefox' else 'impulse/'
    with ZipFile(name+'.zip', 'w', ZIP_DEFLATED) as archive:
        for file in sorted(source.rglob('*')):
            if file.is_file() and file.name not in {'manifest.json', '.DS_Store'}:
                archive.write(file, prefix + file.relative_to(source).as_posix())
        config = manifest.copy()
        if name == 'impulse-firefox':
            config['background'] = {'scripts': ['worker.js']}
            config['browser_specific_settings'] = {'gecko': {
                'id': 'impulse-new-tab@ysprinz.github.io', 'strict_min_version': '128.0'
            }}
        if name == 'impulse-webkit':
            archive.writestr('START-HERE.txt','Extract the entire ZIP. Open impulse/index.html and bookmark it. This is a standalone web page. File storage and network access depend on your browser.\n')
        else:
            archive.writestr(prefix+'manifest.json', json.dumps(config, indent=2)+'\n')
        if name == 'impulse-safari-source':
            archive.writestr('BUILD.txt','Developer source only. On macOS with Xcode, run xcrun safari-web-extension-packager ./impulse and configure signing in Xcode. Review any compatibility warnings before building.\n')
