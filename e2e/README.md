# Click-through tests

Drives a real Obsidian with the plugin installed, on a throwaway vault, using
[wdio-obsidian-service](https://webdriver.io/docs/wdio-obsidian-service). Your own vaults are not touched.

```bash
cd ~/Developer/itswiz/e2e && npm install && npm test
```

On headless Linux: `xvfb-run -a npm test`. The first run downloads Obsidian into `.obsidian-cache/`.

Obsidian runs with all host names blocked (`wdio.conf.mjs`), so nothing reaches itslearning or MinerU and no
keys are needed.

Not run by CI or by `node --test`; the plugin itself still has no dependencies.
Covered: a .docx dropped into a RAW folder becomes a note. Not covered: itslearning harvest, MinerU, PDFable.
