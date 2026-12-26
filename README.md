# TODOseum

[English](README.en.md)

```js
// TODO 等不用兼容 IE 了，删掉这段。
```

TODOseum 用 `git blame` 找出仓库里最久没改的 TODO、FIXME 和 HACK，给每条注释印张票。

![一张 TODO 样票，左边是菊石，右边是那句关于 IE 的注释和它的年龄](./ticket.png)

## 扫自己的仓库

需要 Git 和 Node.js 20 或更高版本。在 TODOseum 目录运行下面的命令，`museum` 是要新建的目录。

```sh
node scan.cjs /path/to/your/repo --out museum
```

Windows 下把路径换成 `"D:/projects/my-app"`。不用装 npm 依赖。

双击生成的 **`museum/index.html`**。用左右方向键翻票，挑一张写上注释，再点「保存 PNG」。哪天真删了那段代码，可以翻出旧报告，勾上「盖上退役章」。

想知道是哪一行，加上 `--locate`。路径和行号只打到终端，导出的文件不带作者、路径或注释原文。所以第一次打开自己的报告，票面那一栏是空的。

只想试试？直接打开源码里的 [index.html](./index.html)，有三张样票。

## 这些天数怎么算？

假如周五把整个项目格式化了一遍，周一再看，一条十年前写的 TODO 可能只剩三天。这里用的是 [git blame](https://git-scm.com/docs/git-blame) 找到的提交日期，按 UTC 算日历天。

扫描只看 HEAD。支持的文件类型和跳过的目录写在 [scan.cjs](./scan.cjs) 里。只认注释行开头的大写 `TODO`、`FIXME` 和 `HACK`。代码后面的行尾注释会漏掉，多行字符串也可能被误认。如果仓库只保留了一部分历史，或者有文件读不了，报告里会注明。

## 把结果带走

- `index.html` 自带数据，单独发这一个文件就能看。最多列出最老的 100 条。
- `report.md` 列出前 10 条，并按最后修改年份统计现在还在的注释。
- `collection.json` 可以拖进页面重新打开。你填的文字只在这一页里，刷新前记得存图。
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

在别的仓库里，把下面的内容保存为 `.github/workflows/museum.yml`，将 `OWNER/todo-museum@REF` 换成实际仓库名和提交 SHA。保留 `fetch-depth: 0` 才能读到完整历史。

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
      - uses: OWNER/todo-museum@REF
        with:
          path: "."
          output: "museum"
      - uses: actions/upload-artifact@v7
        with:
          name: todo-museum
          path: museum/
```

</details>

在项目目录运行 `npm test`。测试用临时 Git 仓库，不会修改你的提交。
