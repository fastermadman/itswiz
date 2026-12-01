# ItsWiz

ItsWiz is an Obsidian plugin that pulls your itslearning lesson plans, teaching materials and assignments
into your vault, so you read and take notes in one place instead of clicking through itslearning. It runs
inside Obsidian (it has its own itslearning tab), so there is no Chrome extension and no script to run.

**What you get**

- Lesson plans as notes, one per week, with links to that week's materials.
- Downloaded files (PDF, Word, PowerPoint, …) in a `RAW/` folder per course, and an empty lecture-note stub
  in `NOTER/` that is yours to write in.
- Assignments as notes under their own folder.
- Optional: PDF/Office files converted to markdown, your own events in the itslearning calendar, and sync
  to the Hold Course plugin.

**Requirements:** Obsidian 1.8.0 or newer on **desktop** (Windows, macOS, Linux). ItsWiz does not work on
phones or tablets. The default itslearning address is `via.itslearning.com`; other schools can change it (step 4).

## Getting started

1. **Install BRAT.** In Obsidian: Settings → Community plugins → Browse → search **Obsidian42 - BRAT** → Install → Enable.
2. **Add ItsWiz through BRAT.** Command palette → *BRAT: Add a beta plugin for testing* → paste
   `https://github.com/FasterMadman/itswiz` → *Add plugin*. Then Settings → Community plugins → enable **ItsWiz**.
   BRAT installs new releases for you.
3. **Open the ItsWiz tab and log in.** Click the graduation-cap icon in the left ribbon (or run the command
   *Open itslearning*) and log in to itslearning like you normally do. The login lives in this tab only.
4. **Check the address.** Settings → ItsWiz → *itslearning address*. Leave it for VIA; otherwise enter your
   school's address (e.g. `school.itslearning.com`) and reopen the ItsWiz tab.
5. **Folders.** On first run ItsWiz asks for the *Courses folder* (default `Courses`) and *Assignments folder*
   (default `Noter/Opgaver`). Accept the suggestions unless you already have a structure.
6. **Pick your courses.** Settings → ItsWiz → *Courses* → **Fetch**. Tick the courses you want. None are ticked
   at first, so nothing is downloaded until you choose. You can give each course a short name; that name becomes
   the folder name.
7. **Harvest.** Press **Harvest now** (button in the tab, or the command). After that it runs by itself when
   Obsidian starts and every 24 hours (interval is a setting). The status bar shows the last run; click it
   to see errors.

If the login expires, ItsWiz tries to renew it silently. If that fails you get one notice and the ItsWiz tab
opens so you can log in again.

## Optional extras

None of these are needed for the basics. Without them, lesson plans simply link to the original files.

