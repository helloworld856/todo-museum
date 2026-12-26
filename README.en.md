# TODOseum

[中文说明](./README.md)

```js
// TODO Remove this when we drop support for IE.
```

TODOseum looks for the oldest surviving TODO, FIXME and HACK comments in a Git repository. Each gets a ticket showing how long it’s been since someone last touched that line.

![A sample ticket for a TODO about Internet Explorer](./ticket.png)

## Try it

Open [index.html](./index.html) in a browser. The interface is in Chinese. Use the arrow keys to flip through three samples. Edit the date or caption below the ticket, then click **保存 PNG**. The checkbox adds a retirement stamp. The magnifier opens a larger preview.

## Scan a repository

You’ll need Git and Node.js 20 or later. From the TODOseum directory, run this command with the path to your local repository and a new output directory.

```sh
node scan.cjs /path/to/your/repo --out museum
```

Open `museum/index.html`. You can send someone that file on its own. The gallery shows up to 100 of the oldest matches. Captions start blank because the scanner leaves out source text, paths and authors. To find the original lines in your terminal, add `--locate`.

The folder also contains a JSON catalog, a Markdown report and a static SVG badge. To put the badge in your README, copy `badge.svg` into your repository’s `docs` directory and add this line.

```md
![Oldest surviving marker](./docs/badge.svg)
```

## How old is that TODO?

We count UTC calendar days from the committer date reported by `git blame`. If someone reformatted the file last Friday, a ten-year-old comment might be only three days old on Monday.

The scanner reads HEAD and looks for uppercase markers on their own comment lines. The report groups surviving comments by the year they were last touched. An asterisk on the badge means the scanner had only part of the history or skipped records.

Run `npm test` to check the scanner against temporary repositories. The [GitHub workflow](./.github/workflows/verify.yml) runs the tests and tries the [composite action](./action.yml). Manual runs also save a copy of the gallery.
