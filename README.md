# TODOseum

[在线体验](https://helloworld856.github.io/todo-museum/) · [npm](https://www.npmjs.com/package/todoseum) · [English](README.en.md)

```js
// TODO 等不用兼容 IE 了，删掉这段。
```

那句「下周删掉」，已经过了多少个下周？TODOseum 用 `git blame` 找出仓库里最久没改的 TODO、FIXME 和 HACK，给每条注释印张票。

![一张 TODO 样票，左边是菊石，右边是那句关于 IE 的注释和它的年龄](./ticket.png)

## 先印一张票

[打开票根工坊](https://helloworld856.github.io/todo-museum/)，用方向键翻三张样票，或在票根下方选择「手填票根」，填上日期和注释。右上角可切换中英文。离线使用时，打开源码里的 `index.html` 并保留同目录的 `web/` 文件夹。

- **票根工坊**有八种标本。标记默认对应菊石、三叶虫和银杏叶，也可以点图鉴换一幅。盖上退役章后，可以写署名和退役感言，保存 1440 × 752 的 PNG。
- **考古报告**展示标记分布、最后修改年份、满一年和满五年的数量。可以保存 1080 × 1350 的海报。完整扫描没有匹配项时会生成一张考古证书。
- **成就馆**有六枚勋章。扫描相关的勋章由导入的报告决定，盖章和图鉴探索进度只保留到刷新前。

## 挑几张印成纪念联票

在票根下方或考古报告里打开 **馆藏目录**。想先试试效果，可以直接用三张样票。

1. 按标记筛选，按修改日期排序，或搜索编号、日期和票面文字。输入 `#037` 就能找到第 37 张。筛选和排序不会改变原编号。
2. 点一行继续编辑票根。用右侧的「＋」按顺序选 1 至 3 张，也可以直接选中筛选结果的前几张。点底部的编号即可移除。
3. 点「预览联票」，放大核对后保存 PNG。图片宽 1600 像素，保留每张票的标本、注释和印章。合计天数是所选票面天数之和。

目录按当前票面筛选。样票、手填票和导入的馆藏各自保留选择，刷新后清空。新导入的报告从空选择开始。若报告超过 100 条，目录只能搜索其中最老的 100 张票。

## 扫自己的仓库

需要 Git 和 Node.js 20 或更高版本。在要扫描的仓库里运行以下命令，无需登录 npm。

```sh
npx todoseum
```

也可以直接运行 [GitHub 发行版](https://github.com/helloworld856/todo-museum/releases/tag/v0.3.0)。使用 npm 12 时，用下面的命令只允许本次直接指定的 Git 依赖。

```sh
npx --allow-git=root --ignore-scripts github:helloworld856/todo-museum#v0.3.0
```

使用 npm 10 或 11 时，去掉 `--allow-git=root`。想跳过 npm，也可以下载源码，在 TODOseum 目录用 Node.js 运行，无需安装依赖。

```sh
node cli.cjs /path/to/your/repo
```

Windows 下把路径换成 `"D:/projects/my-app"`。命令会在当前目录新建 `museum/` 并尝试打开网页。重复运行会另建 `museum-2/`、`museum-3/` 等。加 `--no-open` 可以只生成文件。

装有 npm 时，也可以在源码目录执行一次 `npm link`，以后在目标仓库直接运行 `todoseum`。如果要指定输出目录，下面的写法仍然有效，目录名必须是新的。

```sh
node scan.cjs /path/to/your/repo --out museum
```

双击生成的 **`museum/index.html`** 查看考古报告。点「查看馆藏票根」后，挑一张写上注释，再点「保存票根 PNG」。哪天真删了那段代码，可以翻出旧报告，勾上「盖上退役章」。

想知道是哪一行，加上 `--locate`。路径和行号只打到终端，导出的文件不带作者、路径或注释原文。所以第一次打开自己的报告，票面那一栏是空的。

所有编辑都留在当前页面，刷新前记得存图。PNG 会包含你手填的内容。退役章只用来留念，不会修改仓库或扫描统计。

## 这些天数怎么算？

假如周五把整个项目格式化了一遍，周一再看，一条十年前写的 TODO 可能只剩三天。这里用的是 [git blame](https://git-scm.com/docs/git-blame) 找到的提交日期，按 UTC 算日历天。

馆藏票根按扫描日计龄，填写注释或换标本不影响天数。修改日期、标记或盖退役章后，截止日期改为打开页面当天。七个馆藏等级的起点分别是 0 天、30 天、180 天、1 年、3 年、5 年和 10 年。周年按日历计算。

扫描只看 HEAD。支持的文件类型和跳过的目录写在 [scan.cjs](./scan.cjs) 里。只认注释行开头的大写 `TODO`、`FIXME` 和 `HACK`。代码后面的行尾注释会漏掉，多行字符串也可能被误认。如果仓库只保留了一部分历史，或者有文件读不了，报告里会注明。

## 把结果带走

- `index.html` 自带数据和样式，单独发这一个文件就能看。统计覆盖所有有效记录，票根最多列出最老的 100 条。
- `report.md` 列出前 10 条，并按最后修改年份统计现在还在的注释。
- `collection.json` 可以拖进页面重新打开。兼容旧版报告。旧版精简报告只统计其中的记录，旧版完整报告中无法确认的年龄统计会显示为横线。
- `badge.svg` 是扫描当天的快照。星号表示数据不全。复制到仓库的 `docs` 目录后，就能在 README 里这样引用。

```md
![最久没改的注释](./docs/badge.svg)
```

<details>
<summary>只导出前三条</summary>

```sh
node scan.cjs /path/to/your/repo collection.json
```

如果文件已经存在，换个名字再跑。旧报告仍然能打开。

</details>

<details>
<summary>在 GitHub Actions 里运行</summary>

本项目的[工作流](./.github/workflows/verify.yml)会跑测试。手动触发时，还会把生成的展厅打包供下载。

在别的仓库里，把下面的内容保存为 `.github/workflows/museum.yml`。保留 `fetch-depth: 0` 才能读到完整历史。也可将版本标签替换为对应的完整提交 SHA。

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

</details>

## 离线体验页与 GitHub Pages

在项目目录运行 `node exhibit.cjs` 或 `npm run build`。生成的 **`dist/index.html`** 只含示例，独立打开即可使用，也可以放到静态网站上。浏览器在本地读取导入的 JSON，扫描 Git 仍然在终端完成。

如需部署，先将仓库的 Pages 发布来源设为 GitHub Actions，再手动运行 [Publish TODOseum demo](./.github/workflows/pages.yml)。该工作流只构建并发布体验页。扫描仓库的工作流单独运行。

在项目目录运行 `npm test`，或直接运行 `node --test test/scan.test.cjs test/museum.test.cjs`。测试使用临时 Git 仓库。
