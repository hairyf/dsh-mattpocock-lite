<h1 align='center'><samp>dsh-mattpocock-lite</samp></h1>

<p align='center'>
  <samp>把 Matt Pocock 的 skills 变成 DSH <code>/</code> 指令组。</samp>
  <br>
  <br>
  <a href='https://www.npmjs.com/package/dsh-mattpocock-lite'>
    <img src='https://img.shields.io/npm/v/dsh-mattpocock-lite?color=333&labelColor=555&style=flat-square' alt='version'>
  </a>
</p>

<p align='center'><img src='./docs/command-groups.png' width='520' alt='指令组'></p>

## Compatibility

需要 DeepSeek Harness `^0.4.0-rc.1`（已在 DSH 0.4.0-rc.1 + Cordis 4.3.0 验证）、Node `>=22.19.0`。
从 0.2.0 起使用 DSH 0.4 的 `@deepseek-ai/dsh-client-input-trigger` 输入触发服务，不再声明 0.3 兼容。

## Config

技能按功能组开关。技能文件按上游插件清单原样安装；来源行可检查并更新 commit，遇到同名本地技能时可在配置页替换本地副本。

## Usage

```sh
dsh plugin --profile web add dsh-mattpocock-lite
```

## License

[MIT](./LICENSE.md)

Thanks to [Matt Pocock's skills](https://github.com/mattpocock/skills).
