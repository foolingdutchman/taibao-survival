# 太饱求生

网页版生存小游戏。

## 本地运行

直接打开 `index.html`，或在项目目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

### 抖音版快速调试

在项目根目录运行 `node preview-douyin.cjs`，用浏览器打开生成的 `douyin-preview.html`。
修改 `douyin-game` 中的玩法脚本、界面脚本或图片后刷新即可，不需要打包。
修改 `index.html` 或 `scenes/detail.js` 后重新运行生成命令。此入口只预览详情玩法，
不模拟抖音宿主；推荐流、切页、安全区和正式包仍需用抖音小站CLI验证。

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

## 修改玩家操作数值

玩家操作的统一结算入口集中在 `actions.js`：

- `config.travel`：正常行走、加速行走
- `config.explore`：探索获得数量范围
- `config.sleep`：睡眠时长、生命/体力恢复、饱腹/饮水消耗
- `config.camp`：营地动画时长、建造耗时、营地制作材料与产出
- `explore`、`useItem`、`hunt`、`encounter`：探索、使用物品、狩猎、遭遇结算

修改数值时优先调整 `actions.js`，不要在 `index.html` 或 `camp-flow.js` 中重复添加属性与背包增减。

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

## Bilibili Toy

页面已接入 Bilibili Toy JS SDK，并在非 B 站环境中自动降级，不影响普通网页运行。

生成 Bilibili Toy 合规产物：

```powershell
powershell -ExecutionPolicy Bypass -File prepare-bilibili-toy.ps1
node "$HOME\.agents\skills\ai-minigame-publisher\scripts\publish.mjs" pack . --platforms bilibili-toy --out dist-publish
```

产物位于 `dist-publish/bilibili-toy/`。正式上传前还需要安装官方 `toy` CLI 并完成登录。

## 素材规则

- `assets/processed/`：已处理并用于游戏的素材，纳入版本控制。
- `assets/` 的其他目录：源素材，不纳入版本控制。
- `素材准备/`：工作素材，不纳入版本控制。
