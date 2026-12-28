# 太饱求生

网页版生存小游戏。

## 本地运行

直接打开 `index.html`，或在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 修改游戏文字

游戏文案统一保存在 `game-text.json`。修改后运行：

```powershell
node pack-text.cjs
```

这会同步生成 `game-text-data.js`，以便直接打开 `index.html` 时也能加载文案。

开发时也可以持续监听文件变化：

```powershell
node pack-text.cjs --watch
```

监听到 `game-text.json` 保存后会自动重新生成，按 `Ctrl+C` 停止。GitHub Pages 部署时也会自动执行一次同步，无需手动操作。

修改开场介绍后，可用本机中文语音重新生成朗读音频：

```powershell
powershell -ExecutionPolicy Bypass -File generate-intro-audio.ps1
```

脚本默认使用在线中文男声 `zh-CN-YunxiNeural`，并将两段 MP3 写入
`assets/processed/`。首次使用需安装 `edge-tts`：

```powershell
pip install edge-tts
```

## 发布更新

`master` 分支配置了 GitHub Pages 自动部署。提交并推送后，GitHub Actions 会自动更新线上游戏：

```powershell
git add .
git commit -m "Update game"
git push
```

也可以在 GitHub 仓库的 **Actions** 页面手动运行 `Deploy game to GitHub Pages`。

## 素材规则

- `assets/processed/`：已处理并用于游戏的素材，纳入版本控制。
- `assets/` 的其他目录：源素材，不纳入版本控制。
- `素材准备/`：工作素材，不纳入版本控制。
