# 华为手机（HUAWEI）旗舰品牌展示与营销网站

本项目为《人工智能通识》课程期末考核项目（计算机类）的**交付成果二：品牌展示网站源码及素材包**。

## 1. 项目结构

```text
├── index.html                  # 首页（品牌首屏、核心科技指标、自定义影院播放器、旗舰矩阵、小艺 IP）
├── models.html                 # 旗舰机型中心（形态/价位/关键词实时筛选 + 横向参数对比表）
├── detail.html                 # 机型详情页（读取 ?id=mate70|pura70|nova13|matext，含专属视频切换）
├── brand.html                  # 鸿蒙理念与 AI 营销物料馆（微博/小红书/抖音文案切换与一键复制）
├── booking.html                # 在线门店品鉴预约（表单校验、单号弹窗、LocalStorage 本地记录）
├── css/style.css               # 全局响应式样式表与自定义影院播放器样式
├── js/app.js                   # 全站交互逻辑、数据渲染与播放器控制
├── data/
│   ├── phones.json             # 华为 Mate 70 Pro / Pura 70 Ultra / nova 13 Pro / Mate XT 结构化数据
│   └── phones-fallback.js      # 同步自 phones.json 的本地双击 file:// 协议离线兜底数据
├── assets/
│   ├── fonts/                  # 自托管 Inter 可变字体（数字与英文排版）
│   ├── images/                 # AI 生成旗舰主视觉、四款机型图与小艺 3D IP 形象
│   └── videos/                 # 双版本视频：AI 图生视频 8s 悬浮广告大片 + 官方机型影像
└── README.md                   # 本说明文档
```

## 2. 运行方式

- **方式一：直接双击打开（免环境、推荐）**  
  解压后直接双击 `index.html` 即可在浏览器中完整运行（内置 `data/phones-fallback.js` 自动兼容 `file://` 本地协议，无需安装 Python 或后端服务）。
- **方式二：本地静态服务运行**  
  在网站根目录运行任意静态服务器：
  ```bash
  python -m http.server 8088
  ```
  浏览器访问 `http://127.0.0.1:8088/index.html` 即可。
