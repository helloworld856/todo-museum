# TODOseum

[Try the museum](https://helloworld856.github.io/todo-museum/) · [npm](https://www.npmjs.com/package/todoseum) · [中文说明](./README.md)

```js
// TODO Remove this when we drop support for IE.
```

TODOseum looks for the oldest surviving TODO, FIXME and HACK comments in a Git repository. Each gets a ticket showing how long it’s been since someone last touched that line.

![A sample ticket for a TODO about Internet Explorer](./ticket.png)

## Try it

[Open the museum](https://helloworld856.github.io/todo-museum/) and choose **EN** in the header. Use the arrow keys to browse the samples or select **Custom** below the ticket to start with a blank one. Try a caption that promises to remove something “next week”. For offline use, open the source `index.html` with the `web/` folder next to it.

- **Tickets** offers eight illustrated specimens and seven age levels. Add a retirement stamp, a signature and a farewell, then save a 1440 × 752 PNG.
- **Field report** shows counts by marker, year and age. Save a 1080 × 1350 poster or, after a complete scan with no matches, a certificate.
- **Achievements** includes six medals. Scan results determine the collection medals. Retirement and specimen progress last until the page reloads.

Captions, signatures and farewells appear on exported tickets. They stay in memory until you reload. Stamping a ticket leaves your repository and original statistics untouched.

## Make a collector’s print

Open **Catalog** below the ticket or in the field report. The three samples are a good place to start.

1. Filter by marker, sort by modification date or search by number, date or caption. Type `#037` for ticket 37. The original numbers stay the same in every view.
2. Open a row to edit a ticket. Use **+** to pick one to three tickets in print order, or select the first few matches together. Tap a number at the bottom to remove that ticket.
3. Choose **Preview** and tap the image to zoom in. The 1600-pixel-wide PNG includes your specimens, captions and stamps. The total adds up the days shown on the selected tickets.

Filters use the current ticket details. Samples, custom tickets and scanned collections keep separate selections until you reload. Each new import starts with an empty selection. For larger reports, only the oldest 100 tickets are searchable.

## Scan a repository

With Git and Node.js 20 or later installed, run this command in the repository you want to scan. No npm login is required.

```sh
npx todoseum
```

You can also run the [GitHub release](https://github.com/helloworld856/todo-museum/releases/tag/v0.3.0) directly. With npm 12, the following command allows the direct Git reference for this invocation only.

```sh
npx --allow-git=root --ignore-scripts github:helloworld856/todo-museum#v0.3.0
```

With npm 10 or 11, omit `--allow-git=root`. You can also skip npm and run the CLI directly from the TODOseum source folder. It has no runtime dependencies.

```sh
node cli.cjs /path/to/your/repo
```

The CLI creates `museum/` in the current folder and tries to launch your browser. Later runs create `museum-2/`, `museum-3/` and so on. Use `--no-open` to skip the browser. With npm available, run `npm link` once in the source folder to use `todoseum` directly in a repository.

The original command for a specific new output directory also works.

```sh
node scan.cjs /path/to/your/repo --out museum
```

Open `museum/index.html`. You can send someone that file on its own. The report counts all valid matches and shows tickets for the oldest 100. Captions start blank because the scanner leaves out source text, paths and authors. To find the original lines in your terminal, add `--locate`.

Drop a `collection.json` on the page to reopen it. Older short exports cover only the listed records. A dash marks unavailable age counts in older capped reports.

The folder also contains a JSON catalog, a Markdown report and a static SVG badge. To put the badge in your README, copy `badge.svg` into your repository’s `docs` directory and add this line.

```md
![Oldest surviving marker](./docs/badge.svg)
```

## How old is that TODO?

We count UTC calendar days from the committer date reported by `git blame`. If someone reformatted the file last Friday, a ten-year-old comment might be only three days old on Monday.

Scanned tickets keep the original scan date when you change a caption or a specimen. Changing the marker or date, or adding a retirement stamp, switches the end date to the day you opened the page. Levels begin at 0, 30 and 180 days and at the first, third, fifth and tenth calendar anniversaries.

The scanner reads HEAD and looks for uppercase markers on their own comment lines. The report groups surviving comments by the year they were last touched. An asterisk on the badge means the scanner had only part of the history or skipped records.

## GitHub Action

Save this workflow as `.github/workflows/museum.yml`. A full checkout lets the scanner follow the entire history. Run it manually from the Actions tab and download the gallery artifact.

```yaml
name: Build my museum
on: workflow_dispatch
permissions:
  contents: read
jobs:
  museum:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version: "24"
          package-manager-cache: false
      - uses: helloworld856/todo-museum@v0.3.0
        with:
          path: "."
          output: "museum"
      - uses: actions/upload-artifact@v7
        with:
          name: todo-museum
          path: museum/
```

## Offline demo and GitHub Pages

Run `node exhibit.cjs` or `npm run build` to generate a standalone **`dist/index.html`** with sample tickets. It works offline or on a static host. Report imports stay in the browser. The Git scan runs locally in a terminal.

For GitHub Pages, select GitHub Actions as the publishing source and manually run [Publish TODOseum demo](./.github/workflows/pages.yml). The demo build uses sample data only.

Run `npm test` or `node --test test/scan.test.cjs test/museum.test.cjs`. The [verification workflow](./.github/workflows/verify.yml) runs the tests, builds the demo and tries the [composite action](./action.yml). Manual verification runs also save a copy of the gallery.