| Extra | What it does | What you need |
|---|---|---|
| **MinerU** | Converts PDF/Office files to markdown notes. | A free key from [mineru.net](https://mineru.net/apiManage/token). Paste it under *Conversion to markdown* and turn *Convert RAW files* on. |
| **PDFable** | Cleans scanned PDFs before MinerU; reads digital PDFs directly without upload. | The PDFable program; set its path in the settings. |
| **Hold Course** | Writes lessons, materials and assignments into the Hold Course plugin. | The Hold Course plugin, then turn on *Sync to Hold Course*. |
| **Calendar** | One personal event per lesson and assignment deadline in itslearning. | Star the courses in itslearning first, then turn on *Personal calendar events in itslearning*. Off by default. |

Under *Conversion* you choose what happens to PDF/Word/PowerPoint files, per file type and per `RAW/` folder.
*Ask before converting new files* makes new files wait until you choose.

## Privacy

- ItsWiz talks to itslearning (your school's address) and, **only if you turn conversion on**, to mineru.net.
  There is no ItsWiz server and no analytics.
- Your itslearning login is stored by Obsidian's browser tab on your computer, like any website login. ItsWiz
  does not read or store your password.
- The MinerU key is stored in Obsidian's local storage on this device, not in the plugin's `data.json`, so it is
  not synced or committed if your vault is in git.
- With MinerU on, the files you convert are uploaded to mineru.net. Use *Skip* for folders you do not want to send.
- ItsWiz only writes under the two folders you chose (plus `ItsWiz-test/` for the path test) and keeps its
  bookkeeping (what it has already fetched) in its own `data.json`.

## Known limitations

- **Desktop only.** The itslearning tab uses desktop Obsidian's embedded browser.
- Generated folder and note names are Danish (e.g. `NOTER`, `lektionsplan`); there is no language setting.
- Lesson plans are fetched per course; rooms and teachers can be missing.
- Calendar events are only created for courses you have starred in itslearning.
- A few Office files can fail to download (403). They show up in the error list.
- Folder names you change later only apply to new notes; existing folders are not renamed.
- Changing the itslearning address needs the ItsWiz tab to be reopened.

Found a bug or have a question? Open an issue at <https://github.com/FasterMadman/itswiz/issues>.

## Recommended setup

Defaults in a new vault (*Courses folder* = `Courses`, *Assignments folder* = `Noter/Opgaver`; the first run asks for both names and suggests these.
An installation that already has a `Fag` folder keeps `Fag`, nothing is moved):

```
Courses/
  <course>/
    RAW/<unit>/…      originals (for e-ink readers)
    MD/<unit>/…       [PLAN] notes and converted materials
    NOTER/<unit>/…    [NOTE] stubs, your own notes
    _forløb.md        (only with Hold Course)
Noter/
  Opgaver/<assignment>/
```

Changing either folder in the settings moves the old folder if it exists (links follow). Names with symbols
(`§`, `✎`) work, but are harder to type in a terminal.

**Courses.** Only ticked courses are harvested; unticking one stops new harvests but leaves what is in the vault.
Each itslearning course code can also get a name in the settings (all your courses appear there after *Fetch*
or a run; empty = the code itself). The name is the folder name, `course:` in the notes, the Hold Course class
and, with Hold Course sync on, the calendar title gets a colour circle matching the class colour. A changed
name only applies to new notes: existing folders are not renamed.

**File types.** The settings list which attachments are downloaded (PDF, Word, PowerPoint, Excel, images, video, audio,
other), decided by the file extension, plus a largest-file limit (default 50 MB, 0 = none). Video and audio are off by
default. Switch a type back on and the files are fetched on the next run.

## Development: symlink from the repo

1. Symlink into the vault (done for ViaVault), from the repo root:
   `mkdir -p ~/ViaVault/.obsidian/plugins/itswiz && ln -sf "$PWD"/plugin/{main.js,manifest.json} ~/ViaVault/.obsidian/plugins/itswiz/`
2. Obsidian → Settings → Community plugins → enable **ItsWiz**.
3. Click the graduation-cap icon in the left ribbon and log in to itslearning in the tab.
4. ViaVault has had the extension's data imported (command **Import VIAstudyWiz data from the
   clipboard**, #239). The extension is gone (#244), so in a new vault with old VIAstudyWiz notes
   ItsWiz refuses to harvest, because the first run would rewrite all lesson plans.
5. **Harvest now** (button in the tab or command). **Path test** fetches one file per download route into
   `ItsWiz-test/` and does not touch the courses or assignments folder.

6. After that the harvest runs by itself at Obsidian start and at the interval in the settings (default 24 hours).
   The status bar shows the last run and the number of errors; click it for the error list. An expired itslearning
   login is renewed automatically via Microsoft's "Stay signed in"; if that fails, you get one notice and the ItsWiz tab opens.

7. **Calendar (#243):** turn on "Personal calendar events in itslearning" in the settings (default off). Each harvest
   creates/fixes/moves one personal event per lesson and assignment deadline and cancels (`AFLYST · `) lessons
   that have disappeared from itslearning. ItsWiz only touches events in `calendarEventMap` in `data.json`. The command
   **Remove all ItsWiz calendar events** deletes them again.

Desktop only. No build, no dependencies. Test: `node --test plugin/test/*.test.js`.
